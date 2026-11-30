'use server';

import { headers } from 'next/headers';
import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { appwrite } from '@/lib/appwrite';
import { accountExists, hashPassword, saveAccount } from '@/lib/auth/accounts';
import { getAdminSession } from '@/lib/auth/server';
import { approve, checkInvite, decline, forgetTeam, PENDING_PREFIX, setHead } from '@/lib/engineer-team';
import { ENGINEER_ID_PREFIX, roleFor } from '@/lib/auth/users';
import { sharedLimited } from '@/lib/shared-limit';
import { engineerOrganisation, regions } from '@/lib/regions';
import { textAdmins, textPerson } from '@/lib/sms';
import { siteUrl } from '@/lib/utils';
import { normalisePhone, phoneHint, showPhone } from '@/lib/phone';

export interface JoinState {
  errors?: Partial<Record<'name' | 'phone' | 'email' | 'region' | 'password' | 'form', string>>;
  values?: Record<string, string>;
  /** Registered. `waiting`: an admin must approve first (ENGINEER_APPROVAL=on); otherwise they can sign in now. */
  done?: { name: string; waiting: boolean };
}

const schema = z.object({
  code: z.string().min(10),
  name: z.string().trim().min(2, 'Enter your full name').max(100),
  phone: z.string().trim().max(30).refine((v) => normalisePhone(v), phoneHint),
  email: z.string().trim().toLowerCase().email('Enter your email address'),
  region: z.enum(regions, { message: 'Choose your region' }),
  password: z.string().min(8, 'Use at least 8 characters').max(200),
  website: z.string().optional(),
});

/**
 * Whether new engineers wait for an admin's approval. Off for now (Nov 2026): anyone with the invite link gets an
 * engineer account at once and the admins get a text saying who joined. ENGINEER_APPROVAL=on brings the approval back.
 */
const approvalOn = () => (process.env.ENGINEER_APPROVAL ?? '').trim().toLowerCase() === 'on';

/**
 * An engineer registers with the invite link (/engineer/join?code=…). Without approval (the default for now) the
 * account works straight away; with ENGINEER_APPROVAL=on it waits for an admin, who gets a text to approve it.
 */
export async function joinAsEngineer(_prev: JoinState, form: FormData): Promise<JoinState> {
  const raw = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const values = { name: raw.name ?? '', phone: raw.phone ?? '', email: raw.email ?? '', region: raw.region ?? '' };
  if (!(await checkInvite(raw.code))) return { errors: { form: 'This invite link has expired. Ask your manager for a new one.' }, values };
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const errors: JoinState['errors'] = {};
    for (const issue of parsed.error.issues) errors[issue.path[0] as keyof NonNullable<JoinState['errors']>] ??= issue.message;
    return { errors, values };
  }
  const d = parsed.data;
  if (d.website) return {}; // a bot filled the hidden field
  const ip = ((await headers()).get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  if (await sharedLimited(`join:${ip}`, 10, 60 * 60_000)) return { errors: { form: 'Too many registrations from this connection. Please try again in an hour.' }, values };
  if (!appwrite) return { errors: { form: 'Registration isn’t open yet (the database isn’t connected). Please tell your manager.' }, values };
  // An admin or sales address gets its role from the address: it can't be claimed through an engineer invite
  const r = roleFor(d.email);
  if (r === 'admin' || r === 'sales') return { errors: { email: 'This is a Flokefama staff address. Register it under Register on flokefama.com/login: we’ll email a link to confirm it.' }, values };
  const waiting = approvalOn();
  try {
    if (await accountExists(d.email)) return { errors: { email: 'There is already an account with this email. Sign in at the engineer portal instead.' }, values };
    const { salt, hash } = await hashPassword(d.password);
    await saveAccount({ id: `${waiting ? PENDING_PREFIX : ENGINEER_ID_PREFIX}${crypto.randomUUID().slice(0, 8)}`, name: d.name, email: d.email, organisation: engineerOrganisation(d.region), phone: showPhone(d.phone), salt, hash });
  } catch {
    return { errors: { form: 'We couldn’t save your registration. Check your connection and try again.' }, values };
  }
  const text = waiting
    ? `New engineer to approve: ${d.name} (${d.region}), ${showPhone(d.phone)}. Approve: ${siteUrl}/admin?tab=team`
    : `New engineer joined: ${d.name} (${d.region}), ${showPhone(d.phone)}. See or remove: ${siteUrl}/admin?tab=team`;
  await textAdmins('engineer-join', d.email, text).catch((e) => console.error('join: admin text failed', e));
  forgetTeam();
  revalidatePath('/admin');
  return { done: { name: d.name, waiting } };
}

/** Admin console → Engineers: approve a registration. The engineer gets a text with where to sign in. */
export async function approveEngineer(form: FormData) {
  const s = await getAdminSession();
  if (s?.role !== 'admin') return;
  const who = await approve(String(form.get('id') ?? '')).catch((e) => (console.error('approve failed', e), null));
  if (who?.phone) await textPerson('engineer-approved', who.name, who.phone, `Hello ${who.name.split(' ')[0]}, your Flokefama engineer account is approved. Sign in: ${siteUrl}/engineer/login`).catch(() => {});
  revalidatePath('/admin');
}

export interface HeadState {
  error?: string;
  /** Bumped on each change, so the form can say it's saved */
  saved?: number;
}

/**
 * Admin console → Engineers: make an engineer the head of engineering, or not. Any number of engineers can be head.
 * They get a text saying so, sent after the page has answered (so the button doesn't wait on the SMS gateway).
 */
export async function setHeadEngineer(_prev: HeadState, form: FormData): Promise<HeadState> {
  const s = await getAdminSession();
  if (s?.role !== 'admin') return { error: 'Please sign in again.' };
  const id = String(form.get('id') ?? '');
  const on = form.get('on') === '1';
  const result = await setHead(id, on).catch((e) => {
    console.error('set head failed', id, on, e);
    return { error: 'It couldn’t be saved (the database didn’t answer). Please try again.' };
  });
  if ('error' in result) {
    console.error('set head refused', id, on, result.error);
    return { error: result.error };
  }
  console.info(`[admin] ${s.email} ${on ? 'made' : 'removed'} head of engineering: ${result.name}${result.changed ? '' : ' (no change)'}`);
  // Tell them: the role changes what they can do and which texts they get
  if (result.changed && result.phone) {
    const first = result.name.split(' ')[0];
    const text = on
      ? `${first}, you are now Flokefama's head of engineering. You can give any job to any engineer, and you'll get texts about urgent jobs nobody has taken. ${siteUrl}/engineer`
      : `${first}, you are no longer Flokefama's head of engineering. Your engineer account is unchanged. ${siteUrl}/engineer`;
    after(() => textPerson(on ? 'head-on' : 'head-off', result.name, result.phone, text).catch((e) => console.error('head: text failed', e)));
  }
  revalidatePath('/admin');
  return { saved: Date.now() };
}

/** Admin console → Engineers: decline a registration (deletes it). */
export async function declineEngineer(form: FormData) {
  const s = await getAdminSession();
  if (s?.role !== 'admin') return;
  await decline(String(form.get('id') ?? '')).catch((e) => console.error('decline failed', e));
  revalidatePath('/admin');
}
