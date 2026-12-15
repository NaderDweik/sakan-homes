// Bespoke inline SVG for Sakan Homes, returned as strings so both the Astro page
// and the client script can draw them. Flat shapes only, no shared gradient ids.
import type { Room } from './logic';

const WALLS = ['#e9e2d2', '#dde5dd', '#efe3cf', '#d8dfd9'];
const FLOORS = ['#b48a5a', '#8f7354', '#c9b89a', '#6f5a44'];
const ACCENTS = ['#b8924a', '#6f8b7a', '#8a6a32', '#0f1d19'];

/** Amman at dusk: limestone blocks, arched windows and a brass sun over the hills. */
export function heroArt(): string {
  const blocks = [
    [40, 250, 90, 190, '#e9e2d2'],
    [130, 205, 110, 235, '#f3efe6'],
    [250, 230, 80, 210, '#e3dac7'],
    [340, 180, 120, 260, '#f3efe6'],
    [470, 240, 100, 200, '#e9e2d2'],
  ] as const;
  const windows = blocks
    .map(([x, y, w], i) => {
      const cols = Math.max(1, Math.floor((w - 20) / 26));
      let out = '';
      for (let c = 0; c < cols; c++) {
        const wx = x + 14 + c * 26;
        out += `<path d="M${wx} ${y + 70}v-16a8 8 0 0 1 16 0v16z" fill="#0f1d19" opacity="${i % 2 ? '.55' : '.4'}"/>`;
        out += `<path d="M${wx} ${y + 130}v-16a8 8 0 0 1 16 0v16z" fill="#0f1d19" opacity=".35"/>`;
      }
      return out;
    })
    .join('');
  const rooftops = blocks.map(([x, y, w]) => `<rect x="${x}" y="${y - 6}" width="${w}" height="6" fill="#b8924a" opacity=".7"/>`).join('');
  const body = blocks.map(([x, y, w, h, fill]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`).join('');
  return `<svg class="sk-art sk-art--hero" viewBox="0 0 640 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="640" height="520" fill="#0f1d19"/>
  <circle cx="470" cy="150" r="88" fill="#b8924a" opacity=".28"/>
  <circle cx="470" cy="150" r="54" fill="#b8924a"/>
  <path d="M0 300 Q120 230 240 280 T480 260 T640 240 V520 H0Z" fill="#1c3129"/>
  <path d="M0 360 Q160 300 320 340 T640 320 V520 H0Z" fill="#244036"/>
  ${body}
  ${rooftops}
  ${windows}
  <rect x="0" y="440" width="640" height="80" fill="#0f1d19" opacity=".6"/>
</svg>`;
}

/** An interior sketch for the gallery. kind 0 living, 1 bedroom, 2 kitchen. */
export function roomArt(tone: number, kind: 0 | 1 | 2): string {
  const t = ((tone % 4) + 4) % 4;
  const wall = WALLS[t];
  const floor = FLOORS[t];
  const accent = ACCENTS[t];
  const sky = '#cfe0e6';
  let scene = '';
  if (kind === 0) {
    scene = `
    <rect x="36" y="28" width="92" height="96" rx="46" fill="${sky}" stroke="#0f1d19" stroke-width="3"/>
    <rect x="30" y="150" width="260" height="42" rx="12" fill="${accent}"/>
    <rect x="22" y="132" width="36" height="66" rx="12" fill="${accent}"/>
    <rect x="252" y="132" width="36" height="66" rx="12" fill="${accent}"/>
    <ellipse cx="160" cy="196" rx="118" ry="18" fill="#f3efe6" opacity=".8"/>
    <rect x="232" y="48" width="8" height="88" fill="#0f1d19"/>
    <circle cx="236" cy="42" r="14" fill="#f3efe6" stroke="#0f1d19" stroke-width="2"/>`;
  } else if (kind === 1) {
    scene = `
    <rect x="200" y="30" width="84" height="80" rx="8" fill="${sky}" stroke="#0f1d19" stroke-width="3"/>
    <rect x="60" y="110" width="200" height="60" rx="8" fill="#0f1d19" opacity=".85"/>
    <rect x="66" y="92" width="188" height="36" rx="10" fill="#f3efe6"/>
    <rect x="76" y="96" width="60" height="26" rx="12" fill="${accent}" opacity=".7"/>
    <rect x="150" y="96" width="60" height="26" rx="12" fill="${accent}" opacity=".5"/>
    <rect x="66" y="128" width="188" height="28" rx="6" fill="${accent}"/>
    <rect x="236" y="170" width="6" height="40" fill="#0f1d19"/>`;
  } else {
    scene = `
    <rect x="20" y="28" width="280" height="50" rx="6" fill="#f3efe6" stroke="#0f1d19" stroke-width="2"/>
    <rect x="20" y="150" width="280" height="22" rx="4" fill="#0f1d19" opacity=".85"/>
    <rect x="20" y="172" width="280" height="40" fill="${accent}" opacity=".35"/>
    <rect x="44" y="40" width="54" height="26" rx="4" fill="${accent}"/>
    <rect x="110" y="40" width="54" height="26" rx="4" fill="${accent}" opacity=".7"/>
    <rect x="176" y="40" width="54" height="26" rx="4" fill="${accent}" opacity=".5"/>
    <circle cx="90" cy="136" r="6" fill="#f3efe6"/>
    <circle cx="150" cy="136" r="6" fill="#f3efe6"/>
    <path d="M140 16 L180 16 L176 0 L144 0Z" fill="#0f1d19"/>`;
  }
  return `<svg class="sk-art sk-art--room" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="320" height="220" fill="${wall}"/>
  <rect y="186" width="320" height="34" fill="${floor}"/>
  ${scene}
</svg>`;
}

/** Floor plan drawn from planRooms(). Labels are localised by the caller. */
export function planSvg(rooms: Room[], labels: { living: string; kitchen: string; bath: string; bed: string }): string {
  const name = (r: Room) => (r.kind === 'bed' ? `${labels.bed} ${r.index}` : labels[r.kind]);
  const shapes = rooms
    .map((r) => {
      const fill = r.kind === 'bath' || r.kind === 'kitchen' ? '#efe6d2' : '#fbf9f4';
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${fill}" stroke="#0f1d19" stroke-width="2.5"/>
    <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="14" fill="#0f1d19">${name(r)}</text>`;
    })
    .join('\n    ');
  return `<svg class="sk-plan" viewBox="0 0 400 300" role="img" aria-label="${labels.living} / ${labels.bed}">
    <rect x="20" y="20" width="360" height="260" fill="none" stroke="#0f1d19" stroke-width="5"/>
    ${shapes}
  </svg>`;
}

/** Small empty-state illustration: a skyline with a brass sun, used when lists are empty. */
export function emptyArt(): string {
  return `<svg class="sk-art sk-art--empty" viewBox="0 0 200 120" aria-hidden="true">
  <circle cx="150" cy="40" r="20" fill="#b8924a" opacity=".6"/>
  <rect x="30" y="60" width="34" height="60" fill="#0f1d19" opacity=".85"/>
  <rect x="70" y="40" width="40" height="80" fill="#6f8b7a"/>
  <rect x="116" y="72" width="30" height="48" fill="#0f1d19" opacity=".85"/>
  <rect x="152" y="54" width="28" height="66" fill="#b8924a"/>
  <rect x="10" y="118" width="180" height="2" fill="#0f1d19" opacity=".4"/>
</svg>`;
}
