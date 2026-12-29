// 32-Bit Dark-Fantasy RPG Pixel Art Renderer + 12 Hero Evolutions + 9 Terrain Scenes + 7-Island Archipelago Map

export const HERO_CUSTOM_OPTIONS = {
  genders: [
    { id: 'masc', label: 'Masculino' },
    { id: 'fem', label: 'Feminino' }
  ],
  skins: [
    { id: 'clara', label: 'Clara', base: '#fbd3b6', shade: '#e0a580' },
    { id: 'media', label: 'Parda', base: '#d99b6c', shade: '#ad6e42' },
    { id: 'morena', label: 'Morena', base: '#a66a42', shade: '#784524' },
    { id: 'retinta', label: 'Negra', base: '#6e3f24', shade: '#472411' }
  ],
  hairs: [
    { id: 'castanho', label: 'Castanho', base: '#8c3b23', shade: '#592012', hi: '#d97b4a' },
    { id: 'preto', label: 'Preto', base: '#252138', shade: '#120f1c', hi: '#4c456e' },
    { id: 'loiro', label: 'Loiro', base: '#eab308', shade: '#a16207', hi: '#fef08a' },
    { id: 'ruivo', label: 'Ruivo', base: '#c2410c', shade: '#7c2d12', hi: '#fb923c' },
    { id: 'azul', label: 'Azul Anime', base: '#2563eb', shade: '#1e3a8a', hi: '#60a5fa' },
    { id: 'branco', label: 'Platinado', base: '#cbd5e1', shade: '#64748b', hi: '#ffffff' }
  ],
  outfits: [
    { id: 'azul', label: 'Azul Real', base: '#5b67a8', shade: '#353e73', trim: '#9aa8e8', shield: '#d96b27' },
    { id: 'vermelho', label: 'Carmesim', base: '#c43b3b', shade: '#7a1c1c', trim: '#f87171', shield: '#eab308' },
    { id: 'verde', label: 'Esmeralda', base: '#2b8a4e', shade: '#15522c', trim: '#6ee7b7', shield: '#d97706' },
    { id: 'roxo', label: 'Sombrio', base: '#7c3aed', shade: '#3b0764', trim: '#c4b5fd', shield: '#a855f7' },
    { id: 'dourado', label: 'Paladino', base: '#d99b1e', shade: '#854d0e', trim: '#fef08a', shield: '#dc2626' },
    { id: 'preto', label: 'Obsidiana', base: '#3f4756', shade: '#181c24', trim: '#94a3b8', shield: '#38bdf8' }
  ]
};

function px(ctx, x, y, w, h, color, scale) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x * scale), Math.floor(y * scale), Math.ceil(w * scale), Math.ceil(h * scale));
}

