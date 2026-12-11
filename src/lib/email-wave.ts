/**
 * The wave at the bottom of the emails' green header (Flokefama green, with a pale grey wave and dots under it). Given
 * a week of daily visits, each white dot on the green edge is a day, so the daily email's wave is that week's
 * visits; without figures it is a gentle fixed wave. Returns SVG, turned into a picture by app/api/email/wave.
 */
export const WAVE_W = 1160;
export const WAVE_H = 360;

const FALLBACK = [52, 70, 40, 46, 78, 88, 64];

/**
 * `top`: the height of plain green above the wave (the header's logo and title go there). Everything below the green is
 * see-through, so the picture sits on the white card, and on a dark one when a phone shows mail in dark mode.
 */
export function waveSvg(values?: number[], top = 0) {
  const v = values && values.length >= 2 ? values : FALLBACK;
  const W = WAVE_W, H = WAVE_H;
  const min = Math.min(...v), max = Math.max(...v);
  const xs = v.map((_, i) => 170 + i * ((W - 330) / (v.length - 1)));
  const ys = v.map((n, i) => 230 - i * (98 / (v.length - 1)) - ((n - min) / (max - min || 1)) * 90);
  const pts: [number, number][] = [[-60, ys[0] + 40], ...xs.map((x, i): [number, number] => [x, ys[i]]), [W - 20, 60], [W + 60, 10]];
  const path = (p: [number, number][]) => {
    let d = `M${p[0][0]},${p[0][1]}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] ?? p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] ?? p2;
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  };
  const grey = pts.map(([x, y], i): [number, number] => [x - 70, y + 58 + (i % 2 ? 14 : -4)]);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + top}" viewBox="0 0 ${W} ${H + top}">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d7d47"/><stop offset="1" stop-color="#0a6a3c"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000000" stop-opacity="0.08"/><stop offset="0.55" stop-color="#000000" stop-opacity="0.05"/><stop offset="1" stop-color="#000000" stop-opacity="0"/></linearGradient></defs>
${top ? `<rect width="${W}" height="${top + 1}" fill="url(#sky)"/>` : ''}
<g transform="translate(0 ${top})">
<path d="${path(grey)} L${W + 60},${H} L-60,${H} Z" fill="url(#fade)"/>
${grey.slice(1, -2).map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="none" stroke="#000000" stroke-opacity="0.14" stroke-width="3"/>`).join('')}
<path d="${path(pts)} L${W + 60},-1 L-60,-1 Z" fill="#0a6a3c"/>
<path d="${path(pts)}" fill="none" stroke="#000000" stroke-opacity="0.08" stroke-width="6" transform="translate(0 4)"/>
${xs.map((x, i) => `<circle cx="${x.toFixed(1)}" cy="${ys[i].toFixed(1)}" r="10" fill="#ffffff" stroke="#0a6a3c" stroke-width="5"/>`).join('')}
</g>
</svg>`;
}
