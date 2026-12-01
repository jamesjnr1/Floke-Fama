// Builds the Sanity Studio (studio/) into public/studio, so it opens at flokefama.com/studio. Runs before `next build`.
// SANITY_STUDIO_BASEPATH=/studio is read by `sanity build` itself (its links and files then start with /studio).
// If it fails, the website still builds (the Studio stays available at flokefama.sanity.studio).
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const run = (cmd, cwd = 'studio') => execSync(cmd, { cwd, stdio: 'inherit', env: { ...process.env, SANITY_STUDIO_PROJECT_ID: process.env.SANITY_STUDIO_PROJECT_ID || 'wq2wc7i8', SANITY_STUDIO_BASEPATH: '/studio' } });

if (process.env.SKIP_STUDIO === '1') {
  console.log('Studio: skipped (SKIP_STUDIO=1)');
} else {
  try {
    if (!existsSync('studio/node_modules/.bin/sanity')) run('npm ci --no-audit --no-fund');
    rmSync('public/studio', { recursive: true, force: true });
    run('npx sanity build ../public/studio -y');
    // The Studio links its icons at /static/…; here they live under /studio/static/
    const index = 'public/studio/index.html';
    writeFileSync(index, readFileSync(index, 'utf8').replaceAll('href="/static/', 'href="/studio/static/'));
    console.log('Studio: built into public/studio (flokefama.com/studio)');
  } catch (e) {
    console.warn('Studio: build failed, the website builds without it.', e?.message ?? e);
  }
}