function shadeHex(hex, delta) {
  if (!hex || hex[0] !== '#' || hex.length !== 7) return hex || '#64748b';
  const r = Math.max(0, Math.min(255, parseInt(hex.slice(1, 3), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(hex.slice(3, 5), 16) + delta));
  const b = Math.max(0, Math.min(255, parseInt(hex.slice(5, 7), 16) + delta));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function drawHeroSprite(canvas, opts = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const scale = canvas.width / 32;
  const tier = Math.max(0, Math.min(11, opts.tierIndex || 0));
  const custom = opts.custom || {};
  const isFem = custom.gender === 'fem';
  const skin = HERO_CUSTOM_OPTIONS.skins.find((s) => s.id === custom.skin) || HERO_CUSTOM_OPTIONS.skins[0];
  const hair = HERO_CUSTOM_OPTIONS.hairs.find((h) => h.id === custom.hair) || HERO_CUSTOM_OPTIONS.hairs[0];
  const outfit = HERO_CUSTOM_OPTIONS.outfits.find((o) => o.id === custom.outfit) || HERO_CUSTOM_OPTIONS.outfits[0];

  const armBase = opts.armorColors?.base || outfit.base;
  const armShade = opts.armorColors?.shade || outfit.shade;
  const armTrim = opts.armorColors?.trim || outfit.trim;
  const blade = opts.weaponColors?.blade || (tier >= 11 ? '#e879f9' : tier >= 8 ? '#fde047' : tier >= 4 ? '#38bdf8' : tier >= 2 ? '#cbd5e1' : '#9aa5be');
  const bladeHi = opts.weaponColors?.glow || '#f8fafc';
  const o = '#110c14';
  const mood = opts.mood || 'normal';
  const isWeak = mood === 'dehydrated' || mood === 'sluggish';
  const isSuper = mood === 'supercharged';
  const isPumped = mood === 'pumped';
  const frame = Math.abs(Math.floor(opts.frame || 0)) % 4;
  const breatheY = (frame === 1 || frame === 2) ? 1 : 0;
  const slumpY = (isWeak ? 1 : 0) + (isWeak ? (frame >= 2 ? 1 : 0) : breatheY);
  const blink = !isWeak && frame === 3;
  const capeShift = frame % 2 === 1 ? -1 : 0;
  const wingLift = frame === 1 || frame === 2 ? -1 : 0;

  // Evolution Aura (desativada quando desidratado/enferrujado; no modo Imparável a aura vem do céu no palco!)
  if (!isWeak && (tier >= 2 || opts.hasAura || isPumped)) {
    const outerAura = isPumped && tier < 2 && !opts.hasAura
      ? 'rgba(56,189,248,0.16)'
      : tier >= 11 ? 'rgba(232,121,249,0.28)' : tier >= 10 ? 'rgba(253,224,71,0.34)' : tier >= 7 ? 'rgba(56,189,248,0.26)' : tier >= 5 ? 'rgba(250,204,21,0.32)' : tier >= 3 ? 'rgba(192,132,252,0.24)' : 'rgba(56,189,248,0.18)';
    px(ctx, 3, 2, 26, 28, outerAura, scale);
    px(ctx, 1, 6, 30, 20, outerAura, scale);
    if (tier >= 7) {
      px(ctx, 5, 4, 22, 24, 'rgba(250,204,21,0.22)', scale);
    }
    if (tier >= 5) {
      px(ctx, 2, 4, 2, 2, '#fef08a', scale);
      px(ctx, 28, 6, 2, 2, '#fef08a', scale);
      px(ctx, 27, 22, 2, 2, '#fde047', scale);
    }
    if (tier >= 11) {
      px(ctx, 3, 14, 2, 2, '#e879f9', scale);
      px(ctx, 28, 12, 2, 2, '#38bdf8', scale);
      px(ctx, 14, 0, 4, 1, '#ffffff', scale);
    }
  }

  // Supreme Halo above Crown (Tier 11!)
  if (tier >= 11) {
    px(ctx, 9, 0 + slumpY, 14, 1, '#fef08a', scale);
    px(ctx, 8, 1 + slumpY, 2, 1, '#facc15', scale);
    px(ctx, 22, 1 + slumpY, 2, 1, '#facc15', scale);
  }

  // Wings! Draconic (Tier 6+), Celestial White/Gold (Tier 10+), Supreme Golden Wings (Tier 11)
  if (tier >= 6) {
    const wMain = tier >= 11 ? '#facc15' : tier >= 10 ? '#f8fafc' : '#7c3aed';
    const wShade = tier >= 11 ? '#b45309' : tier >= 10 ? '#fde047' : '#3b0764';
    const wHi = tier >= 11 ? '#fef9c3' : tier >= 10 ? '#ffffff' : '#c084fc';
    // Left Wing
    px(ctx, 0, 9 + wingLift, 6, 12, o, scale);
    px(ctx, 1, 10 + wingLift, 5, 10, wMain, scale);
    px(ctx, 1, 10 + wingLift, 4, 2, wHi, scale);
    px(ctx, 2, 16 + wingLift, 4, 3, wShade, scale);
    // Right Wing
    px(ctx, 26, 9 + wingLift, 6, 12, o, scale);
    px(ctx, 26, 10 + wingLift, 5, 10, wMain, scale);
    px(ctx, 27, 10 + wingLift, 4, 2, wHi, scale);
    px(ctx, 26, 16 + wingLift, 4, 3, wShade, scale);
    if (tier >= 10) {
      px(ctx, 0, 6 + wingLift, 4, 4, wHi, scale);
      px(ctx, 28, 6 + wingLift, 4, 4, wHi, scale);
    }
  }

  // Ground shadow
  px(ctx, 7, 29, 17, 2, 'rgba(0,0,0,0.48)', scale);

  // Flowing Hero Cape (Tier 3+, extended royal cape at Tier 9+)
  if (tier >= 3) {
    const capeCol = tier >= 9 ? '#991b1b' : tier >= 5 ? '#b91c1c' : armShade;
    const capeTrim = tier >= 4 ? '#facc15' : armTrim;
    const capeX = (tier >= 9 ? 4 : 6) + capeShift;
    const capeW = tier >= 9 ? 19 : 15;
    px(ctx, capeX, 17, capeW, 12, o, scale);
    px(ctx, capeX + 1, 18, capeW - 2, 10, capeCol, scale);
    px(ctx, capeX + 1, 27, capeW - 2, 1, capeTrim, scale);
    if (tier >= 9) {
      px(ctx, capeX + 2, 19, 1, 8, '#facc15', scale);
      px(ctx, capeX + capeW - 3, 19, 1, 8, '#facc15', scale);
    }
  }

  if (isFem) {
    px(ctx, 6, 8 + slumpY, 5, 13, o, scale);
    px(ctx, 7, 9 + slumpY, 4, 11, hair.shade, scale);
    px(ctx, 8, 10 + slumpY, 2, 8, hair.base, scale);
  }

  // Boots & Greaves
  px(ctx, 8, 25, 6, 5, o, scale); px(ctx, 16, 25, 6, 5, o, scale);
  px(ctx, 9, 25, 4, 4, armShade, scale); px(ctx, 17, 25, 4, 4, armShade, scale);
  px(ctx, 9, 27, 5, 2, armBase, scale); px(ctx, 17, 27, 5, 2, armBase, scale);
  if (tier >= 2) {
    px(ctx, 10, 26, 2, 2, '#facc15', scale);
    px(ctx, 18, 26, 2, 2, '#facc15', scale);
  } else {
    px(ctx, 10, 27, 2, 1, armTrim, scale);
    px(ctx, 18, 27, 2, 1, armTrim, scale);
  }

  // Torso (broadens with athletic evolution)
  const torsoW = tier >= 2 ? 14 : 12;
  const torsoX = tier >= 2 ? 8 : 9;
  px(ctx, torsoX, 18, torsoW, 8, o, scale);
  px(ctx, torsoX + 1, 19, torsoW - 2, 6, armBase, scale);
  px(ctx, torsoX + 1, 22, torsoW - 2, 3, armShade, scale);
  px(ctx, torsoX + 2, 19, torsoW - 5, 2, armTrim, scale);

  // Shoulder Pauldrons (Tier 1+, flaming imperial at Tier 8+)
  if (tier >= 1) {
    const pCol = tier >= 8 ? '#fb923c' : tier >= 4 ? '#facc15' : armTrim;
    px(ctx, torsoX - 1, 17, 4, 4, o, scale);
    px(ctx, torsoX, 18, 3, 2, pCol, scale);
    px(ctx, torsoX + torsoW - 3, 17, 4, 4, o, scale);
    px(ctx, torsoX + torsoW - 3, 18, 3, 2, pCol, scale);
    if (tier >= 8) {
      px(ctx, torsoX - 1, 15, 2, 2, '#fef08a', scale);
      px(ctx, torsoX + torsoW - 1, 15, 2, 2, '#fef08a', scale);
    }
  }

  if (isFem) {
    px(ctx, torsoX, 23, torsoW, 2, armBase, scale);
    px(ctx, torsoX + 1, 24, torsoW - 2, 1, armTrim, scale);
  }
  px(ctx, torsoX + 1, 22, torsoW - 2, 2, '#181426', scale);
  px(ctx, 15, 22, 2, 2, '#facc15', scale);

  // Head (desce 1px quando desidratado ou enferrujado)
  const hY = slumpY;
  px(ctx, 10, 7 + hY, 13, 12, o, scale);
  px(ctx, 11, 8 + hY, 11, 10, skin.base, scale);
  px(ctx, 11, 15 + hY, 11, 3, skin.shade, scale);

  if (mood === 'dehydrated') {
    // Olhos caídos / semi-fechados + olheiras + boca ofegante + gota grande de suor!
    px(ctx, 14, 13 + hY, 3, 2, '#ffffff', scale); px(ctx, 19, 13 + hY, 3, 2, '#ffffff', scale);
    px(ctx, 15, 13 + hY, 2, 2, '#2d1b24', scale); px(ctx, 20, 13 + hY, 2, 2, '#2d1b24', scale);
    if (isFem) { px(ctx, 13, 13 + hY, 1, 1, o, scale); px(ctx, 22, 13 + hY, 1, 1, o, scale); }
    // Pálpebras pesadas caídas
    px(ctx, 14, 12 + hY, 3, 1, skin.shade, scale); px(ctx, 19, 12 + hY, 3, 1, skin.shade, scale);
    // Olheiras sutis
    px(ctx, 14, 15 + hY, 3, 1, 'rgba(99,76,122,0.45)', scale); px(ctx, 19, 15 + hY, 3, 1, 'rgba(99,76,122,0.45)', scale);
    // Sobrancelhas preocupadas/caídas
    px(ctx, 14, 11 + hY, 2, 1, hair.shade, scale); px(ctx, 20, 11 + hY, 2, 1, hair.shade, scale);
    // Boca ofegante aberta (ressecado)
    px(ctx, 16, 16 + hY, 3, 2, '#5c1a24', scale);
    px(ctx, 17, 17 + hY, 1, 1, '#f87171', scale);
  } else if (mood === 'sluggish') {
    // Olhos sonolentos / quase fechados
    px(ctx, 14, 13 + hY, 3, 1, '#ffffff', scale); px(ctx, 19, 13 + hY, 3, 1, '#ffffff', scale);
    px(ctx, 15, 13 + hY, 2, 1, '#1e1018', scale); px(ctx, 20, 13 + hY, 2, 1, '#1e1018', scale);
    if (isFem) { px(ctx, 13, 13 + hY, 1, 1, o, scale); px(ctx, 22, 13 + hY, 1, 1, o, scale); }
    px(ctx, 14, 12 + hY, 3, 1, hair.shade, scale); px(ctx, 19, 12 + hY, 3, 1, hair.shade, scale);
    // Boca neutra / cansada
    px(ctx, 16, 16 + hY, 3, 1, '#7c4d3a', scale);
  } else if (blink) {
    // Frame 3: piscar natural dos olhos!
    px(ctx, 14, 14 + hY, 3, 1, '#1e1018', scale); px(ctx, 19, 14 + hY, 3, 1, '#1e1018', scale);
    if (isFem) { px(ctx, 13, 14 + hY, 1, 1, o, scale); px(ctx, 22, 14 + hY, 1, 1, o, scale); }
    px(ctx, 14, 11 + hY, 3, 1, hair.shade, scale); px(ctx, 19, 11 + hY, 3, 1, hair.shade, scale);
    if (isSuper || isPumped) { px(ctx, 15, 16 + hY, 5, 1, '#8c4a32', scale); px(ctx, 16, 16 + hY, 3, 1, '#ffffff', scale); }
    else { px(ctx, 16, 16 + hY, 3, 1, '#9e6248', scale); }
  } else {
    // Olhos vivos (com brilho extra se supercharged ou pumped)
    px(ctx, 14, 12 + hY, 3, 3, '#ffffff', scale); px(ctx, 19, 12 + hY, 3, 3, '#ffffff', scale);
    const eyeCol = isSuper ? '#0284c7' : tier >= 11 ? '#7c3aed' : '#1e1018';
    px(ctx, 15, 12 + hY, 2, 3, eyeCol, scale);
    px(ctx, 20, 12 + hY, 2, 3, eyeCol, scale);
    px(ctx, 15, 12 + hY, 1, 1, '#ffffff', scale); px(ctx, 20, 12 + hY, 1, 1, '#ffffff', scale);
    if (isSuper) {
      px(ctx, 16, 14 + hY, 1, 1, '#fef08a', scale);
      px(ctx, 21, 14 + hY, 1, 1, '#fef08a', scale);
    }
    if (isFem) {
      px(ctx, 13, 12 + hY, 1, 1, o, scale);
      px(ctx, 22, 12 + hY, 1, 1, o, scale);
      px(ctx, 13, 15 + hY, 2, 1, 'rgba(248,113,113,0.45)', scale);
      px(ctx, 20, 15 + hY, 2, 1, 'rgba(248,113,113,0.45)', scale);
    }
    // Sobrancelhas focadas se supercharged/pumped
    px(ctx, 14, 11 + hY, 3, 1, hair.shade, scale); px(ctx, 19, 11 + hY, 3, 1, hair.shade, scale);
    if (isSuper || isPumped) {
      // Sorriso confiante!
      px(ctx, 15, 16 + hY, 5, 1, '#8c4a32', scale);
      px(ctx, 16, 16 + hY, 3, 1, '#ffffff', scale);
    } else {
      px(ctx, 16, 16 + hY, 3, 1, '#9e6248', scale);
    }
  }

  // Hair (acompanha hY)
  px(ctx, 9, 4 + hY, 14, 6, o, scale); px(ctx, 10, 3 + hY, 11, 4, o, scale); px(ctx, 21, 6 + hY, 3, 6, o, scale);
  px(ctx, 10, 5 + hY, 12, 5, hair.base, scale); px(ctx, 11, 4 + hY, 9, 3, hair.base, scale);
  px(ctx, 20, 7 + hY, 3, 4, hair.base, scale); px(ctx, 10, 9 + hY, 3, 4, hair.shade, scale);
  px(ctx, 12, 5 + hY, 3, 2, hair.hi, scale); px(ctx, 17, 5 + hY, 3, 1, hair.hi, scale);
  px(ctx, 14, 8 + hY, 4, 2, hair.shade, scale); px(ctx, 18, 9 + hY, 3, 2, hair.base, scale);
  if (isFem) {
    px(ctx, 21, 10 + hY, 2, 6, hair.base, scale);
    px(ctx, 13, 4 + hY, 4, 1, '#f43f5e', scale);
  }

  // Crown (Tier 3+, upgraded Triple Royal Crown at Tier 9+)
  if (tier >= 3) {
    px(ctx, 11, 2 + hY, 9, 3, o, scale);
    px(ctx, 12, 2 + hY, 7, 2, '#facc15', scale);
    px(ctx, 12, 1 + hY, 1, 1, '#fef08a', scale);
    px(ctx, 15, 1 + hY, 1, 1, tier >= 6 ? '#f43f5e' : '#38bdf8', scale);
    px(ctx, 18, 1 + hY, 1, 1, '#fef08a', scale);
    if (tier >= 9) {
      px(ctx, 10, 1 + hY, 2, 3, '#facc15', scale);
      px(ctx, 19, 1 + hY, 2, 3, '#facc15', scale);
      px(ctx, 15, 0 + hY, 2, 2, '#38bdf8', scale);
    }
  }

  // Sword (abaixada quando desidratado/enferrujado; erguida e brilhando nos estados ativos!)
  const swordDrop = isWeak ? 4 : 0;
  const swordTop = (tier >= 8 ? 0 : tier >= 4 ? 1 : tier >= 2 ? 2 : 5) + swordDrop;
  const bladeH = Math.max(8, 19 + Math.min(2, swordDrop) - swordTop);
  px(ctx, 6, swordTop, 5, bladeH, o, scale);
  px(ctx, 7, swordTop - 1, 3, 2, o, scale);
  px(ctx, 7, swordTop, 3, bladeH - 1, isWeak ? shadeHex(blade, -48) : blade, scale);
  px(ctx, 8, swordTop + 1, 1, bladeH - 2, isWeak ? shadeHex(bladeHi, -48) : bladeHi, scale);
  px(ctx, 7, swordTop + 1, 1, bladeH - 2, '#475569', scale);
  if (!isWeak && (tier >= 8 || isSuper)) {
    // Runic glowing edge
    px(ctx, 8, swordTop + 3, 1, 2, '#fef08a', scale);
    px(ctx, 8, swordTop + 7, 1, 2, '#fef08a', scale);
  }
  const guardY = 18 + Math.min(2, swordDrop);
  px(ctx, 3, guardY, 11, 3, o, scale);
  px(ctx, 4, guardY + 1, 9, 1, '#facc15', scale);
  px(ctx, 5, guardY + 1, 7, 1, '#fef08a', scale);
  px(ctx, 4, guardY + 2, 9, 1, '#b45309', scale);
  px(ctx, 6, guardY + 3, 5, 4, o, scale);
  px(ctx, 7, guardY + 3, 3, 3, skin.base, scale);
  px(ctx, 7, guardY + 6, 3, 2, '#eab308', scale);

  // Shield (desce 1px quando fraco)
  const shY = slumpY;
  px(ctx, 19, 18 + shY, 10, 11, o, scale); px(ctx, 20, 28 + shY, 8, 2, o, scale);
  px(ctx, 20, 19 + shY, 8, 9, outfit.shield, scale); px(ctx, 21, 27 + shY, 6, 2, outfit.shield, scale);
  px(ctx, 21, 19 + shY, 6, 1, '#fde047', scale); px(ctx, 20, 20 + shY, 1, 7, '#f59e0b', scale);
  if (tier >= 7 && !isWeak) {
    px(ctx, 27, 20 + shY, 1, 7, '#38bdf8', scale);
  }
  px(ctx, 22, 21 + shY, 4, 5, '#cbd5e1', scale); px(ctx, 23, 21 + shY, 2, 4, '#f8fafc', scale);
  if (tier >= 2) px(ctx, 23, 22 + shY, 2, 2, '#facc15', scale);
  if (tier >= 4) px(ctx, 23, 23 + shY, 2, 1, '#38bdf8', scale);

  // Efeitos 32-bit de estado sobre o sprite (animados por frame!)
  if (mood === 'dehydrated') {
    const dropOff = frame % 2;
    px(ctx, 23, 9 + dropOff, 3, 4, o, scale);
    px(ctx, 24, 10 + dropOff, 2, 2, '#38bdf8', scale);
    px(ctx, 24, 10 + dropOff, 1, 1, '#e0f2fe', scale);
    px(ctx, 25, 14 + (frame >= 2 ? 2 : 0), 1, 2, '#38bdf8', scale);
  } else if (mood === 'sluggish') {
    const zLift = frame % 2;
    px(ctx, 24, 3 - zLift, 4, 1, '#cbd5e1', scale);
    px(ctx, 26, 4 - zLift, 1, 1, '#cbd5e1', scale);
    px(ctx, 25, 5 - zLift, 1, 1, '#cbd5e1', scale);
    px(ctx, 24, 6 - zLift, 4, 1, '#cbd5e1', scale);
    if (frame >= 1) {
      const z2 = Math.min(1, frame - 1);
      px(ctx, 28, 1 - z2, 3, 1, '#94a3b8', scale);
      px(ctx, 29, 2 - z2, 1, 1, '#94a3b8', scale);
      px(ctx, 28, 3 - z2, 3, 1, '#94a3b8', scale);
    }
  } else if (isPumped) {
    const sy = 5 - (frame % 2);
    px(ctx, 25, sy, 1, 3, '#fef08a', scale);
    px(ctx, 24, sy + 1, 3, 1, '#fef08a', scale);
  } else if (isSuper) {
    const sy = 3 + (frame % 2);
    px(ctx, 25, sy, 1, 5, '#fef08a', scale);
    px(ctx, 23, sy + 2, 5, 1, '#fef08a', scale);
    px(ctx, 25, sy + 2, 1, 1, '#ffffff', scale);
    // Brilho subindo pela lâmina da espada
    px(ctx, 8, Math.max(swordTop + 1, 15 - frame * 3), 1, 2, '#ffffff', scale);
  }
}

/**
 * 9 Full Pixel-Art Terrain Scenes (160x100 logical grid) drawn behind the Hero!
 */
export function drawTerrainScene(canvas, terrainId = 'academia') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const s = canvas.width / 160;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (terrainId === 'floresta') {
    px(ctx, 0, 0, 160, 68, '#0b241c', s);
    px(ctx, 0, 32, 160, 36, '#143b2c', s);
    // Moon
    px(ctx, 128, 10, 14, 14, '#fef9c3', s);
    px(ctx, 132, 12, 10, 10, '#0b241c', s);
    // Layered trees
    for (const tx of [10, 36, 108, 136]) {
      px(ctx, tx + 6, 36, 6, 34, '#3b2418', s);
      px(ctx, tx, 18, 18, 22, '#15522c', s);
      px(ctx, tx + 2, 12, 14, 10, '#228a46', s);
      px(ctx, tx + 4, 14, 5, 4, '#4ade80', s);
    }
    // Moss ground
    px(ctx, 0, 68, 160, 32, '#2d1f16', s);
    px(ctx, 0, 66, 160, 8, '#2b6b38', s);
    // Glowing mushrooms & fireflies
    px(ctx, 24, 72, 6, 4, '#ef4444', s); px(ctx, 26, 76, 2, 4, '#fef08a', s);
    px(ctx, 126, 74, 5, 3, '#38bdf8', s); px(ctx, 127, 77, 2, 3, '#e0f2fe', s);
    for (const [fx, fy] of [[22, 40], [54, 28], [104, 48], [142, 38], [68, 20]]) px(ctx, fx, fy, 2, 2, '#fef08a', s);
    return;
  }

  if (terrainId === 'lago') {
    px(ctx, 0, 0, 160, 60, '#082f49', s);
    px(ctx, 0, 26, 160, 34, '#0c4a6e', s);
    // Cliffs
    px(ctx, 0, 20, 42, 44, '#334155', s); px(ctx, 118, 22, 42, 42, '#334155', s);
    px(ctx, 0, 18, 42, 6, '#15803d', s); px(ctx, 118, 20, 42, 6, '#15803d', s);
    // Waterfall center
    px(ctx, 64, 16, 32, 52, '#0ea5e9', s);
    px(ctx, 68, 16, 6, 52, '#bae6fd', s);
    px(ctx, 84, 16, 4, 52, '#e0f2fe', s);
    // Water pool
    px(ctx, 0, 64, 160, 36, '#0369a1', s);
    px(ctx, 0, 64, 160, 4, '#7dd3fc', s);
    for (let i = 0; i < 8; i++) px(ctx, 14 + i * 20, 74 + (i % 2) * 8, 10, 2, '#bae6fd', s);
    return;
  }

  if (terrainId === 'cozinha_br') {
    px(ctx, 0, 0, 160, 64, '#3b241c', s);
    px(ctx, 0, 10, 160, 2, '#78350f', s);
    // Warm window
    px(ctx, 62, 14, 36, 26, '#facc15', s);
    px(ctx, 64, 16, 32, 22, '#38bdf8', s);
    px(ctx, 79, 16, 2, 22, '#78350f', s);
    // Shelves with Brazilian fruits & pans
    px(ctx, 10, 26, 40, 3, '#92400e', s);
    px(ctx, 14, 18, 8, 8, '#facc15', s); // banana/pineapple vibes
    px(ctx, 26, 20, 10, 6, '#fb923c', s); // papaya
    px(ctx, 110, 26, 40, 3, '#92400e', s);
    px(ctx, 114, 18, 10, 8, '#94a3b8', s); // pan
    px(ctx, 128, 19, 8, 7, '#4ade80', s); // lime/herbs
    // Countertop
    px(ctx, 0, 64, 160, 36, '#78350f', s);
    px(ctx, 0, 62, 160, 5, '#d97706', s);
    px(ctx, 20, 58, 14, 4, '#cbd5e1', s);
    px(ctx, 24, 52, 2, 4, '#f8fafc', s); px(ctx, 28, 50, 2, 4, '#f8fafc', s); // steam
    return;
  }

  if (terrainId === 'vulcao') {
    px(ctx, 0, 0, 160, 64, '#2b0d12', s);
    px(ctx, 0, 32, 160, 32, '#5c1414', s);
    // Obsidian peaks
    px(ctx, 10, 36, 34, 30, '#1e1b24', s);
    px(ctx, 20, 22, 16, 16, '#271e2e', s);
    px(ctx, 112, 34, 40, 32, '#1e1b24', s);
    px(ctx, 124, 20, 18, 16, '#271e2e', s);
    // Lava floor & rivers
    px(ctx, 0, 64, 160, 36, '#3b1512', s);
    px(ctx, 0, 74, 160, 6, '#ea580c', s);
    px(ctx, 16, 76, 40, 3, '#fde047', s);
    px(ctx, 96, 75, 48, 3, '#fde047', s);
    for (const [ex, ey] of [[24, 16], [48, 30], [92, 20], [134, 28], [72, 12]]) px(ctx, ex, ey, 2, 2, '#fb923c', s);
    return;
  }

  if (terrainId === 'arena_ferro') {
    px(ctx, 0, 0, 160, 66, '#141724', s);
    // Colosseum pillars & banners
    for (const cx of [14, 44, 108, 138]) {
      px(ctx, cx, 10, 10, 56, '#475569', s);
      px(ctx, cx + 2, 10, 3, 56, '#94a3b8', s);
      px(ctx, cx - 2, 8, 14, 4, '#cbd5e1', s);
    }
    px(ctx, 26, 14, 12, 22, '#b91c1c', s);
    px(ctx, 122, 14, 12, 22, '#b91c1c', s);
    // Torches
    px(ctx, 30, 42, 4, 12, '#78350f', s); px(ctx, 29, 36, 6, 6, '#fb923c', s); px(ctx, 31, 35, 2, 4, '#fef08a', s);
    px(ctx, 126, 42, 4, 12, '#78350f', s); px(ctx, 125, 36, 6, 6, '#fb923c', s); px(ctx, 127, 35, 2, 4, '#fef08a', s);
    // Iron arena floor
    px(ctx, 0, 66, 160, 34, '#272c3d', s);
    px(ctx, 0, 64, 160, 4, '#64748b', s);
    return;
  }

  if (terrainId === 'palacio') {
    px(ctx, 0, 0, 160, 66, '#2a0f26', s);
    // Royal stained glass crown window
    px(ctx, 56, 8, 48, 42, '#facc15', s);
    px(ctx, 60, 12, 40, 34, '#7e22ce', s);
    px(ctx, 72, 20, 16, 16, '#facc15', s);
    // Marble & gold columns
    for (const cx of [12, 34, 118, 140]) {
      px(ctx, cx, 8, 8, 58, '#e2e8f0', s);
      px(ctx, cx - 1, 8, 10, 4, '#facc15', s);
      px(ctx, cx - 1, 62, 10, 4, '#facc15', s);
    }
    // Red carpet floor
    px(ctx, 0, 66, 160, 34, '#3b1526', s);
    px(ctx, 44, 66, 72, 34, '#b91c1c', s);
    px(ctx, 48, 66, 3, 34, '#facc15', s);
    px(ctx, 109, 66, 3, 34, '#facc15', s);
    return;
  }

  if (terrainId === 'galaxia') {
    px(ctx, 0, 0, 160, 100, '#07061a', s);
    // Nebula cloud
    px(ctx, 18, 16, 62, 32, 'rgba(147,51,234,0.3)', s);
    px(ctx, 70, 30, 74, 34, 'rgba(14,165,233,0.28)', s);
    // Ringed planet
    px(ctx, 118, 18, 18, 18, '#a855f7', s);
    px(ctx, 120, 20, 10, 8, '#d8b4fe', s);
    px(ctx, 108, 26, 38, 3, '#fde047', s);
    // Stars & comet
    for (let i = 0; i < 36; i++) px(ctx, (i * 29 + 7) % 156, (i * 17 + 5) % 94, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1, '#f8fafc', s);
    px(ctx, 20, 18, 16, 2, '#38bdf8', s);
    // Cosmic floating floor
    px(ctx, 0, 70, 160, 30, '#170f36', s);
    px(ctx, 0, 68, 160, 3, '#c084fc', s);
    return;
  }

  if (terrainId === 'templo_66') {
    px(ctx, 0, 0, 160, 68, '#1e1b4b', s);
    // Golden sun rays
    px(ctx, 64, 0, 32, 68, 'rgba(253,224,71,0.18)', s);
    px(ctx, 48, 0, 64, 52, 'rgba(250,204,21,0.12)', s);
    px(ctx, 68, 14, 24, 24, '#facc15', s);
    px(ctx, 72, 18, 16, 16, '#fef9c3', s);
    // Floating marble temple pillars
    for (const cx of [10, 32, 120, 142]) {
      px(ctx, cx, 18, 9, 48, '#f1f5f9', s);
      px(ctx, cx + 1, 18, 3, 48, '#cbd5e1', s);
      px(ctx, cx - 2, 14, 13, 4, '#facc15', s);
      px(ctx, cx - 2, 64, 13, 4, '#facc15', s);
    }
    // Golden sanctuary floor
    px(ctx, 0, 68, 160, 32, '#451a03', s);
    px(ctx, 0, 66, 160, 6, '#facc15', s);
    px(ctx, 0, 72, 160, 2, '#fef08a', s);
    return;
  }

  // Default: Academia 32-bit
  px(ctx, 0, 0, 160, 66, '#191b33', s);
  // City night windows
  for (const wx of [14, 58, 108]) {
    px(ctx, wx, 14, 34, 26, '#0f172a', s);
    px(ctx, wx + 2, 16, 30, 22, '#1e293b', s);
    px(ctx, wx + 6, 26, 4, 12, '#334155', s);
    px(ctx, wx + 18, 22, 6, 16, '#334155', s);
    px(ctx, wx + 22, 24, 2, 2, '#facc15', s);
  }
  // Weight rack silhouette
  px(ctx, 18, 52, 28, 3, '#94a3b8', s);
  px(ctx, 16, 48, 5, 11, '#475569', s);
  px(ctx, 43, 48, 5, 11, '#475569', s);
  px(ctx, 118, 50, 26, 4, '#64748b', s);
  px(ctx, 116, 45, 5, 14, '#334155', s);
  px(ctx, 141, 45, 5, 14, '#334155', s);
  // Rubber gym floor
  px(ctx, 0, 66, 160, 34, '#271e24', s);
  px(ctx, 0, 64, 160, 4, '#475569', s);
}

export function drawMobSprite(canvas, spriteType = 'slime', variantColor = '#4ade80', isBoss = false, animFrame = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const scale = canvas.width / 32;
  const o = '#0b0710';
  const mid = variantColor || '#4ade80';
  const dark = shadeHex(mid, -58);
  const deep = shadeHex(mid, -92);
  const hi = shadeHex(mid, 48);
  const spec = shadeHex(mid, 92);
  const f = Math.abs(Math.floor(animFrame || 0)) % 4;
  // Respiração multi-frame sutil no mob sem acumular transform
  if (f === 1 || f === 2) {
    ctx.translate(0, Math.round(canvas.height * 0.03));
    ctx.scale(1, 0.97);
  }

  if (isBoss) {
    px(ctx, 1, 1, 30, 30, 'rgba(220,38,38,0.2)', scale);
    px(ctx, 3, 3, 26, 26, 'rgba(250,204,21,0.14)', scale);
  }
  px(ctx, 5, 28, 22, 3, 'rgba(0,0,0,0.55)', scale);
  px(ctx, 7, 29, 18, 2, 'rgba(0,0,0,0.4)', scale);

  if (spriteType === 'hydra3') {
    // Modelo refeito em 64x64 com 12 quadros reais de animação (f12: 0..11)
    // e alto contraste visual entre asas (roxo-obsidiana + ossos dourados),
    // 3 cabeças independentes (escarlate vivo + chifres + fogo) e tronco blindado!
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const s = canvas.width / 64;
    const f12 = Math.abs(Math.floor(animFrame || 0)) % 12;

    // Paleta de alta separação visual
    const isVuln = mid === '#c084fc';
    const bodyBase = isVuln ? '#9333ea' : '#dc2626';
    const bodyDark = isVuln ? '#581c87' : '#991b1b';
    const bodyDeep = isVuln ? '#3b0764' : '#5c0f14';
    const bodyHi = isVuln ? '#d8b4fe' : '#f87171';
    const bodySpec = isVuln ? '#f3e8ff' : '#fca5a5';

    // Asas com cor própria (obsidiana/vinho-roxo + ossos claro-dourados) para destacar 100% das cabeças!
    const wingMem = isVuln ? '#1e1b4b' : '#3b1238';
    const wingMemHi = isVuln ? '#312e81' : '#631d59';
    const wingMemDark = '#1a091f';
    const wingBone = '#cbd5e1';
    const wingBoneShade = '#64748b';
    const horn = '#facc15';
    const hornHi = '#fef9c3';
    const hornShade = '#b45309';

    // Curvas suaves de 12 quadros (ciclo completo de batida de asa + 3 cabeças + cauda + respiração)
    const wingLift = [0, -3, -6, -8, -7, -4, 0, 4, 6, 5, 3, 1][f12];
    const wingSpread = [0, 1, 2, 3, 2, 1, 0, -1, -2, -1, 0, 0][f12];
    const bodyBob = [0, 0, -1, -1, -1, 0, 1, 1, 1, 1, 0, 0][f12];
    const hLY = [0, -1, -2, -2, -1, 0, 1, 2, 2, 1, 0, 0][f12];
    const hLX = [0, -1, -1, 0, 1, 1, 0, 0, -1, -1, 0, 0][f12];
    const hCY = [1, 0, -1, -2, -2, -1, 0, 1, 2, 2, 1, 1][f12];
    const hRY = [1, 2, 1, 0, -1, -2, -2, -1, 0, 1, 2, 1][f12];
    const hRX = [0, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, 0][f12];
    const tailWave = [-2, -1, 0, 1, 2, 3, 3, 2, 1, 0, -1, -2][f12];

    const fireLeft = f12 >= 2 && f12 <= 4;
    const fireCenter = f12 >= 5 && f12 <= 8;
    const fireRight = f12 >= 9 && f12 <= 11;

    // Aura de chefe e sombra no chão
    px(ctx, 8, 57, 48, 5, 'rgba(0,0,0,0.55)', s);
    px(ctx, 14, 59, 36, 3, 'rgba(0,0,0,0.4)', s);
    px(ctx, 4, 4, 56, 52, isVuln ? 'rgba(192,132,252,0.12)' : 'rgba(220,38,38,0.12)', s);

    // Partículas de brasas subindo (ciclo de 12 quadros)
    const emY1 = 50 - ((f12 * 4) % 44);
    const emY2 = 52 - (((f12 + 5) * 4) % 44);
    const emY3 = 48 - (((f12 + 9) * 4) % 44);
    px(ctx, 5 + (f12 % 3), emY1, 2, 2, '#f97316', s);
    px(ctx, 56 - (f12 % 3), emY2, 2, 2, '#facc15', s);
    px(ctx, 31 + ((f12 % 2) * 2), emY3, 1, 2, '#fef08a', s);

    // === 1. CAUDA LONGA COM ESPINHOS E PONTA DE LANÇA ===
    px(ctx, 40, 46 + bodyBob, 12 + tailWave, 6, o, s);
    px(ctx, 41, 47 + bodyBob, 10 + tailWave, 4, bodyDark, s);
    px(ctx, 42, 47 + bodyBob, 8 + tailWave, 2, bodyBase, s);
    px(ctx, 50 + tailWave, 42 + bodyBob, 7, 8, o, s);
    px(ctx, 51 + tailWave, 43 + bodyBob, 5, 6, hornShade, s);
    px(ctx, 52 + tailWave, 43 + bodyBob, 4, 4, horn, s);
    px(ctx, 54 + tailWave, 42 + bodyBob, 2, 2, hornHi, s);

    // === 2. ASAS PONTUDAS DE DRAGÃO (SILHUETA EM LEQUE + PONTAS DE MORCEGO + OSSOS EM DIAGONAL) ===
    const drawPointedWing = (isLeft) => {
      const dir = isLeft ? -1 : 1;
      const baseX = isLeft ? 22 : 41;
      const baseY = 33 + bodyBob;
      const span = 20 + wingSpread; // 18..23px de envergadura por asa
      const tipLift = -19 + wingLift; // Ponta superior sobe alto acima das cabeças laterais!

      // Desenha coluna por coluna para criar curva diagonal pontuda (zero formato quadrado!)
      for (let i = 0; i <= span; i++) {
        const t = i / span; // 0 = ombro, 1 = ponta extrema da asa
        const colX = baseX + dir * i;
        if (colX < 0 || colX > 63) continue;

        // Borda superior: sobe em arco afiado até o cotovelo (t=0.55) e estica em ponta fina até t=1
        let topOff;
        if (t <= 0.55) {
          topOff = Math.round(tipLift * (t / 0.55) * 0.85);
        } else {
          const u = (t - 0.55) / 0.45;
          topOff = Math.round(tipLift * (0.85 + 0.15 * u) + u * u * 3);
        }
        const topY = Math.max(1, baseY + topOff);

        // Borda inferior: 3 pontas agudas de asa de morcego/dragão com recortes côncavos entre elas
        let botOff;
        if (t < 0.34) {
          // 1º arco côncavo (ombro -> 1ª ponta interna)
          const u = t / 0.34;
          botOff = Math.round(7 - Math.sin(u * Math.PI) * 5 + u * 5);
        } else if (t < 0.68) {
          // 2º arco côncavo (1ª ponta -> 2ª ponta média)
          const u = (t - 0.34) / 0.34;
          botOff = Math.round(12 - Math.sin(u * Math.PI) * 7 - u * 3);
        } else {
          // 3º arco côncavo afunilando até a ponta agulha externa (t = 1)
          const u = (t - 0.68) / 0.32;
          const targetEnd = topOff + 2;
          botOff = Math.round(9 * (1 - u) + targetEnd * u - Math.sin(u * Math.PI) * 5);
        }
        const botY = Math.max(topY + 1, Math.min(54, baseY + botOff));
        const h = botY - topY + 1;

        // Contorno externo + membrana roxo-obsidiana com degradê
        px(ctx, colX, topY - 1, 1, h + 2, o, s);
        if (h >= 2) {
          px(ctx, colX, topY, 1, h, wingMemDark, s);
          if (h >= 4) px(ctx, colX, topY + 2, 1, Math.max(1, h - 3), wingMem, s);
          if (h >= 7 && t > 0.15 && t < 0.88) {
            px(ctx, colX, topY + 3, 1, Math.max(1, Math.floor((h - 4) * 0.45)), wingMemHi, s);
          }
        }

        // Osso estrutural superior (claro, destaca bem a silhueta da asa!)
        px(ctx, colX, topY, 1, 2, wingBone, s);
        if (h >= 3) px(ctx, colX, topY + 2, 1, 1, wingBoneShade, s);

        // Falanges/nervuras diagonais saindo do cotovelo até as 2 pontas inferiores
        if (Math.abs(t - 0.34) < 0.05 || Math.abs(t - 0.68) < 0.05) {
          px(ctx, colX, topY + 2, 1, Math.max(1, h - 2), wingBoneShade, s);
          px(ctx, colX, botY, 1, 1, wingBone, s); // Pontinha afiada na garra inferior
        }
      }

      // Garra dourada no cotovelo da asa (esporão pontudo para cima!)
      const elbowI = Math.round(span * 0.55);
      const elbowX = baseX + dir * elbowI;
      const elbowY = Math.max(2, baseY + Math.round(tipLift * 0.85));
      px(ctx, elbowX - (isLeft ? 1 : 0), elbowY - 4, 2, 4, o, s);
      px(ctx, elbowX, elbowY - 3, 1, 3, horn, s);
      px(ctx, elbowX, elbowY - 4, 1, 1, hornHi, s);

      // Ponta externa agulha (espigão afiado na extremidade da asa)
      const tipX = Math.max(0, Math.min(63, baseX + dir * span));
      const tipY = Math.max(1, baseY + tipLift + 3);
      px(ctx, tipX, tipY - 1, 1, 3, horn, s);
      px(ctx, tipX, tipY - 1, 1, 1, hornHi, s);
    };

    drawPointedWing(true);
    drawPointedWing(false);

    // === 3. TRONCO BLINDADO + PLACAS PEITORAIS DOURADAS + PATAS ===
    const ty = 30 + bodyBob;
    px(ctx, 20, ty, 24, 23, o, s);
    px(ctx, 21, ty + 1, 22, 21, bodyDeep, s);
    px(ctx, 22, ty + 1, 20, 19, bodyDark, s);
    px(ctx, 24, ty + 2, 16, 17, bodyBase, s);
    // Peitoral de escamas douradas/âmbar
    px(ctx, 25, ty + 4, 14, 15, '#c2410c', s);
    px(ctx, 26, ty + 5, 12, 3, horn, s); px(ctx, 28, ty + 5, 8, 1, hornHi, s);
    px(ctx, 26, ty + 10, 12, 3, horn, s); px(ctx, 28, ty + 10, 8, 1, hornHi, s);
    px(ctx, 27, ty + 15, 10, 3, '#f59e0b', s);
    // Espinhos nos ombros
    px(ctx, 18, ty + 1, 4, 4, horn, s); px(ctx, 42, ty + 1, 4, 4, horn, s);

    // Patas musculosas com 3 garras douradas cada
    px(ctx, 18, 50 + bodyBob, 11, 9, o, s);
    px(ctx, 19, 51 + bodyBob, 9, 7, bodyDark, s);
    px(ctx, 20, 51 + bodyBob, 6, 4, bodyBase, s);
    px(ctx, 18, 57 + bodyBob, 2, 2, horn, s); px(ctx, 22, 57 + bodyBob, 2, 2, horn, s); px(ctx, 26, 57 + bodyBob, 2, 2, horn, s);

    px(ctx, 35, 50 + bodyBob, 11, 9, o, s);
    px(ctx, 36, 51 + bodyBob, 9, 7, bodyDark, s);
    px(ctx, 38, 51 + bodyBob, 6, 4, bodyBase, s);
    px(ctx, 36, 57 + bodyBob, 2, 2, horn, s); px(ctx, 40, 57 + bodyBob, 2, 2, horn, s); px(ctx, 44, 57 + bodyBob, 2, 2, horn, s);

    // === 4. PESCOÇOS LONGOS & SERPENTINOS (SEPARANDO BEM AS 3 CABEÇAS) ===
    // Pescoço Esquerdo
    px(ctx, 16 + hLX, 21 + hLY, 7, 13, o, s);
    px(ctx, 17 + hLX, 22 + hLY, 5, 11, bodyDark, s);
    px(ctx, 18 + hLX, 22 + hLY, 3, 10, bodyBase, s);
    px(ctx, 18 + hLX, 23 + hLY, 1, 8, bodyHi, s);
    px(ctx, 21 + hLX, 24 + hLY, 2, 2, horn, s);
    // Pescoço Central
    px(ctx, 28, 14 + hCY, 8, 18, o, s);
    px(ctx, 29, 15 + hCY, 6, 16, bodyDark, s);
    px(ctx, 30, 15 + hCY, 4, 15, bodyBase, s);
    px(ctx, 30, 16 + hCY, 2, 12, bodyHi, s);
    px(ctx, 31, 19 + hCY, 2, 2, horn, s); px(ctx, 31, 24 + hCY, 2, 2, horn, s);
    // Pescoço Direito
    px(ctx, 41 + hRX, 21 + hRY, 7, 13, o, s);
    px(ctx, 42 + hRX, 22 + hRY, 5, 11, bodyDark, s);
    px(ctx, 43 + hRX, 22 + hRY, 3, 10, bodyBase, s);
    px(ctx, 45 + hRX, 23 + hRY, 1, 8, bodyHi, s);
    px(ctx, 41 + hRX, 24 + hRY, 2, 2, horn, s);

    // === 5. CABEÇA ESQUERDA (PERFIL FEROZ + CHIFRES + SOPRO DE FOGO F2-F4) ===
    const lxH = 8 + hLX, lyH = 10 + hLY;
    px(ctx, lxH, lyH, 14, 13, o, s);
    px(ctx, lxH - 2, lyH + 4, 5, 7, o, s); // Focinho alongado pra esquerda
    px(ctx, lxH + 1, lyH + 1, 12, 11, bodyDark, s);
    px(ctx, lxH + 1, lyH + 1, 11, 8, bodyBase, s);
    px(ctx, lxH - 1, lyH + 5, 5, 5, bodyBase, s);
    px(ctx, lxH + 2, lyH + 2, 8, 3, bodyHi, s);
    px(ctx, lxH + 3, lyH + 2, 4, 1, bodySpec, s);
    // Chifres curvados
    px(ctx, lxH + 9, lyH - 4, 3, 5, o, s); px(ctx, lxH + 10, lyH - 3, 2, 4, horn, s); px(ctx, lxH + 10, lyH - 3, 1, 2, hornHi, s);
    px(ctx, lxH + 5, lyH - 2, 3, 3, horn, s);
    // Olho brilhante + presas
    px(ctx, lxH + 3, lyH + 5, 4, 3, o, s);
    px(ctx, lxH + 4, lyH + 6, 3, 2, '#fef08a', s);
    px(ctx, lxH + 4, lyH + 6, 1, 1, '#ffffff', s);
    px(ctx, lxH, lyH + 10, 2, 2, '#ffffff', s); px(ctx, lxH + 4, lyH + 10, 2, 2, '#ffffff', s);
    if (fireLeft) {
      const fLen = f12 === 3 ? 7 : 4;
      px(ctx, lxH - 2 - fLen, lyH + 8, fLen, 4, '#dc2626', s);
      px(ctx, lxH - 1 - fLen, lyH + 9, fLen - 1, 2, '#f97316', s);
      px(ctx, lxH - 3, lyH + 9, 2, 2, '#fef9c3', s);
    }

    // === 6. CABEÇA DIREITA (PERFIL OPOSTO + CHIFRES + FAÍSCAS F9-F11) ===
    const rxH = 42 + hRX, ryH = 10 + hRY;
    px(ctx, rxH, ryH, 14, 13, o, s);
    px(ctx, rxH + 11, ryH + 4, 5, 7, o, s); // Focinho alongado pra direita
    px(ctx, rxH + 1, ryH + 1, 12, 11, bodyDark, s);
    px(ctx, rxH + 2, ryH + 1, 11, 8, bodyBase, s);
    px(ctx, rxH + 10, ryH + 5, 5, 5, bodyBase, s);
    px(ctx, rxH + 4, ryH + 2, 8, 3, bodyHi, s);
    px(ctx, rxH + 7, ryH + 2, 4, 1, bodySpec, s);
    // Chifres curvados
    px(ctx, rxH + 2, ryH - 4, 3, 5, o, s); px(ctx, rxH + 2, ryH - 3, 2, 4, horn, s); px(ctx, rxH + 3, ryH - 3, 1, 2, hornHi, s);
    px(ctx, rxH + 6, ryH - 2, 3, 3, horn, s);
    // Olho brilhante + presas
    px(ctx, rxH + 7, ryH + 5, 4, 3, o, s);
    px(ctx, rxH + 7, ryH + 6, 3, 2, '#fef08a', s);
    px(ctx, rxH + 9, ryH + 6, 1, 1, '#ffffff', s);
    px(ctx, rxH + 12, ryH + 10, 2, 2, '#ffffff', s); px(ctx, rxH + 8, ryH + 10, 2, 2, '#ffffff', s);
    if (fireRight) {
      const fLen = f12 === 10 ? 7 : 4;
      px(ctx, rxH + 16, ryH + 8, fLen, 4, '#dc2626', s);
      px(ctx, rxH + 16, ryH + 9, fLen - 1, 2, '#f97316', s);
      px(ctx, rxH + 15, ryH + 9, 2, 2, '#fef9c3', s);
    }

    // === 7. CABEÇA CENTRAL REI (FRONTAL IMPONENTE + COROA DE 3 CHIFRES + SOPRO F5-F8) ===
    const cxH = 23, cyH = 3 + hCY;
    px(ctx, cxH, cyH, 18, 15, o, s);
    px(ctx, cxH + 1, cyH + 1, 16, 13, bodyDark, s);
    px(ctx, cxH + 2, cyH + 1, 14, 11, bodyBase, s);
    px(ctx, cxH + 3, cyH + 2, 12, 4, bodyHi, s);
    px(ctx, cxH + 5, cyH + 2, 8, 2, bodySpec, s);
    // Coroa real de 3 chifres dourados
    px(ctx, cxH - 1, cyH - 4, 4, 6, o, s); px(ctx, cxH, cyH - 3, 2, 4, horn, s); px(ctx, cxH, cyH - 3, 1, 2, hornHi, s);
    px(ctx, cxH + 15, cyH - 4, 4, 6, o, s); px(ctx, cxH + 16, cyH - 3, 2, 4, horn, s); px(ctx, cxH + 17, cyH - 3, 1, 2, hornHi, s);
    px(ctx, cxH + 7, cyH - 3, 4, 4, o, s); px(ctx, cxH + 8, cyH - 2, 2, 3, hornHi, s);
    // Olhos ferozes frontais com sobrancelhas inclinadas
    px(ctx, cxH + 3, cyH + 6, 4, 3, o, s); px(ctx, cxH + 11, cyH + 6, 4, 3, o, s);
    px(ctx, cxH + 4, cyH + 7, 3, 2, '#fef08a', s); px(ctx, cxH + 11, cyH + 7, 3, 2, '#fef08a', s);
    px(ctx, cxH + 5, cyH + 7, 1, 1, '#ffffff', s); px(ctx, cxH + 12, cyH + 7, 1, 1, '#ffffff', s);
    // Focinho + presas afiadas
    px(ctx, cxH + 7, cyH + 10, 1, 1, o, s); px(ctx, cxH + 10, cyH + 10, 1, 1, o, s);
    px(ctx, cxH + 4, cyH + 12, 2, 2, '#ffffff', s); px(ctx, cxH + 12, cyH + 12, 2, 2, '#ffffff', s);
    if (fireCenter) {
      const fH = (f12 === 6 || f12 === 7) ? 7 : 4;
      px(ctx, cxH + 5, cyH + 13, 8, fH, '#dc2626', s);
      px(ctx, cxH + 6, cyH + 13, 6, fH - 1, '#f97316', s);
      px(ctx, cxH + 7, cyH + 13, 4, Math.max(2, fH - 2), '#facc15', s);
      px(ctx, cxH + 8, cyH + 13, 2, 2, '#ffffff', s);
    }
    return;
  }

  if (spriteType === 'slime') {
    px(ctx, 4, 12, 24, 15, o, scale); px(ctx, 7, 8, 18, 19, o, scale); px(ctx, 10, 6, 12, 4, o, scale);
    px(ctx, 5, 13, 22, 13, deep, scale); px(ctx, 6, 12, 20, 12, dark, scale);
    px(ctx, 7, 10, 17, 12, mid, scale); px(ctx, 9, 8, 12, 9, hi, scale);
    px(ctx, 11, 8, 5, 3, spec, scale); px(ctx, 10, 12, 2, 2, spec, scale);
    px(ctx, 6, 23, 4, 3, mid, scale); px(ctx, 21, 22, 4, 4, dark, scale); px(ctx, 15, 22, 3, 2, deep, scale);
    px(ctx, 9, 15, 4, 4, o, scale); px(ctx, 17, 15, 4, 4, o, scale);
    px(ctx, 10, 16, 2, 2, '#fef08a', scale); px(ctx, 18, 16, 2, 2, '#fef08a', scale);
    px(ctx, 12, 20, 6, 3, o, scale); px(ctx, 13, 21, 4, 1, '#ef4444', scale);
    return;
  }

  if (spriteType === 'spider' || spriteType === 'scorpion') {
    for (let i = 0; i < 3; i++) {
      const lx = 5 + i * 3;
      px(ctx, lx - 3, 19 + i, 4, 2, o, scale); px(ctx, lx - 2, 20 + i, 2, 4, dark, scale);
      px(ctx, 24 - i * 3, 19 + i, 4, 2, o, scale); px(ctx, 25 - i * 3, 20 + i, 2, 4, dark, scale);
    }
    px(ctx, 7, 10, 18, 14, o, scale); px(ctx, 8, 11, 16, 12, deep, scale);
    px(ctx, 9, 11, 14, 10, dark, scale); px(ctx, 10, 12, 12, 7, mid, scale);
    px(ctx, 12, 12, 7, 3, hi, scale);
    px(ctx, 11, 14, 2, 2, spec, scale); px(ctx, 17, 13, 2, 2, spec, scale); px(ctx, 14, 16, 2, 1, '#fef08a', scale);
    px(ctx, 10, 18, 2, 2, '#ef4444', scale); px(ctx, 14, 18, 2, 2, '#ef4444', scale); px(ctx, 18, 18, 2, 2, '#ef4444', scale);
    px(ctx, 11, 21, 2, 3, '#f8fafc', scale); px(ctx, 17, 21, 2, 3, '#f8fafc', scale);
    if (spriteType === 'scorpion') {
      px(ctx, 22, 5, 6, 11, o, scale); px(ctx, 23, 6, 4, 9, dark, scale); px(ctx, 24, 7, 2, 7, mid, scale);
      px(ctx, 16, 3, 9, 4, o, scale); px(ctx, 17, 4, 7, 2, '#ef4444', scale); px(ctx, 16, 5, 2, 2, '#fef08a', scale);
    }
    return;
  }

  if (spriteType === 'bat') {
    px(ctx, 1, 7, 10, 13, o, scale); px(ctx, 2, 8, 8, 10, deep, scale); px(ctx, 3, 9, 6, 7, dark, scale); px(ctx, 4, 10, 4, 2, mid, scale);
    px(ctx, 21, 7, 10, 13, o, scale); px(ctx, 22, 8, 8, 10, deep, scale); px(ctx, 23, 9, 6, 7, dark, scale); px(ctx, 24, 10, 4, 2, mid, scale);
    px(ctx, 10, 9, 12, 13, o, scale); px(ctx, 11, 10, 10, 11, dark, scale); px(ctx, 12, 11, 8, 8, mid, scale); px(ctx, 13, 11, 5, 3, hi, scale);
    px(ctx, 10, 5, 4, 5, o, scale); px(ctx, 11, 6, 2, 4, mid, scale);
    px(ctx, 18, 5, 4, 5, o, scale); px(ctx, 19, 6, 2, 4, mid, scale);
    px(ctx, 12, 14, 3, 2, '#ef4444', scale); px(ctx, 17, 14, 3, 2, '#ef4444', scale);
    px(ctx, 13, 18, 2, 2, '#ffffff', scale); px(ctx, 17, 18, 2, 2, '#ffffff', scale);
    return;
  }

  if (spriteType === 'croc') {
    px(ctx, 21, 15, 9, 8, o, scale); px(ctx, 22, 16, 7, 6, dark, scale); px(ctx, 23, 17, 5, 3, mid, scale);
    px(ctx, 11, 10, 15, 14, o, scale); px(ctx, 12, 11, 13, 12, deep, scale); px(ctx, 13, 11, 11, 9, dark, scale); px(ctx, 14, 12, 9, 6, mid, scale);
    px(ctx, 15, 12, 6, 2, hi, scale);
    px(ctx, 14, 8, 2, 3, '#facc15', scale); px(ctx, 18, 8, 2, 3, '#facc15', scale); px(ctx, 22, 11, 2, 3, '#facc15', scale);
    px(ctx, 13, 20, 10, 3, '#fef08a', scale); px(ctx, 15, 20, 1, 3, '#a16207', scale); px(ctx, 19, 20, 1, 3, '#a16207', scale);
    px(ctx, 2, 11, 13, 10, o, scale); px(ctx, 3, 12, 11, 4, mid, scale); px(ctx, 4, 12, 5, 2, hi, scale);
    px(ctx, 3, 17, 11, 3, dark, scale);
    px(ctx, 4, 16, 2, 2, '#ffffff', scale); px(ctx, 7, 16, 2, 2, '#ffffff', scale); px(ctx, 10, 16, 2, 2, '#ffffff', scale);
    px(ctx, 11, 9, 4, 4, o, scale); px(ctx, 12, 10, 2, 2, '#facc15', scale); px(ctx, 12, 10, 1, 2, '#dc2626', scale);
    px(ctx, 10, 23, 5, 5, o, scale); px(ctx, 11, 24, 3, 3, dark, scale); px(ctx, 10, 27, 2, 1, '#fff', scale);
    px(ctx, 20, 23, 5, 5, o, scale); px(ctx, 21, 24, 3, 3, dark, scale); px(ctx, 20, 27, 2, 1, '#fff', scale);
    return;
  }

  if (spriteType === 'snake') {
    px(ctx, 5, 20, 22, 8, o, scale); px(ctx, 6, 21, 20, 6, deep, scale); px(ctx, 7, 21, 18, 4, dark, scale); px(ctx, 8, 22, 15, 2, mid, scale);
    px(ctx, 9, 25, 14, 2, '#fef08a', scale);
    px(ctx, 8, 6, 16, 15, o, scale); px(ctx, 9, 7, 14, 13, dark, scale); px(ctx, 10, 8, 12, 10, mid, scale);
    px(ctx, 12, 9, 8, 9, '#facc15', scale); px(ctx, 14, 10, 4, 7, deep, scale);
    px(ctx, 4, 5, 13, 9, o, scale); px(ctx, 5, 6, 11, 7, mid, scale); px(ctx, 6, 6, 6, 2, hi, scale);
    px(ctx, 7, 8, 2, 2, '#ef4444', scale); px(ctx, 12, 8, 2, 2, '#ef4444', scale);
    px(ctx, 6, 13, 2, 3, '#ffffff', scale); px(ctx, 10, 13, 2, 3, '#ffffff', scale);
    px(ctx, 1, 13, 5, 1, '#ef4444', scale);
    return;
  }

  if (spriteType === 'lion') {
    px(ctx, 13, 14, 14, 11, o, scale); px(ctx, 14, 15, 12, 9, '#a16207', scale); px(ctx, 15, 15, 10, 6, '#eab308', scale); px(ctx, 16, 15, 7, 2, '#fef08a', scale);
    px(ctx, 27, 11, 2, 9, '#eab308', scale); px(ctx, 26, 9, 4, 3, '#7c2d12', scale);
    px(ctx, 4, 4, 16, 17, o, scale); px(ctx, 5, 5, 14, 15, '#451a03', scale); px(ctx, 6, 6, 12, 13, '#9a3412', scale); px(ctx, 7, 6, 10, 4, '#ea580c', scale);
    px(ctx, 7, 9, 9, 9, '#facc15', scale); px(ctx, 8, 9, 7, 2, '#fef08a', scale);
    px(ctx, 8, 11, 2, 2, '#ef4444', scale); px(ctx, 12, 11, 2, 2, '#ef4444', scale);
    px(ctx, 9, 14, 3, 2, '#7c2d12', scale); px(ctx, 8, 16, 2, 2, '#ffffff', scale); px(ctx, 12, 16, 2, 2, '#ffffff', scale);
    px(ctx, 9, 22, 4, 6, o, scale); px(ctx, 10, 23, 2, 4, '#eab308', scale); px(ctx, 21, 22, 4, 6, o, scale); px(ctx, 22, 23, 2, 4, '#eab308', scale);
    return;
  }

  if (spriteType === 'wolf' || spriteType === 'tiger') {
    px(ctx, 10, 13, 17, 11, o, scale); px(ctx, 11, 14, 15, 9, dark, scale); px(ctx, 12, 14, 13, 6, mid, scale); px(ctx, 13, 14, 9, 2, hi, scale);
    if (spriteType === 'tiger') { px(ctx, 14, 14, 2, 7, o, scale); px(ctx, 18, 14, 2, 7, o, scale); px(ctx, 22, 14, 2, 6, o, scale); }
    px(ctx, 3, 7, 13, 11, o, scale); px(ctx, 4, 8, 11, 9, dark, scale); px(ctx, 5, 8, 9, 6, mid, scale); px(ctx, 6, 8, 5, 2, hi, scale);
    px(ctx, 6, 4, 3, 4, o, scale); px(ctx, 7, 5, 1, 3, mid, scale); px(ctx, 12, 4, 3, 4, o, scale); px(ctx, 13, 5, 1, 3, mid, scale);
    px(ctx, 6, 11, 2, 2, '#facc15', scale); px(ctx, 10, 11, 2, 2, '#facc15', scale);
    px(ctx, 5, 16, 2, 2, '#ffffff', scale); px(ctx, 9, 16, 2, 2, '#ffffff', scale);
    px(ctx, 10, 23, 4, 5, o, scale); px(ctx, 11, 24, 2, 3, dark, scale); px(ctx, 22, 23, 4, 5, o, scale); px(ctx, 23, 24, 2, 3, dark, scale);
    return;
  }

  if (spriteType === 'bear' || spriteType === 'boar') {
    px(ctx, 5, 7, 22, 18, o, scale); px(ctx, 6, 8, 20, 16, deep, scale); px(ctx, 7, 8, 18, 13, dark, scale); px(ctx, 8, 9, 15, 8, mid, scale); px(ctx, 10, 9, 9, 3, hi, scale);
    px(ctx, 6, 4, 4, 4, o, scale); px(ctx, 7, 5, 2, 2, mid, scale); px(ctx, 16, 4, 4, 4, o, scale); px(ctx, 17, 5, 2, 2, mid, scale);
    px(ctx, 4, 13, 9, 6, '#3f2e28', scale); px(ctx, 7, 11, 2, 2, '#ef4444', scale); px(ctx, 12, 11, 2, 2, '#ef4444', scale);
    if (spriteType === 'boar') {
      px(ctx, 2, 14, 3, 4, '#ffffff', scale); px(ctx, 11, 15, 2, 3, '#ffffff', scale);
      px(ctx, 15, 9, 9, 4, '#64748b', scale); px(ctx, 16, 9, 6, 2, '#cbd5e1', scale);
    }
    px(ctx, 7, 24, 5, 5, o, scale); px(ctx, 8, 25, 3, 3, dark, scale); px(ctx, 19, 24, 5, 5, o, scale); px(ctx, 20, 25, 3, 3, dark, scale);
    return;
  }

  if (spriteType === 'golem') {
    px(ctx, 4, 4, 24, 20, o, scale); px(ctx, 5, 5, 22, 18, deep, scale); px(ctx, 6, 5, 20, 14, dark, scale); px(ctx, 7, 6, 17, 9, mid, scale); px(ctx, 8, 6, 12, 3, hi, scale);
    px(ctx, 14, 6, 1, 9, o, scale); px(ctx, 8, 14, 6, 1, o, scale);
    px(ctx, 9, 10, 3, 3, '#38bdf8', scale); px(ctx, 17, 10, 3, 3, '#38bdf8', scale); px(ctx, 13, 16, 6, 4, '#facc15', scale);
    px(ctx, 7, 24, 6, 5, deep, scale); px(ctx, 19, 24, 6, 5, deep, scale);
    return;
  }

  px(ctx, 1, 6, 9, 13, o, scale); px(ctx, 2, 7, 7, 11, dark, scale); px(ctx, 3, 8, 5, 4, mid, scale);
  px(ctx, 22, 6, 9, 13, o, scale); px(ctx, 23, 7, 7, 11, dark, scale); px(ctx, 24, 8, 5, 4, mid, scale);
  px(ctx, 8, 4, 16, 13, o, scale); px(ctx, 9, 5, 14, 11, dark, scale); px(ctx, 10, 6, 12, 8, mid, scale); px(ctx, 11, 6, 8, 2, hi, scale);
  px(ctx, 8, 1, 3, 4, '#facc15', scale); px(ctx, 21, 1, 3, 4, '#facc15', scale);
  px(ctx, 10, 9, 3, 3, '#fef08a', scale); px(ctx, 17, 9, 3, 3, '#fef08a', scale);
  px(ctx, 8, 16, 16, 9, o, scale); px(ctx, 9, 17, 14, 7, '#ea580c', scale); px(ctx, 12, 18, 8, 5, '#facc15', scale);
  px(ctx, 8, 25, 5, 4, deep, scale); px(ctx, 19, 25, 5, 4, deep, scale);
}

/**
 * 7-Island Alola-style Pixel Art Archipelago + Center-Top Infinite Tower (0 overlap on 412px!)
 */
export function drawArchipelagoMap(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const s = W / 160;
  px(ctx, 0, 0, 160, 120, '#0a95ab', s);
  for (let i = 0; i < 32; i++) px(ctx, (i * 23) % 154 + 2, (i * 19) % 114 + 2, 3, 1, '#18b2c7', s);

  function island(cx, cy, rx, ry, mainCol, hiCol, treeCol, feature = '') {
    px(ctx, cx - rx - 3, cy - ry - 2, rx * 2 + 6, ry * 2 + 4, '#4ee0ed', s);
    px(ctx, cx - rx - 1, cy - ry - 3, rx * 2 + 2, ry * 2 + 6, '#4ee0ed', s);
    px(ctx, cx - rx, cy - ry, rx * 2, ry * 2, '#f5d782', s);
    px(ctx, cx - rx + 2, cy - ry + 2, rx * 2 - 4, ry * 2 - 4, mainCol, s);
    px(ctx, cx - rx + 4, cy - ry + 3, rx * 2 - 8, Math.max(3, ry - 2), hiCol, s);
    if (feature === 'tower') {
      px(ctx, cx - 5, cy - 6, 10, 10, '#cbd5e1', s);
      px(ctx, cx - 3, cy - 9, 6, 5, '#f8fafc', s);
      px(ctx, cx - 2, cy - 3, 4, 4, '#c084fc', s);
    } else if (feature === 'volcano') {
      px(ctx, cx - 6, cy - 5, 12, 8, '#7c2d12', s);
      px(ctx, cx - 3, cy - 8, 6, 4, '#9a3412', s);
      px(ctx, cx - 1, cy - 9, 3, 2, '#fb923c', s);
      px(ctx, cx, cy - 12, 2, 3, '#f1f5f9', s);
    } else {
      for (let t = -rx + 4; t < rx - 5; t += 6) {
        px(ctx, cx + t, cy - ry + 3, 4, 3, treeCol, s);
      }
    }
  }

  // Left column (19% X = ~30)
  island(30, 26, 18, 13, '#3f9142', '#64b84f', '#1f5e2c'); // 1. Floresta / Pântano
  island(30, 64, 18, 13, '#c78c36', '#e6b24c', '#854d0e'); // 2. Deserto
  island(30, 101, 18, 12, '#8c6230', '#589e43', '#2d6a32'); // 3. Savana
  // Center-Bottom (50% X = 80)
  island(80, 92, 19, 13, '#4c8f3d', '#8c5327', '#235929', 'volcano'); // 4. Vulcão
  // Right column (81% X = ~130)
  island(130, 101, 18, 12, '#334155', '#64748b', '#38bdf8'); // 5. Cidadela
  island(130, 64, 18, 13, '#0e7490', '#22d3ee', '#083344'); // 6. Abismo
  island(130, 26, 18, 13, '#6d28d9', '#facc15', '#fef08a'); // 7. Olimpo
  // Center-Top Infinite Tower (50% X = 80)
  island(80, 22, 13, 10, '#581c87', '#9333ea', '#c084fc', 'tower');

  // Dotted sea route connecting 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> Torre ∞
  const dots = [
    [30, 44], [30, 82],
    [52, 99], [57, 96],
    [104, 96], [109, 99],
    [130, 82], [130, 44],
    [106, 24], [54, 24]
  ];
  for (const [dx, dy] of dots) px(ctx, dx, dy, 3, 2, '#fef08a', s);
}

export function drawItemSprite(canvas, item) {
  if (!canvas || !item) return;
  const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height);
  const scale = canvas.width / 16, o = '#090710';
  if (item.slot === 'armor') {
    const base = item.colors?.base || '#64748b', shade = item.colors?.shade || '#334155', trim = item.colors?.trim || '#facc15';
    px(ctx, 2, 3, 12, 10, o, scale); px(ctx, 3, 4, 10, 8, base, scale); px(ctx, 3, 8, 10, 4, shade, scale);
    px(ctx, 6, 3, 4, 2, '#12101c', scale); px(ctx, 1, 4, 4, 3, trim, scale); px(ctx, 11, 4, 4, 3, trim, scale); px(ctx, 5, 6, 6, 1, trim, scale); px(ctx, 7, 9, 2, 2, '#facc15', scale);
    return;
  }
  if (item.slot === 'weapon') {
    const blade = item.colors?.blade || '#cbd5e1', glow = item.colors?.glow || '#ffffff', style = item.style || 'sword';
    if (style === 'axe') { px(ctx, 7, 2, 2, 12, '#78350f', scale); px(ctx, 3, 3, 10, 5, o, scale); px(ctx, 4, 4, 8, 3, blade, scale); px(ctx, 4, 4, 2, 3, glow, scale); px(ctx, 10, 4, 2, 3, glow, scale); return; }
    if (style === 'katana') { for (let i = 0; i < 10; i++) { px(ctx, 13 - i, 1 + i, 2, 2, o, scale); px(ctx, 12 - i, 1 + i, 1, 2, blade, scale); } px(ctx, 3, 10, 3, 2, '#facc15', scale); px(ctx, 1, 12, 3, 2, '#1e1b2e', scale); return; }
    for (let i = 0; i < 8; i++) { px(ctx, 12 - i, 2 + i, 2, 2, o, scale); px(ctx, 11 - i, 2 + i, 2, 2, blade, scale); if (i % 2 === 0) px(ctx, 11 - i, 2 + i, 1, 1, glow, scale); }
    px(ctx, 3, 8, 2, 2, '#facc15', scale); px(ctx, 5, 10, 2, 2, '#facc15', scale); px(ctx, 4, 9, 2, 2, '#eab308', scale); px(ctx, 2, 11, 2, 2, '#78350f', scale); px(ctx, 1, 12, 2, 2, '#facc15', scale);
    return;
  }
  px(ctx, 5, 2, 6, 2, '#facc15', scale); px(ctx, 4, 4, 2, 2, '#facc15', scale); px(ctx, 10, 4, 2, 2, '#facc15', scale);
  px(ctx, 4, 6, 8, 8, o, scale); px(ctx, 5, 7, 6, 6, '#facc15', scale);
  const gemColor = item.id.includes('gota') ? '#38bdf8' : item.id.includes('dragao') ? '#ef4444' : item.id.includes('infinito') || item.id.includes('eterno') ? '#c084fc' : item.id.includes('olimpo') ? '#fde047' : '#4ade80';
  px(ctx, 6, 8, 4, 4, gemColor, scale); px(ctx, 6, 8, 2, 1, '#ffffff', scale);
}
