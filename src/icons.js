// Crisp 16x16 Pixel-Art SVG Icons (MIT-inspired pixel grid, shape-rendering="crispEdges")
// 100% offline, consistent on Android, iOS, and Desktop (replaces inconsistent OS emojis).

const PIXEL_ICONS = {
  // Navigation (6 tabs)
  hero: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M3 2h10v2h1v5h-1v2h-1v1h-1v1h-1v1H6v-1H5v-1H4v-1H3V9H2V4h1V2z" fill="#090710"/>
    <path d="M4 3h8v2h1v4h-1v2h-1v1H9v1H7v-1H5v-1H4V9H3V5h1V3z" fill="#38bdf8"/>
    <path d="M4 3h4v9H7v-1H5v-1H4V9H3V5h1V3z" fill="#7dd3fc"/>
    <path d="M7 4h2v2h2v2H9v3H7V8H5V6h2V4z" fill="#e0f2fe"/>
  </svg>`,
  royal: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M1 5h2v2h2V4h2v3h2V4h2v3h2V5h2v7H1V5z" fill="#090710"/>
    <path d="M2 6h1v2h3V5h1v3h2V5h1v3h3V6h1v5H2V6z" fill="#facc15"/>
    <path d="M2 9h12v2H2V9z" fill="#ca8a04"/>
    <rect x="7" y="9" width="2" height="1" fill="#ef4444"/>
    <rect x="4" y="9" width="1" height="1" fill="#38bdf8"/>
    <rect x="11" y="9" width="1" height="1" fill="#38bdf8"/>
    <rect x="2" y="11" width="12" height="1" fill="#fef08a"/>
  </svg>`,
  workouts: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="1" y="5" width="3" height="6" fill="#090710"/>
    <rect x="12" y="5" width="3" height="6" fill="#090710"/>
    <rect x="4" y="6" width="8" height="4" fill="#090710"/>
    <rect x="2" y="6" width="2" height="4" fill="#94a3b8"/>
    <rect x="12" y="6" width="2" height="4" fill="#94a3b8"/>
    <rect x="4" y="7" width="8" height="2" fill="#e2e8f0"/>
    <rect x="2" y="6" width="1" height="2" fill="#f8fafc"/>
    <rect x="13" y="6" width="1" height="2" fill="#f8fafc"/>
  </svg>`,
  battle: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M1 3h5l4 1 5-1v10l-5 1-4-1-5 1V3z" fill="#090710"/>
    <path d="M2 4h3v8l-3 1V4z" fill="#4ade80"/>
    <path d="M5 4l4 1v8l-4-1V4z" fill="#22c55e"/>
    <path d="M9 5l5-1v8l-5 1V5z" fill="#38bdf8"/>
    <rect x="7" y="7" width="2" height="2" fill="#facc15"/>
    <rect x="3" y="6" width="1" height="2" fill="#15803d"/>
    <rect x="11" y="8" width="2" height="2" fill="#0284c7"/>
  </svg>`,
  health: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M7 1h2v2h1v2h1v2h1v4h-1v2H9v1H7v-1H5v-2H4V7h1V5h1V3h1V1z" fill="#090710"/>
    <path d="M7 3h2v2h1v2h1v4h-1v1H9v1H7v-1H6v-1H5V7h1V5h1V3z" fill="#38bdf8"/>
    <rect x="6" y="7" width="2" height="3" fill="#e0f2fe"/>
    <rect x="7" y="5" width="1" height="2" fill="#bae6fd"/>
  </svg>`,
  config: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M6 1h4v2h1v1h2v2h2v4h-2v2h-2v1h-1v2H6v-2H5v-1H3v-2H1V6h2V4h2V3h1V1z" fill="#090710"/>
    <path d="M7 2h2v2h2v1h1v2h2v2h-2v2h-1v1H9v2H7v-2H5v-1H4V9H2V7h2V5h1V4h2V2z" fill="#94a3b8"/>
    <rect x="6" y="6" width="4" height="4" fill="#090710"/>
    <rect x="7" y="7" width="2" height="2" fill="#334155"/>
    <rect x="7" y="2" width="2" height="1" fill="#e2e8f0"/>
  </svg>`,

  // HUD & Stats
  energy: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M8 1h4l-2 5h3l-6 9 1-6H5L8 1z" fill="#090710"/>
    <path d="M8 2h3L9 7h3l-5 7 1-5H6l2-7z" fill="#facc15"/>
    <rect x="8" y="3" width="2" height="3" fill="#fef08a"/>
  </svg>`,
  streak: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M7 1h2v2h1v2h2v2h1v5h-1v2H9v1H7v-1H4v-2H3V7h1V5h2V3h1V1z" fill="#090710"/>
    <path d="M7 3h2v2h2v2h1v4h-1v2H5v-2H4V7h1V5h2V3z" fill="#f97316"/>
    <path d="M7 7h2v2h1v3H6V9h1V7z" fill="#facc15"/>
    <rect x="7" y="10" width="2" height="2" fill="#fef08a"/>
  </svg>`,
  gold: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2V2z" fill="#090710"/>
    <path d="M5 3h6v1h1v1h1v6h-1v1h-1v1H5v-1H4v-1H3V5h1V4h1V3z" fill="#facc15"/>
    <rect x="5" y="4" width="6" height="8" fill="#eab308"/>
    <rect x="7" y="5" width="2" height="6" fill="#fef08a"/>
    <rect x="4" y="4" width="2" height="2" fill="#fef9c3"/>
  </svg>`,
  str: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M11 1h4v4l-6 6-2 2-2-2 2-2 6-6z" fill="#090710"/>
    <path d="M12 2h2v2l-6 6-2-2 6-6z" fill="#e2e8f0"/>
    <rect x="12" y="2" width="1" height="2" fill="#ffffff"/>
    <path d="M3 8h4v2H5v2H3v2H1v-2h2v-2H1V8h2z" fill="#facc15"/>
    <rect x="2" y="12" width="2" height="2" fill="#b45309"/>
  </svg>`,
  end: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M3 2h10v6l-2 4-3 2-3-2-2-4V2z" fill="#090710"/>
    <path d="M4 3h8v5l-1 3-3 2-3-2-1-3V3z" fill="#38bdf8"/>
    <path d="M4 3h4v10l-3-2-1-3V3z" fill="#7dd3fc"/>
  </svg>`,
  vit: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M3 3h4v1h2V3h4v2h1v4h-1v2h-2v2H9v1H7v-1H5v-2H3V9H2V5h1V3z" fill="#090710"/>
    <path d="M3 4h3v1h1v1h2V5h1V4h3v1h1v3h-1v2h-2v2H9v1H7v-1H5v-2H3V8H2V5h1V4z" fill="#ef4444"/>
    <rect x="4" y="5" width="2" height="2" fill="#fecaca"/>
  </svg>`,
  agi: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M1 7h9l3-3h2v3l-4 5H3V9H1V7z" fill="#090710"/>
    <path d="M2 8h8l2-2h2v1l-4 4H4V8H2z" fill="#a855f7"/>
    <rect x="6" y="6" width="4" height="2" fill="#e9d5ff"/>
    <rect x="1" y="10" width="3" height="1" fill="#38bdf8"/>
    <rect x="2" y="12" width="4" height="1" fill="#38bdf8"/>
  </svg>`,
  xp: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M7 1h2v4h4v2h-2v2h1v4H9v-2H7v2H4V9h1V7H3V5h4V1z" fill="#090710"/>
    <path d="M7 3h2v3h3v1H9v2h1v2H8v-1H6v1h1V9H4V6h3V3z" fill="#facc15"/>
    <rect x="7" y="5" width="2" height="2" fill="#fef9c3"/>
  </svg>`,
  soundOn: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M2 6h3l4-4v12l-4-4H2V6z" fill="#f2f0fa"/>
    <rect x="11" y="5" width="1" height="6" fill="#4ade80"/>
    <rect x="13" y="3" width="1" height="10" fill="#4ade80"/>
  </svg>`,
  soundOff: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M2 6h3l4-4v12l-4-4H2V6z" fill="#94a3b8"/>
    <path d="M11 5l4 6M15 5l-4 6" stroke="#f87171" stroke-width="2" shape-rendering="crispEdges"/>
  </svg>`,
  edit: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M10 2h3v3l-7 7H3V9l7-7z" fill="#facc15"/>
    <rect x="10" y="2" width="3" height="2" fill="#f87171"/>
    <rect x="3" y="10" width="2" height="2" fill="#fef08a"/>
    <rect x="2" y="12" width="12" height="1" fill="#94a3b8"/>
  </svg>`,
  potion: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M6 1h4v2H9v3l4 4v4H3v-4l4-4V3H6V1z" fill="#090710"/>
    <rect x="7" y="2" width="2" height="4" fill="#e2e8f0"/>
    <path d="M4 10h8v3H4v-3z" fill="#38bdf8"/>
    <rect x="5" y="9" width="6" height="2" fill="#7dd3fc"/>
    <rect x="5" y="10" width="2" height="2" fill="#e0f2fe"/>
  </svg>`,
  trophy: `<svg viewBox="0 0 16 16" class="px-icon" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M3 2h10v2h2v4h-2v2h-3v2h2v2H4v-2h2v-2H3V8H1V4h2V2z" fill="#090710"/>
    <path d="M4 3h8v5h-2v2H6V8H4V3z" fill="#facc15"/>
    <rect x="6" y="10" width="4" height="2" fill="#ca8a04"/>
    <rect x="5" y="12" width="6" height="1" fill="#facc15"/>
    <rect x="5" y="4" width="2" height="3" fill="#fef08a"/>
  </svg>`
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
