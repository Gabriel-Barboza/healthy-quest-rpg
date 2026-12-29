// 32x32 RPG Maker-style 32-Bit Pixel-Art SVG Icon Library
// Rich 4-tone shading, crisp #120c1c dark outline, white specular highlights.
// Loose icons for items/menus/UI + circular glass orbs for Hero mood/status badges.

const O = '#120c1c';

function svg32(body) {
  return `<svg viewBox="0 0 32 32" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
}

// Helper for circular status/mood orbs (rows 2-4 of RPG Maker reference)
function orb32(rimDark, rimMid, rimHi, innerDark, innerMid, innerHi, glyph) {
  return svg32(`
    <path d="M10 2h12v2h4v2h2v4h2v12h-2v4h-2v2h-4v2H10v-2H6v-2H4v-4H2V10h2V6h2V4h4V2z" fill="${O}"/>
    <path d="M10 4h12v2h4v4h2v12h-2v4h-4v2H10v-2H6v-4H4V10h2V6h4V4z" fill="${rimDark}"/>
    <path d="M11 5h10v1h4v4h1v12h-1v4h-4v1H11v-1H7v-4H6V10h1V6h4V5z" fill="${rimMid}"/>
    <path d="M10 6h12v2h2v2h2v12h-2v2h-2v2H10v-2H8v-2H6V10h2V8h2V6z" fill="${innerDark}"/>
    <path d="M11 7h10v2h3v3h1v8h-1v3h-3v2H11v-2H8v-3H7v-8h1V9h3V7z" fill="${innerMid}"/>
    <path d="M11 7h8v2h-6v2h-2v4H9v-5h2V7z" fill="${innerHi}"/>
    <rect x="9" y="7" width="3" height="2" fill="#ffffff" opacity="0.85"/>
    <rect x="11" y="5" width="6" height="1" fill="${rimHi}"/>
    ${glyph}
  `);
}

export const PIXEL_ICONS = {
  // ===== 1. NAVIGATION & CORE RPG =====
  hero: svg32(`
    <path d="M6 3h20v3h2v11h-2v4h-2v3h-3v3h-3v2h-4v-2h-3v-3H8v-3H6v-4H4V6h2V3z" fill="${O}"/>
    <path d="M8 5h16v2h2v9h-2v4h-2v3h-3v2h-2v2h-2v-2h-2v-2h-3v-3H8v-4H6V7h2V5z" fill="#b45309"/>
    <path d="M9 6h14v2h1v8h-2v3h-2v3h-3v2h-2v-2h-3v-3h-2v-3H8V8h1V6z" fill="#facc15"/>
    <path d="M10 8h12v8h-2v3h-2v2h-4v-2h-2v-3h-2V8z" fill="#0284c7"/>
    <path d="M10 8h6v13h-2v-2h-2v-3h-2V8z" fill="#38bdf8"/>
    <path d="M15 9h2v4h4v2h-4v5h-2v-5h-4v-2h4V9z" fill="#fef08a"/>
    <rect x="11" y="9" width="2" height="2" fill="#e0f2fe"/>
    <rect x="9" y="6" width="6" height="1" fill="#fef9c3"/>
  `),
  royal: svg32(`
    <path d="M3 10h4v4h3V7h4v5h4V7h4v7h3v-4h4v15H3V10z" fill="${O}"/>
    <path d="M5 12h2v5h4V9h2v6h6V9h2v8h4v-5h2v11H5V12z" fill="#ca8a04"/>
    <path d="M6 13h2v5h4v-7h1v6h6v-6h1v7h4v-5h2v7H6v-7z" fill="#facc15"/>
    <rect x="6" y="19" width="20" height="4" fill="#a16207"/>
    <rect x="6" y="21" width="20" height="2" fill="#fef08a"/>
    <rect x="14" y="19" width="4" height="3" fill="#dc2626"/>
    <rect x="15" y="19" width="2" height="1" fill="#fecaca"/>
    <rect x="8" y="19" width="3" height="2" fill="#38bdf8"/>
    <rect x="21" y="19" width="3" height="2" fill="#38bdf8"/>
    <rect x="11" y="9" width="2" height="2" fill="#fef9c3"/>
    <rect x="19" y="9" width="2" height="2" fill="#fef9c3"/>
  `),
  workouts: svg32(`
    <path d="M2 11h4V8h5v5h10V8h5v3h4v10h-4v3h-5v-5H11v5H6v-3H2V11z" fill="${O}"/>
    <rect x="4" y="13" width="3" height="6" fill="#475569"/>
    <rect x="7" y="10" width="3" height="12" fill="#64748b"/>
    <rect x="7" y="10" width="2" height="5" fill="#cbd5e1"/>
    <rect x="8" y="11" width="1" height="2" fill="#ffffff"/>
    <rect x="25" y="13" width="3" height="6" fill="#475569"/>
    <rect x="22" y="10" width="3" height="12" fill="#64748b"/>
    <rect x="22" y="10" width="2" height="5" fill="#cbd5e1"/>
    <rect x="23" y="11" width="1" height="2" fill="#ffffff"/>
    <rect x="10" y="14" width="12" height="4" fill="#94a3b8"/>
    <rect x="10" y="14" width="12" height="2" fill="#f1f5f9"/>
  `),
  battle: svg32(`
    <path d="M2 6h9l5 2 5-2h9v20h-9l-5 2-5-2H2V6z" fill="${O}"/>
    <path d="M4 8h7v16H4V8z" fill="#d97706"/>
    <path d="M11 8l5 2v16l-5-2V8z" fill="#b45309"/>
    <path d="M16 10l5-2v16l-5 2V10z" fill="#f59e0b"/>
    <path d="M21 8h7v16h-7V8z" fill="#fde68a"/>
    <rect x="6" y="11" width="4" height="5" fill="#22c55e"/>
    <rect x="7" y="12" width="2" height="2" fill="#86efac"/>
    <rect x="17" y="12" width="5" height="6" fill="#38bdf8"/>
    <rect x="19" y="14" width="3" height="3" fill="#0284c7"/>
    <rect x="13" y="16" width="3" height="3" fill="#dc2626"/>
    <rect x="14" y="17" width="1" height="1" fill="#fef08a"/>
    <rect x="22" y="10" width="4" height="3" fill="#4ade80"/>
  `),
  health: svg32(`
    <path d="M14 2h4v3h2v3h2v4h2v4h1v6h-2v4h-3v2h-3v2h-2v-2h-3v-2H9v-4H7v-6h1v-4h2V8h2V5h2V2z" fill="${O}"/>
    <path d="M15 4h2v3h2v3h2v4h2v7h-2v3h-3v2h-4v-2h-3v-3H9v-7h2v-4h2V7h2V4z" fill="#0284c7"/>
    <path d="M15 5h2v3h1v3h2v4h1v6h-2v3h-3v1h-3v-1h-2v-3h-1v-6h1v-4h2V8h2V5z" fill="#38bdf8"/>
    <path d="M12 13h3v7h-2v-2h-1v-5z" fill="#bae6fd"/>
    <rect x="12" y="12" width="2" height="4" fill="#ffffff"/>
    <rect x="14" y="8" width="2" height="3" fill="#e0f2fe"/>
  `),
  config: svg32(`
    <path d="M12 2h8v4h3v2h3v-1h4v6h-3v6h3v6h-4v-1h-3v2h-3v4h-8v-4H9v-2H6v1H2v-6h3v-6H2V7h4v1h3V6h3V2z" fill="${O}"/>
    <path d="M14 4h4v4h3v2h4v3h-2v6h2v3h-4v2h-3v4h-4v-4h-3v-2H7v-3h2v-6H7v-3h4V8h3V4z" fill="#64748b"/>
    <path d="M14 5h4v4h3v2h3v1h-2v8h2v1h-3v2h-3v3h-4v-3h-3v-2H8v-1h2v-8H8v-1h3V9h3V5z" fill="#cbd5e1"/>
    <rect x="14" y="5" width="4" height="2" fill="#f8fafc"/>
    <path d="M12 11h8v10h-8V11z" fill="${O}"/>
    <rect x="13" y="12" width="6" height="8" fill="#1e293b"/>
    <rect x="14" y="13" width="4" height="6" fill="#0f172a"/>
  `),

  // ===== 2. HUD & STATS =====
  energy: svg32(`
    <path d="M15 2h9l-4 10h7L12 30l3-11H7L15 2z" fill="${O}"/>
    <path d="M16 4h6l-4 10h6L14 27l3-10h-7L16 4z" fill="#ea580c"/>
    <path d="M16 5h5l-4 9h6L15 25l2-9h-6L16 5z" fill="#facc15"/>
    <path d="M16 6h3l-3 7h4l-4 6 1-5h-4l3-8z" fill="#fef9c3"/>
  `),
  streak: svg32(`
    <path d="M14 2h4v4h3v3h2v4h3v9h-2v4h-4v3H12v-3H8v-4H6v-9h3V9h2V6h3V2z" fill="${O}"/>
    <path d="M15 4h2v4h3v3h2v4h2v7h-2v3h-3v2h-6v-2h-3v-3H8v-7h2v-4h2V8h3V4z" fill="#dc2626"/>
    <path d="M15 7h2v4h3v4h2v6h-2v3h-3v1h-4v-1h-3v-3H9v-6h2v-4h4V7z" fill="#f97316"/>
    <path d="M14 14h4v3h2v5h-2v3h-4v-3h-2v-5h2v-3z" fill="#facc15"/>
    <rect x="15" y="18" width="2" height="5" fill="#fef9c3"/>
  `),
  gold: svg32(`
    <path d="M10 3h12v2h4v4h2v14h-2v4h-4v2H10v-2H6v-4H4V9h2V5h4V3z" fill="${O}"/>
    <path d="M10 5h12v2h3v3h2v12h-2v3h-3v2H10v-2H7v-3H5V10h2V7h3V5z" fill="#b45309"/>
    <path d="M11 6h10v2h3v3h1v10h-1v3h-3v2H11v-2H8v-3H7V11h1V8h3V6z" fill="#facc15"/>
    <rect x="10" y="9" width="12" height="14" fill="#eab308"/>
    <rect x="14" y="10" width="4" height="12" fill="#fef08a"/>
    <rect x="9" y="8" width="4" height="3" fill="#ffffff"/>
  `),
  hp: svg32(`
    <path d="M6 5h7v2h2v2h2V7h2V5h7v2h2v3h2v6h-2v4h-3v3h-3v3h-3v3h-6v-3h-3v-3H7v-3H4v-4H2v-6h2V7h2V5z" fill="${O}"/>
    <path d="M7 7h5v2h2v2h4V9h2V7h5v2h2v7h-2v3h-3v3h-3v3h-6v-3h-3v-3H7v-3H5V9h2V7z" fill="#b91c1c"/>
    <path d="M8 8h4v2h2v2h4v-2h2V8h4v2h2v5h-2v3h-3v3h-3v2h-4v-2h-3v-3H8v-3H6v-5h2V8z" fill="#ef4444"/>
    <rect x="8" y="9" width="4" height="3" fill="#fca5a5"/>
    <rect x="8" y="9" width="2" height="2" fill="#ffffff"/>
  `),
  xp: svg32(`
    <path d="M14 2h4v7h3v2h8v5h-4v3h-2v3h2v6h-6v-2h-6v2H7v-6h2v-3H7v-3H3v-5h8V9h3V2z" fill="${O}"/>
    <path d="M15 4h2v7h4v2h6v2h-4v3h-2v4h2v4h-4v-2h-6v2H9v-4h2v-4H9v-3H5v-2h6v-2h4V4z" fill="#ca8a04"/>
    <path d="M15 6h2v6h4v1h4v2h-4v3h-1v4h1v2h-3v-2h-4v2h-3v-2h1v-4h-1v-3H7v-2h4v-1h4V6z" fill="#facc15"/>
    <rect x="14" y="10" width="4" height="4" fill="#fef9c3"/>
    <rect x="15" y="7" width="2" height="3" fill="#ffffff"/>
  `),
  str: svg32(`
    <path d="M21 2h9v9l-3 3-8 8 2 2-3 3-3-3-4 4-3 2-4-4 2-3 4-4-3-3 3-3 2 2 8-8 3-3z" fill="${O}"/>
    <path d="M22 4h6v6l-9 9-4-4 7-7 2-2z" fill="#94a3b8"/>
    <path d="M23 5h4v4l-8 8-3-3 7-7z" fill="#e2e8f0"/>
    <rect x="24" y="5" width="3" height="2" fill="#ffffff"/>
    <path d="M10 15l7 7-2 2-7-7 2-2z" fill="#facc15"/>
    <rect x="11" y="16" width="2" height="2" fill="#fef9c3"/>
    <path d="M6 21l5 5-3 3-5-5 3-3z" fill="#92400e"/>
    <rect x="5" y="25" width="3" height="3" fill="#facc15"/>
  `),
  end: svg32(`
    <path d="M6 3h20v14h-2v4h-3v3h-3v3h-4v-3h-3v-3H8v-4H6V3z" fill="${O}"/>
    <path d="M8 5h16v11h-2v4h-3v3h-6v-3h-3v-4H8V5z" fill="#1e3a8a"/>
    <path d="M9 6h14v10h-2v3h-3v3h-4v-3h-3v-3H9V6z" fill="#38bdf8"/>
    <path d="M9 6h7v16h-2v-3h-3v-3H9V6z" fill="#7dd3fc"/>
    <rect x="11" y="8" width="3" height="4" fill="#ffffff"/>
  `),
  vit: svg32(`
    <path d="M6 5h7v2h2v2h2V7h2V5h7v2h2v3h2v6h-2v4h-3v3h-3v3h-3v3h-6v-3h-3v-3H7v-3H4v-4H2v-6h2V7h2V5z" fill="${O}"/>
    <path d="M7 7h5v2h2v2h4V9h2V7h5v2h2v7h-2v3h-3v3h-3v3h-6v-3h-3v-3H7v-3H5V9h2V7z" fill="#15803d"/>
    <path d="M8 8h4v2h2v2h4v-2h2V8h4v2h2v5h-2v3h-3v3h-3v2h-4v-2h-3v-3H8v-3H6v-5h2V8z" fill="#22c55e"/>
    <rect x="8" y="9" width="4" height="3" fill="#86efac"/>
    <rect x="8" y="9" width="2" height="2" fill="#ffffff"/>
  `),
  agi: svg32(`
    <path d="M3 14h12l7-7h7v6l-8 10H6v-5H3v-4z" fill="${O}"/>
    <path d="M5 16h11l6-6h5v3l-7 8H8v-5H5z" fill="#7c3aed"/>
    <path d="M7 16h10l5-5h4v2l-6 6H9v-3H7z" fill="#c084fc"/>
    <rect x="16" y="11" width="5" height="2" fill="#f3e8ff"/>
    <rect x="3" y="21" width="7" height="2" fill="#38bdf8"/>
    <rect x="5" y="25" width="9" height="2" fill="#7dd3fc"/>
  `),

  // ===== 3. HERO MOOD ORBS (Circular glass medallions like rows 2-4 of reference) =====
  moodSuper: orb32('#b45309', '#facc15', '#fef9c3', '#713f12', '#eab308', '#fef08a', `
    <path d="M16 8h5l-3 7h4l-7 10 2-7h-4l3-10z" fill="${O}"/>
    <path d="M17 9h3l-3 6h4l-5 8 1-6h-3l3-8z" fill="#ffffff"/>
  `),
  moodPumped: orb32('#14532d', '#22c55e', '#86efac', '#052e16', '#16a34a', '#4ade80', `
    <path d="M15 8h2v3h3v3h2v6h-2v3h-8v-3h-2v-6h2v-3h3V8z" fill="${O}"/>
    <path d="M15 10h2v3h2v2h1v5h-2v2h-4v-2h-2v-5h1v-2h2v-3z" fill="#f97316"/>
    <rect x="14" y="15" width="4" height="5" fill="#fef08a"/>
  `),
  moodNormal: orb32('#1e3a8a', '#38bdf8', '#bae6fd', '#0c4a6e', '#0284c7', '#7dd3fc', `
    <path d="M11 10h10v7h-2v3h-2v2h-2v-2h-2v-3h-2v-7z" fill="${O}"/>
    <path d="M12 11h8v5h-2v3h-4v-3h-2v-5z" fill="#e0f2fe"/>
    <rect x="13" y="12" width="3" height="3" fill="#ffffff"/>
  `),
  moodDehydrated: orb32('#7f1d1d', '#ef4444', '#fca5a5', '#450a0a', '#b91c1c', '#f87171', `
    <path d="M15 8h2v3h2v3h1v6h-2v3h-4v-3h-2v-6h1v-3h2V8z" fill="${O}"/>
    <path d="M15 10h2v3h1v6h-4v-6h1v-3z" fill="#38bdf8"/>
    <rect x="15" y="13" width="1" height="3" fill="#ffffff"/>
  `),
  moodSluggish: orb32('#334155', '#94a3b8', '#e2e8f0', '#0f172a', '#475569', '#64748b', `
    <path d="M10 11h8v2l-5 5h5v2h-8v-2l5-5h-5v-2z" fill="${O}"/>
    <path d="M11 12h6v1l-5 5h5v1h-6v-1l5-5h-5v-1z" fill="#e2e8f0"/>
    <rect x="19" y="9" width="4" height="1" fill="#cbd5e1"/>
    <rect x="20" y="11" width="3" height="1" fill="#cbd5e1"/>
    <rect x="19" y="13" width="4" height="1" fill="#cbd5e1"/>
  `),

  // ===== 4. WORKOUTS, TIME & STATUS =====
  run: svg32(`
    <path d="M10 6h6v4h4v4h6v4h2v6H6v-5h4v-5H8v-4h2V6z" fill="${O}"/>
    <path d="M12 8h3v4h4v4h6v4H8v-3h4v-5h-2V8z" fill="#dc2626"/>
    <rect x="8" y="20" width="18" height="3" fill="#f8fafc"/>
    <rect x="13" y="10" width="3" height="3" fill="#fca5a5"/>
    <rect x="16" y="16" width="5" height="2" fill="#fef08a"/>
  `),
  home: svg32(`
    <path d="M14 3h4v2h3v2h3v3h3v3h2v3h-3v12H6V16H3v-3h2v-3h3V7h3V5h3V3z" fill="${O}"/>
    <path d="M14 5h4v2h3v3h3v3h2v1H6v-1h2v-3h3V7h3V5z" fill="#dc2626"/>
    <rect x="8" y="14" width="16" height="12" fill="#e2e8f0"/>
    <rect x="13" y="18" width="6" height="8" fill="#92400e"/>
    <rect x="14" y="19" width="4" height="7" fill="#d97706"/>
    <rect x="10" y="16" width="3" height="3" fill="#38bdf8"/>
    <rect x="19" y="16" width="3" height="3" fill="#38bdf8"/>
  `),
  walk: svg32(`
    <path d="M8 5h6v10H8V5zm10 8h6v10h-6V13zM8 17h6v5H8v-5zm10 8h6v4h-6v-4z" fill="${O}"/>
    <rect x="10" y="7" width="2" height="6" fill="#34d399"/>
    <rect x="10" y="18" width="2" height="3" fill="#10b981"/>
    <rect x="20" y="15" width="2" height="6" fill="#34d399"/>
    <rect x="20" y="26" width="2" height="2" fill="#10b981"/>
  `),
  stretch: svg32(`
    <path d="M15 3h6v3h4v4h3v7h-3v5h-5v4h-4v3h-3v-4h-4v-4H6v-6h3v-5h3V6h3V3z" fill="${O}"/>
    <path d="M16 5h4v3h3v4h2v5h-3v4h-5v3h-5v-3H9v-4H8v-4h3V9h3V6h2V5z" fill="#16a34a"/>
    <path d="M16 6h3v3h3v4h1v3h-3v3h-4v2h-3v-3h-2v-4h2v-4h3V6z" fill="#4ade80"/>
    <rect x="13" y="11" width="6" height="2" fill="#dcfce7"/>
    <rect x="15" y="13" width="2" height="10" fill="#14532d"/>
  `),
  clock: svg32(`
    <path d="M7 3h18v4h-2v4h-2v3h-2v4h2v3h2v4h2v4H7v-4h2v-4h2v-3h2v-4h-2v-3H9V7H7V3z" fill="${O}"/>
    <rect x="9" y="5" width="14" height="2" fill="#facc15"/>
    <rect x="9" y="25" width="14" height="2" fill="#facc15"/>
    <path d="M11 7h10v4h-2v3h-6v-3h-2V7z" fill="#bae6fd"/>
    <path d="M13 9h6v3h-2v2h-2v-2h-2V9z" fill="#f59e0b"/>
    <path d="M13 18h6v3h2v4H11v-4h2v-3z" fill="#bae6fd"/>
    <path d="M12 22h8v3h-8v-3z" fill="#f59e0b"/>
  `),
  calendar: svg32(`
    <path d="M4 5h5V2h4v3h6V2h4v3h5v24H4V5z" fill="${O}"/>
    <rect x="6" y="7" width="20" height="5" fill="#dc2626"/>
    <rect x="10" y="4" width="2" height="4" fill="#e2e8f0"/>
    <rect x="20" y="4" width="2" height="4" fill="#e2e8f0"/>
    <rect x="6" y="12" width="20" height="15" fill="#f8fafc"/>
    <rect x="9" y="15" width="3" height="3" fill="#4ade80"/>
    <rect x="14" y="15" width="3" height="3" fill="#38bdf8"/>
    <rect x="19" y="15" width="3" height="3" fill="#cbd5e1"/>
    <rect x="9" y="20" width="3" height="3" fill="#cbd5e1"/>
    <rect x="14" y="20" width="3" height="3" fill="#facc15"/>
    <rect x="19" y="20" width="3" height="3" fill="#4ade80"/>
  `),
  history: svg32(`
    <path d="M5 3h22v26H5V3z" fill="${O}"/>
    <rect x="7" y="5" width="18" height="22" fill="#fde68a"/>
    <rect x="7" y="5" width="18" height="3" fill="#f59e0b"/>
    <rect x="10" y="11" width="12" height="2" fill="#78350f"/>
    <rect x="10" y="15" width="12" height="2" fill="#78350f"/>
    <rect x="10" y="19" width="9" height="2" fill="#78350f"/>
    <rect x="10" y="23" width="6" height="2" fill="#b45309"/>
  `),
  sun: svg32(`
    <path d="M14 2h4v4h-4V2zm0 24h4v4h-4v-4zM2 14h4v4H2v-4zm24 0h4v4h-4v-4zM5 5h4v4H5V5zm18 0h4v4h-4V5zM5 23h4v4H5v-4zm18 0h4v4h-4v-4z" fill="#f59e0b"/>
    <path d="M10 8h12v2h2v12h-2v2H10v-2H8V10h2V8z" fill="${O}"/>
    <rect x="10" y="10" width="12" height="12" fill="#facc15"/>
    <rect x="11" y="11" width="6" height="5" fill="#fef9c3"/>
  `),
  check: svg32(`
    <path d="M23 5h5v5L14 26h-4L4 19v-5h5l3 4L23 5z" fill="${O}"/>
    <path d="M24 7h2v2L13 24h-2l-5-6v-2h2l4 5L24 7z" fill="#16a34a"/>
    <path d="M24 7h2v1L12 22l-5-5v-1h2l3 4L24 7z" fill="#4ade80"/>
    <rect x="23" y="8" width="2" height="2" fill="#dcfce7"/>
  `),
  cross: svg32(`
    <path d="M5 5h6l5 6 5-6h6v6l-6 5 6 5v6h-6l-5-6-5 6H5v-6l6-5-6-5V5z" fill="${O}"/>
    <path d="M7 7h3l6 7 6-7h3v3l-7 6 7 6v3h-3l-6-7-6 7H7v-3l7-6-7-6V7z" fill="#dc2626"/>
    <path d="M8 8h2l6 7 6-7h2v1l-7 6-2-2-7-5z" fill="#f87171"/>
  `),
  lock: svg32(`
    <path d="M10 3h12v3h2v7h3v16H5V13h3V6h2V3z" fill="${O}"/>
    <path d="M12 5h8v8h-3V8h-2v5h-3V5z" fill="#94a3b8"/>
    <rect x="12" y="5" width="3" height="2" fill="#f8fafc"/>
    <rect x="7" y="15" width="18" height="12" fill="#d97706"/>
    <rect x="7" y="15" width="18" height="3" fill="#facc15"/>
    <rect x="14" y="18" width="4" height="4" fill="${O}"/>
    <rect x="15" y="22" width="2" height="3" fill="${O}"/>
  `),
  plus: svg32(`
    <path d="M12 4h8v8h8v8h-8v8h-8v-8H4v-8h8V4z" fill="${O}"/>
    <path d="M14 6h4v8h8v4h-8v8h-4v-8H6v-4h8V6z" fill="#16a34a"/>
    <rect x="14" y="6" width="4" height="3" fill="#86efac"/>
    <rect x="6" y="14" width="8" height="2" fill="#4ade80"/>
  `),

  // ===== 5. COMBAT, SHOP & COSMETICS =====
  sword: svg32(`
    <path d="M21 2h9v9l-3 3-8 8 2 2-3 3-3-3-4 4-3 2-4-4 2-3 4-4-3-3 3-3 2 2 8-8 3-3z" fill="${O}"/>
    <path d="M22 4h6v6l-9 9-4-4 7-7 2-2z" fill="#94a3b8"/>
    <path d="M23 5h4v4l-8 8-3-3 7-7z" fill="#e2e8f0"/>
    <rect x="24" y="5" width="3" height="2" fill="#ffffff"/>
    <path d="M10 15l7 7-2 2-7-7 2-2z" fill="#facc15"/>
    <path d="M6 21l5 5-3 3-5-5 3-3z" fill="#92400e"/>
  `),
  special: svg32(`
    <path d="M14 2h4v6l5-4 4 4-4 5h7v6h-7l4 5-4 4-5-4v6h-4v-6l-5 4-4-4 4-5H2v-6h7L5 8l4-4 5 4V2z" fill="${O}"/>
    <path d="M15 4h2v7l6-5 2 2-5 6h8v4h-8l5 6-2 2-6-5v7h-2v-7l-6 5-2-2 5-6H4v-4h8L7 8l2-2 6 5V4z" fill="#f97316"/>
    <rect x="11" y="11" width="10" height="10" fill="#facc15"/>
    <rect x="13" y="13" width="6" height="6" fill="#fef9c3"/>
  `),
  potion: svg32(`
    <path d="M11 2h10v5h-2v4l7 7v11H6V18l7-7V7h-2V2z" fill="${O}"/>
    <rect x="13" y="4" width="6" height="3" fill="#d97706"/>
    <rect x="13" y="7" width="6" height="4" fill="#cbd5e1"/>
    <path d="M8 19l5-6h6l5 6v8H8v-8z" fill="#0284c7"/>
    <path d="M9 19l4-5h6l4 5v6H9v-6z" fill="#38bdf8"/>
    <rect x="10" y="19" width="3" height="5" fill="#e0f2fe"/>
    <rect x="11" y="18" width="2" height="2" fill="#ffffff"/>
  `),
  amulet: svg32(`
    <path d="M10 3h12v4h-3v4h4v3h3v10h-3v3h-3v2h-8v-2H9v-3H6V14h3v-3h4V7h-3V3z" fill="${O}"/>
    <rect x="12" y="5" width="8" height="2" fill="#facc15"/>
    <path d="M10 13h12v2h2v8h-2v2H10v-2H8v-8h2v-2z" fill="#eab308"/>
    <rect x="11" y="15" width="10" height="8" fill="#a855f7"/>
    <rect x="12" y="16" width="5" height="4" fill="#e9d5ff"/>
    <rect x="12" y="16" width="2" height="2" fill="#ffffff"/>
  `),
  forge: svg32(`
    <path d="M14 2h4v4h3v5h-2v2h9v5h-4v3h2v8H6v-8h2v-3H4v-5h9v-2h-2V6h3V2z" fill="${O}"/>
    <path d="M15 4h2v4h2v4h-6V8h2V4z" fill="#f97316"/>
    <rect x="15" y="7" width="2" height="4" fill="#fef08a"/>
    <rect x="6" y="15" width="20" height="4" fill="#64748b"/>
    <rect x="6" y="15" width="20" height="2" fill="#cbd5e1"/>
    <rect x="10" y="19" width="12" height="4" fill="#475569"/>
    <rect x="8" y="23" width="16" height="4" fill="#334155"/>
  `),
  scroll: svg32(`
    <path d="M6 3h20v6h-2v14h2v6H6v-6h2V9H6V3z" fill="${O}"/>
    <rect x="8" y="5" width="16" height="3" fill="#d97706"/>
    <rect x="8" y="24" width="16" height="3" fill="#d97706"/>
    <rect x="10" y="8" width="12" height="16" fill="#fef3c7"/>
    <rect x="12" y="11" width="8" height="2" fill="#92400e"/>
    <rect x="12" y="15" width="8" height="2" fill="#92400e"/>
    <rect x="12" y="19" width="6" height="2" fill="#b45309"/>
  `),
  palette: svg32(`
    <path d="M10 4h12v2h4v4h2v10h-2v4h-5v2h-5v-4h-3v4H8v-2H4v-5H2V11h2V7h4V5h2V4z" fill="${O}"/>
    <path d="M10 6h12v2h3v3h1v8h-2v3h-4v2h-2v-4h-6v4H9v-2H6v-4H4v-6h2V8h4V6z" fill="#d97706"/>
    <path d="M10 7h11v2h3v8h-2v3h-3v1h-1v-3h-8v3H8v-2H6v-7h2V9h2V7z" fill="#fde68a"/>
    <rect x="9" y="10" width="3" height="3" fill="#ef4444"/>
    <rect x="14" y="9" width="3" height="3" fill="#38bdf8"/>
    <rect x="19" y="11" width="3" height="3" fill="#22c55e"/>
    <rect x="18" y="16" width="3" height="3" fill="#a855f7"/>
  `),
  evo: svg32(`
    <path d="M13 2h6v4h3v4h3v6h-3v4h-3v4h-2v6h-2v-6h-2v-4h-3v-4H7v-6h3V6h3V2z" fill="${O}"/>
    <path d="M14 4h4v4h3v4h2v4h-2v4h-3v4h-4v-4h-3v-4H9v-4h2V8h3V4z" fill="#7c3aed"/>
    <path d="M14 6h4v4h2v6h-2v4h-4v-4h-2v-6h2V6z" fill="#c084fc"/>
    <rect x="14" y="8" width="2" height="5" fill="#ffffff"/>
    <rect x="4" y="7" width="3" height="3" fill="#facc15"/>
    <rect x="25" y="18" width="3" height="3" fill="#38bdf8"/>
  `),
  trophy: svg32(`
    <path d="M6 3h20v4h4v8h-4v4h-5v4h4v6H7v-6h4v-4H6v-4H2V7h4V3z" fill="${O}"/>
    <rect x="4" y="9" width="3" height="4" fill="#ca8a04"/>
    <rect x="25" y="9" width="3" height="4" fill="#ca8a04"/>
    <path d="M8 5h16v10h-3v3H11v-3H8V5z" fill="#facc15"/>
    <rect x="10" y="6" width="4" height="7" fill="#fef9c3"/>
    <rect x="13" y="18" width="6" height="5" fill="#ca8a04"/>
    <rect x="9" y="23" width="14" height="4" fill="#92400e"/>
    <rect x="10" y="24" width="12" height="2" fill="#facc15"/>
  `),
  skull: svg32(`
    <path d="M8 4h16v3h3v11h-3v4h-2v6H10v-6H8v-4H5V7h3V4z" fill="${O}"/>
    <path d="M10 6h12v3h3v8h-3v4h-2v5h-8v-5h-2v-4H7V9h3V6z" fill="#cbd5e1"/>
    <path d="M10 6h10v3h2v6H9V9h1V6z" fill="#f8fafc"/>
    <rect x="10" y="12" width="4" height="4" fill="${O}"/>
    <rect x="18" y="12" width="4" height="4" fill="${O}"/>
    <rect x="15" y="17" width="2" height="3" fill="${O}"/>
    <rect x="13" y="22" width="1" height="4" fill="${O}"/>
    <rect x="16" y="22" width="1" height="4" fill="${O}"/>
    <rect x="19" y="22" width="1" height="4" fill="${O}"/>
  `),
  book: svg32(`
    <path d="M5 4h22v24H5V4z" fill="${O}"/>
    <rect x="7" y="6" width="18" height="20" fill="#7f1d1d"/>
    <rect x="9" y="7" width="14" height="17" fill="#b91c1c"/>
    <rect x="7" y="6" width="3" height="20" fill="#450a0a"/>
    <rect x="12" y="10" width="8" height="6" fill="#facc15"/>
    <rect x="14" y="11" width="4" height="4" fill="#fef08a"/>
    <rect x="10" y="24" width="15" height="2" fill="#fef3c7"/>
  `),
  key: svg32(`
    <path d="M5 9h10v4h14v6h-4v4h-4v-4h-2v3h-4v-3H5V9z" fill="${O}"/>
    <rect x="7" y="11" width="6" height="6" fill="#facc15"/>
    <rect x="9" y="13" width="2" height="2" fill="${O}"/>
    <rect x="13" y="14" width="14" height="3" fill="#eab308"/>
    <rect x="13" y="14" width="14" height="1" fill="#fef08a"/>
    <rect x="23" y="17" width="2" height="4" fill="#ca8a04"/>
    <rect x="17" y="17" width="2" height="3" fill="#ca8a04"/>
  `),
  eye: svg32(`
    <path d="M8 9h16v3h4v8h-4v3H8v-3H4v-8h4V9z" fill="${O}"/>
    <path d="M9 11h14v2h3v6h-3v2H9v-2H6v-6h3v-2z" fill="#f8fafc"/>
    <rect x="12" y="12" width="8" height="8" fill="#0284c7"/>
    <rect x="14" y="14" width="4" height="4" fill="${O}"/>
    <rect x="13" y="13" width="2" height="2" fill="#ffffff"/>
  `),
  terrain: svg32(`
    <path d="M2 8h28v18H2V8z" fill="${O}"/>
    <rect x="4" y="10" width="24" height="14" fill="#0c4a6e"/>
    <path d="M4 24l7-10 5 6 5-8 7 12H4z" fill="#15803d"/>
    <path d="M11 14l2 3h-4l2-3zm10-2l2 3h-4l2-3z" fill="#f8fafc"/>
    <rect x="6" y="11" width="3" height="3" fill="#facc15"/>
  `),
  frame: svg32(`
    <path d="M3 4h26v24H3V4z" fill="${O}"/>
    <rect x="5" y="6" width="22" height="20" fill="#ca8a04"/>
    <rect x="6" y="7" width="20" height="18" fill="#facc15"/>
    <rect x="9" y="10" width="14" height="12" fill="#1e1b2e"/>
    <rect x="6" y="7" width="5" height="2" fill="#fef9c3"/>
  `),

  // ===== 6. HEALTH, FOOD, ROYAL & SYSTEM =====
  plate: svg32(`
    <path d="M5 10h22v12H5V10z" fill="${O}"/>
    <rect x="7" y="12" width="18" height="8" fill="#cbd5e1"/>
    <rect x="9" y="13" width="14" height="6" fill="#f8fafc"/>
    <rect x="10" y="14" width="5" height="4" fill="#22c55e"/>
    <rect x="16" y="14" width="5" height="4" fill="#ea580c"/>
    <rect x="14" y="16" width="3" height="2" fill="#facc15"/>
  `),
  chicken: svg32(`
    <path d="M12 6h12v4h4v10h-4v3h-6v-2l-5 5H7v-4l5-5v-6h0V6z" fill="${O}"/>
    <rect x="14" y="8" width="10" height="11" fill="#b45309"/>
    <rect x="15" y="9" width="8" height="8" fill="#ea580c"/>
    <rect x="16" y="9" width="4" height="3" fill="#fdba74"/>
    <rect x="9" y="20" width="5" height="4" fill="#f8fafc"/>
  `),
  egg: svg32(`
    <path d="M11 4h10v3h3v5h2v9h-2v4h-4v3h-8v-3H8v-4H6v-9h2V7h3V4z" fill="${O}"/>
    <path d="M12 6h8v3h3v11h-3v4h-8v-4H9V9h3V6z" fill="#e2e8f0"/>
    <path d="M12 7h7v3h2v9h-2v3h-7v-3h-2v-9h2V7z" fill="#ffffff"/>
    <rect x="12" y="10" width="2" height="4" fill="#fef9c3"/>
  `),
  meat: svg32(`
    <path d="M5 10h20v3h3v9h-3v3H8v-3H5V10z" fill="${O}"/>
    <rect x="7" y="12" width="19" height="11" fill="#991b1b"/>
    <rect x="8" y="13" width="16" height="8" fill="#ef4444"/>
    <rect x="11" y="15" width="4" height="4" fill="#fef2f2"/>
    <rect x="18" y="14" width="3" height="2" fill="#fca5a5"/>
  `),
  fish: svg32(`
    <path d="M3 10h5l3 3h10v-2h5v4h3v4h-3v4h-5v-2H11l-3 3H3v-5l2-2-2-2v-5z" fill="${O}"/>
    <path d="M10 13h14v8H10v-8z" fill="#0284c7"/>
    <path d="M11 14h12v4H11v-4z" fill="#38bdf8"/>
    <path d="M5 12h4v10H5v-3l2-2-2-2v-3z" fill="#0369a1"/>
    <rect x="21" y="15" width="2" height="2" fill="#ffffff"/>
  `),
  dice: svg32(`
    <path d="M5 5h22v22H5V5z" fill="${O}"/>
    <rect x="7" y="7" width="18" height="18" fill="#e2e8f0"/>
    <rect x="7" y="7" width="18" height="14" fill="#ffffff"/>
    <rect x="10" y="10" width="3" height="3" fill="#dc2626"/>
    <rect x="19" y="10" width="3" height="3" fill="${O}"/>
    <rect x="14" y="14" width="4" height="4" fill="#dc2626"/>
    <rect x="10" y="19" width="3" height="3" fill="${O}"/>
    <rect x="19" y="19" width="3" height="3" fill="${O}"/>
  `),
  scale: svg32(`
    <path d="M14 4h4v4h9v4h-3l3 8h-8l3-8h-4v11h5v4H9v-4h5V12h-4l3 8H5l3-8H5V8h9V4z" fill="${O}"/>
    <rect x="7" y="10" width="18" height="2" fill="#facc15"/>
    <rect x="15" y="6" width="2" height="18" fill="#eab308"/>
    <rect x="11" y="24" width="10" height="2" fill="#ca8a04"/>
    <rect x="6" y="17" width="6" height="2" fill="#fde047"/>
    <rect x="20" y="17" width="6" height="2" fill="#fde047"/>
  `),
  cloud: svg32(`
    <path d="M10 8h10v3h4v3h4v10H4V14h3v-3h3V8z" fill="${O}"/>
    <path d="M11 10h8v3h4v3h3v6H6v-6h3v-3h2v-3z" fill="#bae6fd"/>
    <path d="M11 11h8v3h4v4H7v-4h4v-3z" fill="#f0f9ff"/>
  `),
  bell: svg32(`
    <path d="M13 3h6v3h4v4h2v9h3v4h-8v4h-8v-4H4v-4h3v-9h2V6h4V3z" fill="${O}"/>
    <path d="M11 8h10v11h4v2H7v-2h4V8z" fill="#eab308"/>
    <path d="M12 9h6v10h-6V9z" fill="#facc15"/>
    <rect x="13" y="10" width="2" height="5" fill="#fef9c3"/>
    <rect x="14" y="23" width="4" height="2" fill="#b45309"/>
  `),
  music: svg32(`
    <path d="M12 4h14v16h-4v4h-6v-6h6v-8h-6v12h-4v4H6v-6h6V4z" fill="${O}"/>
    <rect x="14" y="6" width="10" height="3" fill="#c084fc"/>
    <rect x="14" y="9" width="2" height="13" fill="#a855f7"/>
    <rect x="22" y="9" width="2" height="11" fill="#a855f7"/>
    <rect x="8" y="21" width="5" height="3" fill="#e9d5ff"/>
    <rect x="18" y="19" width="5" height="3" fill="#e9d5ff"/>
  `),
  soundOn: svg32(`
    <path d="M4 11h6l8-7v24l-8-7H4V11z" fill="${O}"/>
    <path d="M6 13h5l5-5v16l-5-5H6v-6z" fill="#e2e8f0"/>
    <rect x="21" y="10" width="2" height="12" fill="#4ade80"/>
    <rect x="25" y="7" width="2" height="18" fill="#22c55e"/>
  `),
  soundOff: svg32(`
    <path d="M4 11h6l8-7v24l-8-7H4V11z" fill="${O}"/>
    <path d="M6 13h5l5-5v16l-5-5H6v-6z" fill="#94a3b8"/>
    <path d="M20 11h3l3 4 3-4h3v3l-3 2 3 2v3h-3l-3-4-3 4h-3v-3l3-2-3-2v-3z" fill="#ef4444"/>
  `),
  edit: svg32(`
    <path d="M19 3h6l4 4v6L13 29H4v-9L19 3z" fill="${O}"/>
    <path d="M20 5h4l3 3v4L13 26H7v-6L20 5z" fill="#facc15"/>
    <path d="M20 5h4l3 3v3l-4-4-3-2z" fill="#ef4444"/>
    <rect x="7" y="22" width="4" height="4" fill="#fef3c7"/>
    <rect x="6" y="25" width="2" height="2" fill="${O}"/>
  `),
  phone: svg32(`
    <path d="M8 2h16v28H8V2z" fill="${O}"/>
    <rect x="10" y="4" width="12" height="24" fill="#334155"/>
    <rect x="11" y="6" width="10" height="17" fill="#38bdf8"/>
    <rect x="12" y="7" width="4" height="4" fill="#bae6fd"/>
    <rect x="14" y="25" width="4" height="2" fill="#94a3b8"/>
  `),
  save: svg32(`
    <path d="M4 4h20l4 4v20H4V4z" fill="${O}"/>
    <rect x="6" y="6" width="18" height="20" fill="#2563eb"/>
    <rect x="9" y="6" width="11" height="8" fill="#e2e8f0"/>
    <rect x="16" y="7" width="2" height="6" fill="#334155"/>
    <rect x="9" y="17" width="14" height="8" fill="#f8fafc"/>
    <rect x="11" y="19" width="10" height="2" fill="#94a3b8"/>
  `),
  trash: svg32(`
    <path d="M11 3h10v3h6v4h-2v18H7V10H5V6h6V3z" fill="${O}"/>
    <rect x="7" y="7" width="18" height="3" fill="#ef4444"/>
    <rect x="9" y="10" width="14" height="16" fill="#94a3b8"/>
    <rect x="12" y="12" width="2" height="11" fill="#475569"/>
    <rect x="18" y="12" width="2" height="11" fill="#475569"/>
  `),
  refresh: svg32(`
    <path d="M9 5h14v4h4v6h-5v-4H10v5l-4-3 4-4v-4zm14 10h5v6h-4v4H9v-4h12v-5l4 3-2-4z" fill="${O}"/>
    <rect x="10" y="7" width="12" height="3" fill="#4ade80"/>
    <rect x="10" y="22" width="12" height="3" fill="#38bdf8"/>
  `),
  battery: svg32(`
    <path d="M4 9h21v4h3v6h-3v4H4V9z" fill="${O}"/>
    <rect x="6" y="11" width="17" height="10" fill="#1e293b"/>
    <rect x="7" y="12" width="13" height="8" fill="#22c55e"/>
    <rect x="7" y="12" width="13" height="3" fill="#86efac"/>
    <rect x="25" y="14" width="2" height="4" fill="#94a3b8"/>
  `),
  warning: svg32(`
    <path d="M14 3h4v4h2v4h2v4h2v4h2v4h2v5H4v-5h2v-4h2v-4h2v-4h2V7h2V3z" fill="${O}"/>
    <path d="M15 6h2v4h2v4h2v4h2v4h2v3H7v-3h2v-4h2v-4h2v-4h2V6z" fill="#facc15"/>
    <rect x="15" y="11" width="2" height="8" fill="${O}"/>
    <rect x="15" y="21" width="2" height="2" fill="${O}"/>
  `),
  tower: svg32(`
    <path d="M11 2h10v5h-2v6h3v15H10V13h3V7h-2V2z" fill="${O}"/>
    <rect x="13" y="4" width="6" height="4" fill="#c084fc"/>
    <rect x="14" y="8" width="4" height="6" fill="#7c3aed"/>
    <rect x="12" y="14" width="8" height="12" fill="#4c1d95"/>
    <rect x="15" y="17" width="2" height="5" fill="#fef08a"/>
  `)
};

export function pxIcon(name, extraClass = '') {
  const svg = PIXEL_ICONS[name];
  if (!svg) return '';
  if (!extraClass) return svg;
  return svg.replace('class="px-icon"', `class="px-icon ${extraClass}"`);
}

export function hydratePixelIcons(root = document) {
  if (!root) return;
  root.querySelectorAll('[data-px-icon]').forEach((el) => {
    const name = el.getAttribute('data-px-icon');
    const svg = PIXEL_ICONS[name];
    if (svg) el.innerHTML = svg;
  });
}
