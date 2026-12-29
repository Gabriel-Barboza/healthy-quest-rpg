export const WORKOUT_TYPES = [
  { id: 'musculacao', name: 'Musculação', icon: 'workouts', xpPerMin: 1.8, primaryStat: 'str', secondaryStat: 'vit', desc: 'FOR • VIT' },
  { id: 'cardio', name: 'Cardio / Corrida', icon: 'run', xpPerMin: 1.7, primaryStat: 'end', secondaryStat: 'agi', desc: 'RES • AGI' },
  { id: 'casa', name: 'Treino em Casa', icon: 'home', xpPerMin: 1.5, primaryStat: 'vit', secondaryStat: 'str', desc: 'VIT • FOR' },
  { id: 'hiit', name: 'HIIT / Intenso', icon: 'streak', xpPerMin: 2.0, primaryStat: 'agi', secondaryStat: 'end', desc: 'AGI • RES' },
  { id: 'caminhada', name: 'Caminhada', icon: 'walk', xpPerMin: 1.1, primaryStat: 'end', secondaryStat: 'vit', desc: 'RES • VIT' },
  { id: 'alongamento', name: 'Alongamento / Yoga', icon: 'stretch', xpPerMin: 1.0, primaryStat: 'vit', secondaryStat: 'agi', desc: 'VIT • AGI' }
];

export const STAT_LABELS = { str: 'FOR', end: 'RES', vit: 'VIT', agi: 'AGI' };

export const WEEKDAYS_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado'
];

export const MAX_ENERGY = 4;
export const MAX_DAILY_STAGES = 2;

export function getStreakBonusMult(streakWeeks) {
  const bonus = Math.min(0.5, Math.max(0, Number(streakWeeks) || 0) * 0.05);
  return 1 + bonus;
}

export function getWaterStreak(waterGoalDays = [], todayKey = null) {
  if (!Array.isArray(waterGoalDays) || waterGoalDays.length === 0) return 0;
  const set = new Set(waterGoalDays);
  const now = new Date();
  const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = todayKey || fmt(now);
  const cursor = new Date(`${today}T12:00:00`);
  if (!set.has(fmt(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(fmt(cursor))) return 0;
  }
  let streak = 0;
  while (set.has(fmt(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function isBefore1230(dateObj = new Date()) {
  const h = dateObj.getHours();
  const m = dateObj.getMinutes();
  return h < 12 || (h === 12 && m < 30);
}

export function calcWorkoutReward(typeId, minutes, streakWeeks = 0, morningBonus = isBefore1230()) {
  const type = WORKOUT_TYPES.find((w) => w.id === typeId) || WORKOUT_TYPES[0];
  const mins = Math.max(5, Math.min(120, Number(minutes) || 15));

  let mult = 1.0;
  let tierLabel = 'Ritmo Padrão (1.0x)';
  if (mins < 20) {
    mult = 0.85;
    tierLabel = 'Treino Curto (0.85x)';
  } else if (mins >= 60) {
    mult = 1.15;
    tierLabel = 'Treino Completo (+15% bônus)';
  } else if (mins >= 45) {
    mult = 1.08;
    tierLabel = 'Bom Volume (+8% bônus)';
  }

  const morningMult = morningBonus ? 1.1 : 1.0;
  const streakMult = getStreakBonusMult(streakWeeks);
  const xp = Math.max(8, Math.round(mins * type.xpPerMin * mult * streakMult * morningMult));
  const gold = Math.max(6, Math.round(xp * 0.38));
  const energy = mins >= 45 ? 2 : 1;
  const primaryGain = Math.max(1, Math.round((mins / 25) * mult));
  const secondaryGain = mins >= 35 ? Math.max(1, Math.round((mins / 45) * mult)) : 0;

  return {
    type,
    minutes: mins,
    mult,
    morningBonus,
    streakMult,
    tierLabel,
    xp,
    gold,
    energy,
    stats: {
      [type.primaryStat]: primaryGain,
      ...(secondaryGain > 0 ? { [type.secondaryStat]: secondaryGain } : {})
    }
  };
}

export function calcSessionWorkoutReward(entries, streakWeeks = 0, morningBonus = isBefore1230()) {
  const list = Array.isArray(entries) && entries.length > 0 ? entries : [];
  const rewards = list.map((e) => calcWorkoutReward(e.typeId, e.minutes, streakWeeks, morningBonus));
  const count = rewards.length;
  const comboMult = count >= 3 ? 1.08 : count === 2 ? 1.05 : 1.0;
  const comboPct = Math.round((comboMult - 1) * 100);

  const stats = {};
  let totalMinutes = 0;
  let rawXp = 0;
  let rawGold = 0;
  let rawEnergy = 0;

  for (const r of rewards) {
    totalMinutes += r.minutes;
    rawXp += r.xp;
    rawGold += r.gold;
    rawEnergy += r.energy;
    for (const [k, v] of Object.entries(r.stats)) {
      stats[k] = (stats[k] || 0) + v;
    }
  }

  return {
    rewards,
    count,
    comboPct,
    minutes: totalMinutes,
    xp: Math.round(rawXp * comboMult),
    gold: Math.round(rawGold * comboMult),
    energy: Math.min(MAX_ENERGY, rawEnergy),
    morningBonus,
    stats
  };
}

export const WATER_MILESTONES = [
  { pct: 25, xp: 8, gold: 3, potions: 0, energy: 0, label: '25% da meta' },
  { pct: 50, xp: 10, gold: 4, potions: 1, energy: 0, label: '50% da meta' },
  { pct: 75, xp: 12, gold: 5, potions: 0, energy: 1, label: '75% da meta' },
  { pct: 100, xp: 20, gold: 10, potions: 1, energy: 1, label: '100% da meta!' }
];

// 9 Rich Pixel-Art Terrains (rendered on canvas by drawTerrainScene)
export const HERO_TERRAINS = [
  { id: 'academia', label: 'Academia', icon: 'workouts', unlockAch: null, desc: 'Sua academia noturna clássica' },
  { id: 'floresta', label: 'Floresta', icon: 'terrain', unlockAch: 'ach_workout_1', desc: 'Mata viva com cogumelos e vaga-lumes' },
  { id: 'lago', label: 'Lago Azul', icon: 'health', unlockAch: 'ach_water_7', desc: 'Cachoeira cristalina e águas serenas' },
  { id: 'cozinha_br', label: 'Cozinha BR', icon: 'plate', unlockAch: 'ach_recipes_10', desc: 'Bancada tropical com frutas e panelas' },
  { id: 'vulcao', label: 'Vulcão', icon: 'forge', unlockAch: 'ach_workouts_10', desc: 'Rios de lava, obsidiana e brasas' },
  { id: 'arena_ferro', label: 'Arena Ferro', icon: 'sword', unlockAch: 'ach_workouts_25', desc: 'Coliseu de ferro com tochas e anilhas' },
  { id: 'palacio', label: 'Palácio Royal', icon: 'royal', unlockAch: 'ach_boss_1', desc: 'Salão real com tapete vermelho e vitral' },
  { id: 'galaxia', label: 'Galáxia ∞', icon: 'tower', unlockAch: 'ach_days_30', desc: 'Nebulosa profunda, anéis e cometa' },
  { id: 'templo_66', label: 'Templo 66 Dias', icon: 'sun', unlockAch: 'ach_days_66', desc: 'Santuário dourado da rotina inabalável' }
];

// 10 Ornate Achievement Frames (CSS class + corner emblem + tooltip)
export const HERO_FRAMES = [
  { id: 'padrao', label: 'Clássica', emblem: 'hero', unlockAch: null, desc: 'Moldura padrão do aventureiro' },
  { id: 'bronze_gota', label: 'Bronze Gota', emblem: 'health', unlockAch: 'ach_water_1', desc: 'Bronze escovado com gotas d’água' },
  { id: 'esmeralda_folha', label: 'Esmeralda', emblem: 'terrain', unlockAch: 'ach_days_5', desc: 'Dupla verde com folhas brilhantes' },
  { id: 'rubi_chama', label: 'Rubi Chama', emblem: 'streak', unlockAch: 'ach_combo_1', desc: 'Rubi ardente pulsante para combos' },
  { id: 'ferro_forjado', label: 'Ferro Forjado', emblem: 'sword', unlockAch: 'ach_workouts_10', desc: 'Aço rebitado dos campeões' },
  { id: 'chef_br', label: 'Chef Brasil', emblem: 'plate', unlockAch: 'ach_recipes_10', desc: 'Verde-ouro artesanal do Brasil' },
  { id: 'safira_onda', label: 'Safira Onda', emblem: 'health', unlockAch: 'ach_water_streak_7', desc: 'Cristal azul com brilho de maré' },
  { id: 'ouro_royal', label: 'Ouro Royal', emblem: 'royal', unlockAch: 'ach_boss_royal', desc: 'Coroa dourada do Palácio Royal' },
  { id: 'cosmica_neon', label: 'Cósmica ∞', emblem: 'tower', unlockAch: 'ach_dungeons_5', desc: 'Neon cósmico animado em órbita' },
  { id: 'guilda_real', label: 'Guilda Real', emblem: 'royal', unlockAch: 'ach_boss_royal_group', desc: 'Brasão co-op dos campeões em grupo' },
  { id: 'suprema_66', label: 'Suprema 66', emblem: 'trophy', unlockAch: 'ach_days_66', desc: 'Aura lendária de ouro & prisma' }
];

function getCompletedDungeonsCount(s) {
  return DUNGEONS.filter((d) => (s.dungeonProgress?.[d.id] || 0) > d.totalStages).length;
}

// 20 Rich Achievements (driving 66-day habit building + cosmetics!)
export const ACHIEVEMENTS = [
  { id: 'ach_workout_1', icon: 'workouts', title: 'Primeiro Passo', desc: 'Complete 1 sessão de treino', target: 1, reward: 'Terreno Floresta', getVal: (s) => (s.workouts || []).length },
  { id: 'ach_water_1', icon: 'health', title: 'Hidratação Inicial', desc: 'Bata a meta de água em 1 dia', target: 1, reward: 'Moldura Bronze Gota', getVal: (s) => (s.waterGoalDays || []).length },
  { id: 'ach_combo_1', icon: 'streak', title: 'Mestre do Combo', desc: 'Complete 1 sessão combinando 2+ treinos', target: 1, reward: 'Moldura Rubi Chama', getVal: (s) => s.combosCompleted || 0 },
  { id: 'ach_days_5', icon: 'calendar', title: 'Primeira Semana', desc: 'Treine em 5 dias diferentes', target: 5, reward: 'Moldura Esmeralda', getVal: (s) => new Set((s.workouts || []).map((w) => w.date)).size },
  { id: 'ach_water_7', icon: 'health', title: 'Fonte Cristalina', desc: 'Bata a meta de água em 7 dias', target: 7, reward: 'Terreno Lago Azul', getVal: (s) => (s.waterGoalDays || []).length },
  { id: 'ach_water_streak_7', icon: 'potion', title: 'Hidratação 7 Dias', desc: '7 dias seguidos batendo a meta de água', target: 7, reward: 'Moldura Safira Onda', getVal: (s) => getWaterStreak(s.waterGoalDays) },
  { id: 'ach_workouts_10', icon: 'sword', title: 'Guerreiro do Ferro', desc: 'Complete 10 sessões de treino', target: 10, reward: 'Terreno Vulcão + Moldura Ferro', getVal: (s) => (s.workouts || []).length },
  { id: 'ach_recipes_10', icon: 'plate', title: 'Chef Fit Brasileiro', desc: 'Registre 10 receitas brasileiras fit', target: 10, reward: 'Terreno Cozinha BR + Moldura Chef', getVal: (s) => s.recipesTotalCount || 0 },
  { id: 'ach_boss_1', icon: 'skull', title: 'Caçador de Chefes', desc: 'Derrote 1 Sub-Chefe ou Chefe', target: 1, reward: 'Terreno Palácio Royal', getVal: (s) => s.bossesDefeated || 0 },
  { id: 'ach_days_15', icon: 'xp', title: 'Disciplina Crescente', desc: 'Treine em 15 dias diferentes', target: 15, reward: '+150 Ouro', getVal: (s) => new Set((s.workouts || []).map((w) => w.date)).size },
  { id: 'ach_combo_10', icon: 'special', title: 'Fusão Implacável', desc: 'Complete 10 sessões em Combo', target: 10, reward: 'Selo Combo Supremo', getVal: (s) => s.combosCompleted || 0 },
  { id: 'ach_water_streak_14', icon: 'amulet', title: 'Mestre das Águas', desc: '14 dias seguidos batendo a meta de água', target: 14, reward: 'Glória Hídrica', getVal: (s) => getWaterStreak(s.waterGoalDays) },
  { id: 'ach_workouts_25', icon: 'hero', title: 'Veterano da Arena', desc: 'Complete 25 sessões de treino', target: 25, reward: 'Terreno Arena de Ferro', getVal: (s) => (s.workouts || []).length },
  { id: 'ach_water_30', icon: 'health', title: 'Mês Hidratado', desc: 'Bata a meta de água em 30 dias', target: 30, reward: 'Bônus Vitalidade', getVal: (s) => (s.waterGoalDays || []).length },
  { id: 'ach_days_30', icon: 'tower', title: 'Hábito de 30 Dias', desc: 'Treine em 30 dias diferentes', target: 30, reward: 'Terreno Galáxia ∞', getVal: (s) => new Set((s.workouts || []).map((w) => w.date)).size },
  { id: 'ach_dungeons_5', icon: 'battle', title: 'Conquistador das Ilhas', desc: 'Vença 5 masmorras completas (100 fases)', target: 5, reward: 'Moldura Cósmica ∞', getVal: (s) => getCompletedDungeonsCount(s) },
  { id: 'ach_workouts_50', icon: 'energy', title: 'Lenda da Academia', desc: 'Complete 50 sessões de treino', target: 50, reward: 'Selo de Ferro Eterno', getVal: (s) => (s.workouts || []).length },
  { id: 'ach_boss_royal', icon: 'royal', title: 'Soberano do Palácio', desc: 'Derrote o Dragão do Sedentarismo', target: 1, reward: 'Moldura Ouro Royal', getVal: (s) => s.royalBossesDefeated || (s.persona?.bossDefeated ? 1 : 0) },
  { id: 'ach_boss_royal_group', icon: 'trophy', title: 'Campeão da Guilda', desc: 'Derrote o Dragão do Sedentarismo em Grupo', target: 1, reward: 'Moldura Guilda Real', getVal: (s) => s.royalGroupBossesDefeated || 0 },
  { id: 'ach_dungeons_7', icon: 'trophy', title: 'Mestre do Arquipélago', desc: 'Vença todas as 7 masmorras (140 fases)', target: 7, reward: 'Coroa dos 7 Mares', getVal: (s) => getCompletedDungeonsCount(s) },
  { id: 'ach_days_66', icon: 'sun', title: 'Rotina Inabalável (66d)', desc: 'Treine em 66 dias diferentes!', target: 66, reward: 'Terreno Templo 66 + Moldura Suprema', getVal: (s) => new Set((s.workouts || []).map((w) => w.date)).size }
];

export function isAchievementUnlocked(state, achId) {
  if (!achId) return true;
  const ach = ACHIEVEMENTS.find((a) => a.id === achId);
  if (!ach) return true;
  return ach.getVal(state) >= ach.target;
}

// 12 Physical & Visual Hero Evolutions (Lv 1 to Lv 60!)
export const HERO_TIERS = [
  { minLevel: 1, title: 'Novato da Academia', rank: 'RANK E', spriteTier: 0, evoDesc: 'Túnica inicial' },
  { minLevel: 4, title: 'Aprendiz do Ferro', rank: 'RANK D', spriteTier: 1, evoDesc: '+Ombreiras de ferro' },
  { minLevel: 8, title: 'Guerreiro do Cardio', rank: 'RANK C', spriteTier: 2, evoDesc: '+Porte atlético & aura' },
  { minLevel: 12, title: 'Paladino da Disciplina', rank: 'RANK B', spriteTier: 3, evoDesc: '+Capa & coroa real' },
  { minLevel: 16, title: 'Campeão dos Halteres', rank: 'RANK A', spriteTier: 4, evoDesc: '+Espada longa brilhante' },
  { minLevel: 21, title: 'Guardião de Ferro', rank: 'RANK A+', spriteTier: 5, evoDesc: '+Aura dourada & faíscas' },
  { minLevel: 26, title: 'Cavaleiro Dracônico', rank: 'RANK S', spriteTier: 6, evoDesc: '+Asas de energia dracônica' },
  { minLevel: 31, title: 'Mestre do Arquipélago', rank: 'RANK S+', spriteTier: 7, evoDesc: '+Escudo rúnico & aura dupla' },
  { minLevel: 37, title: 'Titã da Constância', rank: 'RANK SS', spriteTier: 8, evoDesc: '+Ombreiras imperiais flamejantes' },
  { minLevel: 44, title: 'Soberano Royal', rank: 'RANK SS+', spriteTier: 9, evoDesc: '+Manto real & coroa tripla' },
  { minLevel: 52, title: 'Avatar da Vitalidade', rank: 'RANK SSS', spriteTier: 10, evoDesc: '+Asas celestiais solares' },
  { minLevel: 60, title: 'Lenda Eterna 32-Bit', rank: 'RANK ∞', spriteTier: 11, evoDesc: '+Halo estelar & forma suprema' }
];

export function getHeroTier(level) {
  let current = HERO_TIERS[0];
  for (const t of HERO_TIERS) {
    if (level >= t.minLevel) current = t;
  }
  return current;
}

// Smooth polynomial XP curve tuned for a meaningful 66-day+ journey
export function xpNeededForLevel(level) {
  const n = Math.max(0, level - 1);
  return Math.round(120 + n * 45 + n * n * 3.5);
}

// 7 Themed Dungeons (140 stages = min 70 days at 2 stages/day -> exceeds 66-day habit cycle!)
export const DUNGEONS = [
  {
    id: 'floresta',
    name: 'Pântano da Preguiça',
    icon: 'terrain',
    mapX: 19, mapY: 22,
    themeBg: 'linear-gradient(180deg, #132a24 0%, #1d3c2e 65%, #3a2d21 65%, #241b14 100%)',
    accent: '#4ade80',
    baseLevel: 1,
    totalStages: 20,
    mobs: [
      { name: 'Slime do Pântano', sprite: 'slime', color: '#4ade80' },
      { name: 'Morcego Sonolento', sprite: 'bat', color: '#64748b' },
      { name: 'Aranha da Preguiça', sprite: 'spider', color: '#84cc16' },
      { name: 'Lobo do Mato', sprite: 'wolf', color: '#94a3b8' }
    ],
    subBoss: { name: 'Javali Blindado', sprite: 'boar', color: '#78350f' },
    boss: { name: 'Jacaré-Rei do Pântano', sprite: 'croc', color: '#16a34a' }
  },
  {
    id: 'caverna',
    name: 'Deserto do Fast-Food',
    icon: 'warning',
    mapX: 19, mapY: 54,
    themeBg: 'linear-gradient(180deg, #3b2314 0%, #5c3217 65%, #784821 65%, #42250e 100%)',
    accent: '#fb923c',
    baseLevel: 5,
    totalStages: 20,
    mobs: [
      { name: 'Aranha da Fritura', sprite: 'spider', color: '#f59e0b' },
      { name: 'Morcego de Açúcar', sprite: 'bat', color: '#ea580c' },
      { name: 'Escorpião de Óleo', sprite: 'scorpion', color: '#d97706' },
      { name: 'Lobo do Deserto', sprite: 'wolf', color: '#fb923c' }
    ],
    subBoss: { name: 'Escorpião Rei Tóxico', sprite: 'scorpion', color: '#dc2626' },
    boss: { name: 'Cobra-Rei Venenosa', sprite: 'snake', color: '#65a30d' }
  },
  {
    id: 'cripta',
    name: 'Savana do Sedentarismo',
    icon: 'skull',
    mapX: 19, mapY: 85,
    themeBg: 'linear-gradient(180deg, #2b1f38 0%, #4a2d3a 65%, #5c4028 65%, #2e1e12 100%)',
    accent: '#facc15',
    baseLevel: 10,
    totalStages: 20,
    mobs: [
      { name: 'Lobo Cinzento', sprite: 'wolf', color: '#cbd5e1' },
      { name: 'Javali Selvagem', sprite: 'boar', color: '#9a3412' },
      { name: 'Tigre das Sombras', sprite: 'tiger', color: '#fb923c' },
      { name: 'Urso Travado', sprite: 'bear', color: '#78350f' }
    ],
    subBoss: { name: 'Lobo Alfa Sombrio', sprite: 'wolf', color: '#6366f1' },
    boss: { name: 'Leão Feroz de Ferro', sprite: 'lion', color: '#eab308' }
  },
  {
    id: 'vulcao',
    name: 'Vulcão da Procrastinação',
    icon: 'forge',
    mapX: 50, mapY: 78,
    themeBg: 'linear-gradient(180deg, #2e1116 0%, #571919 65%, #3b1c17 65%, #1f0e0c 100%)',
    accent: '#f87171',
    baseLevel: 15,
    totalStages: 20,
    mobs: [
      { name: 'Slime de Lava', sprite: 'slime', color: '#ef4444' },
      { name: 'Escorpião Ígneo', sprite: 'scorpion', color: '#dc2626' },
      { name: 'Golem de Magma', sprite: 'golem', color: '#b91c1c' },
      { name: 'Urso das Chamas', sprite: 'bear', color: '#ea580c' }
    ],
    subBoss: { name: 'Urso Colossal de Magma', sprite: 'bear', color: '#dc2626' },
    boss: { name: 'Dragão Vulcânico', sprite: 'dragon', color: '#dc2626' }
  },
  {
    id: 'cidadela',
    name: 'Cidadela das Feras',
    icon: 'sword',
    mapX: 81, mapY: 85,
    themeBg: 'linear-gradient(180deg, #102033 0%, #1d3557 65%, #2b3240 65%, #141821 100%)',
    accent: '#38bdf8',
    baseLevel: 20,
    totalStages: 20,
    mobs: [
      { name: 'Lobo de Aço', sprite: 'wolf', color: '#38bdf8' },
      { name: 'Javali de Titânio', sprite: 'boar', color: '#64748b' },
      { name: 'Golem de Anilha', sprite: 'golem', color: '#0ea5e9' },
      { name: 'Jacaré Blindado', sprite: 'croc', color: '#0284c7' }
    ],
    subBoss: { name: 'Tigre de Aço Puro', sprite: 'tiger', color: '#38bdf8' },
    boss: { name: 'Dragão Titã Dourado', sprite: 'dragon', color: '#eab308' }
  },
  {
    id: 'abismo',
    name: 'Abismo da Estagnação',
    icon: 'health',
    mapX: 81, mapY: 54,
    themeBg: 'linear-gradient(180deg, #0b1930 0%, #0e3a5c 65%, #16243d 65%, #091021 100%)',
    accent: '#22d3ee',
    baseLevel: 25,
    totalStages: 20,
    mobs: [
      { name: 'Slime Abissal', sprite: 'slime', color: '#06b6d4' },
      { name: 'Aranha de Coral', sprite: 'spider', color: '#8b5cf6' },
      { name: 'Escorpião Marinho', sprite: 'scorpion', color: '#0284c7' },
      { name: 'Lobo das Marés', sprite: 'wolf', color: '#22d3ee' }
    ],
    subBoss: { name: 'Jacaré Abissal', sprite: 'croc', color: '#0891b2' },
    boss: { name: 'Hidra Marinha', sprite: 'hydra3', color: '#0e7490' }
  },
  {
    id: 'olimpo',
    name: 'Pico do Olimpo Fit',
    icon: 'sun',
    mapX: 81, mapY: 22,
    themeBg: 'linear-gradient(180deg, #1d143d 0%, #4c1d95 65%, #713f12 65%, #2e1909 100%)',
    accent: '#fde047',
    baseLevel: 30,
    totalStages: 20,
    mobs: [
      { name: 'Golem de Mármore', sprite: 'golem', color: '#e2e8f0' },
      { name: 'Tigre Solar', sprite: 'tiger', color: '#facc15' },
      { name: 'Urso Celestial', sprite: 'bear', color: '#a855f7' },
      { name: 'Lobo Dourado', sprite: 'wolf', color: '#fbbf24' }
    ],
    subBoss: { name: 'Leão Solar', sprite: 'lion', color: '#fde047' },
    boss: { name: 'Dragão Solar Supremo', sprite: 'dragon', color: '#facc15' }
  }
];

export function getDungeonStageEnemy(dungeonId, stageNum) {
  if (dungeonId === 'infinita') {
    const floor = Math.max(1, stageNum);
    const isBoss = floor % 10 === 0;
    const isSubBoss = !isBoss && floor % 5 === 0;
    const pool = ['croc', 'snake', 'lion', 'tiger', 'bear', 'wolf', 'scorpion', 'dragon'];
    const colors = ['#38bdf8', '#c084fc', '#facc15', '#fb923c', '#f87171', '#4ade80'];
    const sprite = isBoss ? 'hydra3' : pool[floor % pool.length];
    const color = colors[floor % colors.length];
    const level = 35 + floor;
    const bossMult = isBoss ? 1.6 : isSubBoss ? 1.3 : 1.0;
    return {
      name: isBoss ? `Dragão Infinito #${floor}` : isSubBoss ? `Fera Guardiã #${floor}` : `Fera do Abismo #${floor}`,
      role: isBoss ? 'CHEFE FINAL' : isSubBoss ? 'SUB-CHEFE' : `ANDAR ${floor}`,
      isBoss: isBoss || isSubBoss,
      level,
      hp: Math.round((1450 + floor * 115) * bossMult),
      atk: Math.round((185 + floor * 7.8) * (isBoss ? 1.18 : isSubBoss ? 1.09 : 1.0)),
      def: Math.round(60 + floor * 2.5),
      xp: Math.round((240 + floor * 20) * bossMult),
      gold: Math.round((130 + floor * 14) * bossMult),
      sprite,
      color
    };
  }

  const dungeon = DUNGEONS.find((d) => d.id === dungeonId) || DUNGEONS[0];
  const stage = Math.max(1, Math.min(dungeon.totalStages, stageNum));
  const isBoss = stage === 20;
  const isSubBoss = stage === 10;
  const template = isBoss ? dungeon.boss : isSubBoss ? dungeon.subBoss : dungeon.mobs[(stage - 1) % dungeon.mobs.length];
  const dungeonIndex = DUNGEONS.findIndex((d) => d.id === dungeon.id);
  const hpMult = isBoss ? 1.6 : isSubBoss ? 1.3 : 1.0;
  const atkMult = isBoss ? 1.16 : isSubBoss ? 1.08 : 1.0;
  const defMult = isBoss ? 1.12 : isSubBoss ? 1.05 : 1.0;

  const baseHp = 110 + dungeonIndex * 185 + stage * (12 + dungeonIndex * 5.2);
  const baseAtk = 18 + dungeonIndex * 24 + Math.floor(stage * (1.6 + dungeonIndex * 0.45));
  const baseDef = 3 + dungeonIndex * 8.5 + Math.floor(stage / 2.5);

  return {
    name: isBoss || isSubBoss ? template.name : `${template.name} #${stage}`,
    role: isBoss ? 'CHEFE FINAL (20/20)' : isSubBoss ? 'SUB-CHEFE (10/20)' : `FASE ${stage}/20`,
    isBoss: isBoss || isSubBoss,
    level: dungeon.baseLevel + Math.floor((stage - 1) / 3),
    hp: Math.round(baseHp * hpMult),
    atk: Math.round(baseAtk * atkMult),
    def: Math.round(baseDef * defMult),
    xp: Math.round((32 + dungeonIndex * 26 + stage * 3.5) * hpMult),
    gold: Math.round((18 + dungeonIndex * 14 + stage * 2.2) * hpMult),
    sprite: template.sprite,
    color: template.color
  };
}

// Expanded Balanced Shop (28 Items up to Level 42!) + Infinite Forge
export const SHOP_ITEMS = [
  // Armors (10 tiers)
  { id: 'arm_couro', slot: 'armor', name: 'Colete de Treino', minLevel: 1, price: 70, defBonus: 3, hpBonus: 20, colors: { base: '#92400e', shade: '#451a03', trim: '#fbbf24' }, desc: '+3 DEF • +20 HP' },
  { id: 'arm_bronze', slot: 'armor', name: 'Cota de Bronze', minLevel: 3, price: 160, defBonus: 5, hpBonus: 40, colors: { base: '#b45309', shade: '#78350f', trim: '#fde68a' }, desc: '+5 DEF • +40 HP' },
  { id: 'arm_ferro', slot: 'armor', name: 'Peitoral de Ferro', minLevel: 5, price: 290, defBonus: 8, hpBonus: 65, colors: { base: '#64748b', shade: '#334155', trim: '#e2e8f0' }, desc: '+8 DEF • +65 HP' },
  { id: 'arm_esmeralda', slot: 'armor', name: 'Armadura Vitalidade', minLevel: 8, price: 520, defBonus: 12, hpBonus: 100, colors: { base: '#15803d', shade: '#14532d', trim: '#4ade80' }, desc: '+12 DEF • +100 HP' },
  { id: 'arm_paladino', slot: 'armor', name: 'Armadura Paladino', minLevel: 12, price: 920, defBonus: 17, hpBonus: 145, colors: { base: '#2563eb', shade: '#1e3a8a', trim: '#facc15' }, desc: '+17 DEF • +145 HP' },
  { id: 'arm_sombria', slot: 'armor', name: 'Manto Obsidiana', minLevel: 16, price: 1450, defBonus: 22, hpBonus: 195, colors: { base: '#581c87', shade: '#2e1065', trim: '#e879f9' }, desc: '+22 DEF • +195 HP' },
  { id: 'arm_dragao', slot: 'armor', name: 'Couraça Dracônica', minLevel: 20, price: 2150, defBonus: 28, hpBonus: 255, colors: { base: '#dc2626', shade: '#7f1d1d', trim: '#fde047' }, desc: '+28 DEF • +255 HP' },
  { id: 'arm_celestial', slot: 'armor', name: 'Armadura Celestial', minLevel: 25, price: 3200, defBonus: 36, hpBonus: 340, colors: { base: '#eab308', shade: '#713f12', trim: '#38bdf8' }, desc: '+36 DEF • +340 HP' },
  { id: 'arm_imperial', slot: 'armor', name: 'Armadura Titã Imperial', minLevel: 32, price: 4500, defBonus: 46, hpBonus: 450, colors: { base: '#0e7490', shade: '#164e63', trim: '#fde047' }, desc: '+46 DEF • +450 HP' },
  { id: 'arm_eterna66', slot: 'armor', name: 'Armadura Eterna 66', minLevel: 40, price: 6200, defBonus: 60, hpBonus: 600, colors: { base: '#7c3aed', shade: '#3b0764', trim: '#fef08a' }, desc: '+60 DEF • +600 HP' },

  // Weapons (10 tiers)
  { id: 'wpn_madeira', slot: 'weapon', style: 'sword', name: 'Espada de Treino', minLevel: 1, price: 65, atkBonus: 3, colors: { blade: '#b45309', glow: '#fde68a' }, desc: '+3 ATK' },
  { id: 'wpn_ferro', slot: 'weapon', style: 'sword', name: 'Espada de Ferro', minLevel: 3, price: 150, atkBonus: 6, colors: { blade: '#cbd5e1', glow: '#ffffff' }, desc: '+6 ATK' },
  { id: 'wpn_halter', slot: 'weapon', style: 'axe', name: 'Machado de Aço', minLevel: 6, price: 340, atkBonus: 11, colors: { blade: '#38bdf8', glow: '#e0f2fe' }, desc: '+11 ATK' },
  { id: 'wpn_esmeralda', slot: 'weapon', style: 'katana', name: 'Katana da Energia', minLevel: 9, price: 600, atkBonus: 16, colors: { blade: '#4ade80', glow: '#dcfce7' }, desc: '+16 ATK' },
  { id: 'wpn_runica', slot: 'weapon', style: 'sword', name: 'Espada Rúnica', minLevel: 13, price: 1020, atkBonus: 22, colors: { blade: '#c084fc', glow: '#f3e8ff' }, desc: '+22 ATK' },
  { id: 'wpn_solar', slot: 'weapon', style: 'axe', name: 'Machado Solar', minLevel: 17, price: 1600, atkBonus: 29, colors: { blade: '#facc15', glow: '#fef9c3' }, desc: '+29 ATK' },
  { id: 'wpn_lendaria', slot: 'weapon', style: 'sword', name: 'Excalibur 32-Bit', minLevel: 21, price: 2350, atkBonus: 37, colors: { blade: '#f43f5e', glow: '#fecdd3' }, desc: '+37 ATK' },
  { id: 'wpn_cosmica', slot: 'weapon', style: 'katana', name: 'Katana Cósmica', minLevel: 26, price: 3500, atkBonus: 48, colors: { blade: '#22d3ee', glow: '#ffffff' }, desc: '+48 ATK' },
  { id: 'wpn_solarsup', slot: 'weapon', style: 'sword', name: 'Espada Solar Suprema', minLevel: 33, price: 4800, atkBonus: 62, colors: { blade: '#fde047', glow: '#ffffff' }, desc: '+62 ATK' },
  { id: 'wpn_estelar', slot: 'weapon', style: 'katana', name: 'Lâmina Estelar ∞', minLevel: 42, price: 6600, atkBonus: 80, colors: { blade: '#e879f9', glow: '#ffffff' }, desc: '+80 ATK' },

  // Amulets (8 tiers)
  { id: 'amu_gota', slot: 'amulet', name: 'Amuleto da Hidratação', minLevel: 2, price: 130, hpBonus: 25, atkBonus: 2, critBonus: 0.02, desc: '+25 HP • +2 ATK • +2% Crit' },
  { id: 'amu_foco', slot: 'amulet', name: 'Colar da Disciplina', minLevel: 6, price: 360, hpBonus: 45, atkBonus: 5, defBonus: 3, critBonus: 0.03, desc: '+45 HP • +5 ATK • +3 DEF • +3% Crit' },
  { id: 'amu_cardio', slot: 'amulet', name: 'Coração do Cardio', minLevel: 10, price: 720, hpBonus: 80, atkBonus: 8, defBonus: 5, critBonus: 0.04, desc: '+80 HP • +8 ATK • +5 DEF • +4% Crit' },
  { id: 'amu_tita', slot: 'amulet', name: 'Relíquia do Titã', minLevel: 15, price: 1350, hpBonus: 120, atkBonus: 13, defBonus: 8, critBonus: 0.05, desc: '+120 HP • +13 ATK • +8 DEF • +5% Crit' },
  { id: 'amu_dragao', slot: 'amulet', name: 'Olho do Dragão', minLevel: 20, price: 2200, hpBonus: 170, atkBonus: 19, defBonus: 12, critBonus: 0.07, desc: '+170 HP • +19 ATK • +12 DEF • +7% Crit' },
  { id: 'amu_infinito', slot: 'amulet', name: 'Núcleo Infinito ∞', minLevel: 26, price: 3600, hpBonus: 240, atkBonus: 26, defBonus: 16, critBonus: 0.09, desc: '+240 HP • +26 ATK • +16 DEF • +9% Crit' },
  { id: 'amu_olimpo', slot: 'amulet', name: 'Relíquia do Olimpo', minLevel: 34, price: 4900, hpBonus: 320, atkBonus: 35, defBonus: 22, critBonus: 0.11, desc: '+320 HP • +35 ATK • +22 DEF • +11% Crit' },
  { id: 'amu_eterno66', slot: 'amulet', name: 'Coração Eterno 66', minLevel: 42, price: 6800, hpBonus: 430, atkBonus: 46, defBonus: 30, critBonus: 0.14, desc: '+430 HP • +46 ATK • +30 DEF • +14% Crit' }
];

export function getForgeCost(currentForgeLevel) {
  return Math.round(110 * Math.pow(1.28, currentForgeLevel));
}

export function getForgeBonus(slot, forgeLevel) {
  const lv = Math.max(0, Number(forgeLevel) || 0);
  if (slot === 'weapon') return { atk: lv * 3, def: 0, hp: 0 };
  if (slot === 'armor') return { atk: 0, def: lv * 2, hp: lv * 16 };
  return { atk: lv * 2, def: lv * 1, hp: lv * 10 };
}

export function calcPersonaPlan(persona) {
  if (!persona || !persona.active || !persona.deadlineDate) return null;
  const now = new Date();
  const start = new Date(`${persona.startDate}T00:00:00`);
  const end = new Date(`${persona.deadlineDate}T23:59:59`);
  const totalDays = Math.max(7, Math.round((end - start) / 86400000));
  const totalWeeks = Math.max(1, Math.ceil(totalDays / 7));
  const elapsedDays = Math.max(0, Math.floor((now - start) / 86400000));
  const currentWeek = Math.min(totalWeeks, Math.floor(elapsedDays / 7) + 1);
  const daysLeft = Math.max(0, Math.ceil((end - now) / 86400000));
  const weights = Array.from({ length: totalWeeks }, (_, i) => (i < 2 ? 1.35 : 1.0));
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const weeklyTargets = weights.map((w) => Number(((persona.goalLossKg * w) / weightSum).toFixed(2)));
  let expectedLossByNow = 0;
  for (let i = 0; i < currentWeek; i++) expectedLossByNow += weeklyTargets[i];
  expectedLossByNow = Number(Math.min(persona.goalLossKg, expectedLossByNow).toFixed(2));
  const thisWeekTarget = weeklyTargets[currentWeek - 1] || 0.5;
  const targetWeight = Number((persona.startWeight - persona.goalLossKg).toFixed(1));
  const actualLoss = Number(Math.max(0, persona.startWeight - persona.currentWeight).toFixed(2));
  const progressPct = Math.min(100, Math.round((actualLoss / Math.max(0.1, persona.goalLossKg)) * 100));
  const hM = Math.max(1.2, (persona.heightCm || 170) / 100);
  const bmiCurrent = Number((persona.currentWeight / (hM * hM)).toFixed(1));
  const bmiTarget = Number((targetWeight / (hM * hM)).toFixed(1));
  const avgWeeklyLoss = persona.goalLossKg / totalWeeks;
  const pctPerWeek = (avgWeeklyLoss / Math.max(40, persona.startWeight)) * 100;
  const recommendedWeeks = Math.max(2, Math.ceil(persona.goalLossKg / Math.max(0.4, persona.startWeight * 0.0075)));
  let healthStatus = 'Ritmo saudável e sustentável para iniciantes (0,5% a 1% do peso/sem)!';
  let healthWarn = false;
  if (pctPerWeek > 1.15) {
    healthStatus = `Prazo puxado (${avgWeeklyLoss.toFixed(2)} kg/sem). Para sedentários, a OMS/CDC recomenda 0,5%–1%/sem (~${recommendedWeeks} semanas).`;
    healthWarn = true;
  } else if (pctPerWeek < 0.35) {
    healthStatus = `Ritmo super tranquilo (${avgWeeklyLoss.toFixed(2)} kg/sem) — ótimo para criar hábito sem pressão!`;
  }
  const barrierReduction = Math.min(100, Math.round(progressPct * 0.85 + Math.min(15, (persona.destinyPoints || 0) * 3)));
  const bossBarrierPct = Math.max(0, 100 - barrierReduction);
  const canChallengeBoss = daysLeft === 0 || progressPct >= 85;
  return { totalWeeks, currentWeek, daysLeft, weeklyTargets, thisWeekTarget, expectedLossByNow, targetWeight, actualLoss, progressPct, bmiCurrent, bmiTarget, healthStatus, healthWarn, bossBarrierPct, canChallengeBoss };
}

export const RECIPES = [
  { id: 'cuscuz-ovo', title: 'Cuscuz Nordestino com Ovo & Queijo', tags: ['cafe', 'lanche', 'proteica'], time: '10 min', macros: '~340 kcal • 20g prot', ingredients: ['4 colheres (sopa) de flocão de milho', 'Água e 1 pitada de sal', '2 ovos mexidos', '1 fatia de queijo coalho ou minas'], steps: 'Hidrate o flocão com água por 5 min e cozinhe na cuscuzeira (ou caneca no micro-ondas por 2 min). Sirva com os ovos mexidos e queijo.', tip: 'Barato, brasileiro, sem glúten e dá muita energia!' },
  { id: 'arroz-feijao-frango', title: 'Prato Feito Fit (Arroz, Feijão & Frango)', tags: ['almoco', 'proteica'], time: '15 min', macros: '~450 kcal • 40g prot', ingredients: ['4 colheres (sopa) de arroz', '1 concha de feijão carioca ou preto', '150g de peito de frango grelhado com alho e limão', 'Salada de alface, tomate e cenoura ralada'], steps: 'Grelhe o frango temperado com alho, sal e limão. Monte o prato equilibrado com arroz, feijão e bastante salada.', tip: 'O clássico brasileiro arroz + feijão forma proteína completa!' },
  { id: 'tapioca-frango', title: 'Tapioca Recheada de Frango & Ricota', tags: ['cafe', 'lanche', 'proteica'], time: '7 min', macros: '~310 kcal • 25g prot', ingredients: ['3 colheres (sopa) de goma de tapioca', '100g de frango desfiado temperado', '1 colher (sopa) de creme de ricota ou requeijão light', 'Orégano e tomate picado'], steps: 'Espalhe a tapioca na frigideira quente até unir, recheie com frango + ricota e dobre.', tip: 'Excelente pré ou pós-treino super rápido.' },
  { id: 'crepioca-queijo', title: 'Crepioca Turbinada de Queijo Minas', tags: ['cafe', 'lanche', 'proteica'], time: '6 min', macros: '~290 kcal • 19g prot', ingredients: ['2 ovos', '2 colheres (sopa) de goma de tapioca', '1 fatia de queijo minas frescal', 'Chia ou linhaça (opcional) e sal'], steps: 'Bata os ovos com a tapioca, doure na frigideira dos dois lados e recheie com queijo minas.', tip: 'Mais proteína e saciedade que pão branco!' },
  { id: 'omelete-aveia', title: 'Omelete Proteica de Aveia & Tomate', tags: ['cafe', 'proteica'], time: '8 min', macros: '~320 kcal • 24g prot', ingredients: ['3 ovos', '2 colheres (sopa) de aveia em flocos', 'Tomate, cebola, cheiro-verde e orégano', '1 fio de azeite'], steps: 'Misture tudo e cozinhe em frigideira tampada em fogo baixo por 3 min de cada lado.', tip: 'Aveia ajuda a segurar a fome por horas!' },
  { id: 'patinho-mandioca', title: 'Patinho Moído com Mandioca Cozida', tags: ['almoco', 'proteica'], time: '20 min', macros: '~470 kcal • 39g prot', ingredients: ['150g de patinho moído', '120g de mandioca (aipim) cozida', 'Alho, cebola, páprica e cheiro-verde', 'Couve refogada no alho'], steps: 'Refogue o patinho bem soltinho com temperos naturais e sirva com a mandioca cozida e couve.', tip: 'Carboidrato raiz brasileiro com altíssima energia para treinar pesado!' },
  { id: 'frango-cremoso', title: 'Frango Desfiado Cremoso com Batata-Doce', tags: ['almoco', 'proteica'], time: '15 min', macros: '~430 kcal • 42g prot', ingredients: ['150g de frango desfiado', '150g de batata-doce cozida ou assada', '2 colheres (sopa) de requeijão light', 'Milho verde, alho e páprica'], steps: 'Aqueça o frango com o requeijão light e temperos até ficar cremoso. Sirva com a batata-doce.', tip: 'Marmita clássica de academia que rende fácil para 3 dias!' },
  { id: 'vitamina-mamao', title: 'Vitamina Brasileira de Mamão, Banana & Aveia', tags: ['cafe', 'lanche'], time: '3 min', macros: '~280 kcal • 14g prot', ingredients: ['1 fatia média de mamão', '1/2 banana', '250 ml de leite desnatado', '2 colheres (sopa) de aveia em flocos'], steps: 'Bata tudo no liquidificador com gelo por 30 segundos.', tip: 'Ótima para o intestino, hidratação e energia antes do treino.' },
  { id: 'bowl-atum', title: 'Salada Completa de Atum & Feijão Fradinho', tags: ['almoco', 'proteica'], time: '8 min', macros: '~390 kcal • 34g prot', ingredients: ['1 lata de atum em água', '1 xícara de feijão fradinho (ou grão-de-bico) cozido', 'Tomate, pepino, cebola roxa e salsinha', 'Limão e azeite'], steps: 'Misture tudo numa tigela e tempere com limão, sal e um fio de azeite na hora de comer.', tip: 'Sem fogão! Salva nos dias mais corridos.' },
  { id: 'panqueca-banana', title: 'Panqueca de Banana com Canela (2 Ingredientes)', tags: ['cafe', 'lanche'], time: '6 min', macros: '~230 kcal • 13g prot', ingredients: ['1 banana prata ou nanica bem madura', '2 ovos', 'Canela em pó a gosto'], steps: 'Amasse a banana, misture os ovos e a canela. Grelhe em frigideira antiaderente 2 min cada lado.', tip: 'Mata a vontade de doce sem açúcar refinado!' },
  { id: 'sobrecoxa-airfryer', title: 'Sobrecoxa Sem Pele na AirFryer + Legumes', tags: ['almoco', 'proteica'], time: '25 min', macros: '~440 kcal • 38g prot', ingredients: ['2 sobrecoxas de frango sem pele', 'Abobrinha, cenoura e batata em cubos', 'Limão, alho, açafrão e orégano'], steps: 'Tempere o frango e os legumes, coloque na AirFryer a 200°C por 22-25 min virando na metade.', tip: 'Muito mais suculento que peito de frango e quase sem sujeira!' },
  { id: 'pao-ovo-minas', title: 'Pão Integral com Ovo Mexido & Mamão', tags: ['cafe'], time: '7 min', macros: '~330 kcal • 18g prot', ingredients: ['2 fatias de pão integral (ou francês sem miolo)', '2 ovos mexidos cremosos', '1 fatia de mamão ou 1 banana'], steps: 'Faça os ovos mexidos em fogo baixo para ficarem cremosos e sirva com o pão tostado e a fruta.', tip: 'Simples, fácil de manter todos os dias sem enjoo!' }
];

const BR_GEN = {
  proteins: [
    { key: 'frango', name: 'Peito de frango grelhado (150g)', prot: 36, kcal: 190 },
    { key: 'frango', name: 'Sobrecoxa assada sem pele (150g)', prot: 32, kcal: 230 },
    { key: 'frango', name: 'Frango desfiado cremoso com ricota (150g)', prot: 38, kcal: 215 },
    { key: 'carne', name: 'Patinho moído refogado (150g)', prot: 34, kcal: 210 },
    { key: 'carne', name: 'Carne de panela magra desfiada (150g)', prot: 35, kcal: 220 },
    { key: 'ovo', name: 'Omelete de 3 ovos com ervas e queijo minas', prot: 24, kcal: 250 },
    { key: 'ovo', name: 'Ovos mexidos cremosos com tomate (3 ovos)', prot: 21, kcal: 220 },
    { key: 'peixe', name: 'Atum em água escorrido (1 lata)', prot: 28, kcal: 140 },
    { key: 'peixe', name: 'Filé de tilápia grelhado no limão (160g)', prot: 34, kcal: 170 }
  ],
  carbs: [
    { name: 'Arroz + feijão carioca (porção moderada)', prot: 6, kcal: 190 },
    { name: 'Batata-doce cozida (140g)', prot: 2, kcal: 125 },
    { name: 'Mandioca / aipim cozido (120g)', prot: 1, kcal: 150 },
    { name: 'Cuscuz de milho hidratado (120g)', prot: 3, kcal: 140 },
    { name: 'Purê leve de abóbora cabotiá (150g)', prot: 2, kcal: 95 },
    { name: 'Macarrão integral ao alho e óleo leve (100g)', prot: 5, kcal: 165 }
  ],
  veggies: ['Couve refogada no alho + tomate', 'Brócolis no vapor + cenoura ralada', 'Abobrinha grelhada + salada de alface', 'Salada de pepino, tomate e cebola roxa', 'Chuchu e cenoura cozidos com cheiro-verde', 'Mix de folhas verdes + beterraba ralada'],
  seasonings: ['limão, alho e páprica defumada', 'açafrão, pimenta-do-reino e cheiro-verde', 'orégano, alho dourado e um fio de azeite', 'cominho, cebola picada e salsinha fresca']
};

export function generateBrazilianRecipe(proteinFilter = 'any') {
  const pool = proteinFilter && proteinFilter !== 'any' ? BR_GEN.proteins.filter((x) => x.key === proteinFilter) : BR_GEN.proteins;
  const p = pool[Math.floor(Math.random() * pool.length)] || BR_GEN.proteins[0];
  const c = BR_GEN.carbs[Math.floor(Math.random() * BR_GEN.carbs.length)];
  const v = BR_GEN.veggies[Math.floor(Math.random() * BR_GEN.veggies.length)];
  const s = BR_GEN.seasonings[Math.floor(Math.random() * BR_GEN.seasonings.length)];
  const kcal = p.kcal + c.kcal + 45;
  const prot = p.prot + c.prot + 2;
  return {
    id: `gen-${Date.now()}`,
    title: `Prato Fit BR: ${p.name.split('(')[0].trim()}`,
    time: '15-20 min',
    macros: `~${kcal} kcal • ${prot}g prot`,
    ingredients: [p.name, c.name, v, `Tempero: ${s}`],
    steps: `Prepare a proteína temperada com ${s}. Monte o prato com ${c.name.toLowerCase()} e complete metade do prato com ${v.toLowerCase()}.`,
    tip: 'Combinação equilibrada com ingredientes fáceis de achar em qualquer mercado do Brasil!'
  };
}

export const MOTIVATIONAL_TIPS = [
  'Estudos apontam cerca de 66 dias para consolidar um hábito! Cada dia conta mais que perfeição.',
  'Use o Combo de Treinos na sua única sessão diária para registrar Musculação + Cardio + Alongamento juntos!',
  'Pesar 1x por semana em dia fixo evita ansiedade com oscilações normais de água no corpo.',
  'Deixe uma garrafa de água sempre ao seu lado: manter o Streak de Água desbloqueia molduras raras!',
  'Arroz, feijão, frango, ovo, cuscuz e frutas: comer bem no Brasil não precisa ser caro nem complicado!'
];

/**
 * Calcula o estado visual/animado do herói com base em hidratação, treino hoje e dias inativos.
 * Retorna: { id, label, shortLabel, css, tapMsg }
 */
export function getHeroMoodState(state) {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const waterGoal = Math.max(1, state?.waterGoalMl || 2000);
  const waterMl = state?.waterTodayMl || 0;
  const waterRatio = waterMl / waterGoal;

  const history = Array.isArray(state?.workouts) ? state.workouts : (Array.isArray(state?.workoutHistory) ? state.workoutHistory : []);
  const trainedToday = history.some((w) => w.date === todayStr);

  let daysSinceWorkout = 99;
  if (trainedToday) {
    daysSinceWorkout = 0;
  } else if (history.length > 0) {
    const latestDate = history.reduce((max, w) => (w.date > max ? w.date : max), '');
    if (latestDate) {
      const [y, m, d] = latestDate.split('-').map(Number);
      const lastMs = new Date(y, (m || 1) - 1, d || 1).getTime();
      const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      daysSinceWorkout = Math.max(0, Math.round((todayMs - lastMs) / 86400000));
    }
  }

  // 1. Modo Pico: treinou hoje E bateu 100% da meta de água
  if (trainedToday && waterRatio >= 1) {
    return {
      id: 'supercharged',
      iconKey: 'moodSuper',
      label: 'Imparável',
      shortLabel: 'Modo Pico',
      css: 'mood-supercharged',
      tapMsg: 'Energia no máximo! Nada para esse herói hoje!'
    };
  }
  // 2. Desidratado / Acabado: menos de 25% da meta de água (sem ter treinado, ou zerado)
  if (waterRatio < 0.25) {
    return {
      id: 'dehydrated',
      iconKey: 'moodDehydrated',
      label: 'Com sede',
      shortLabel: 'Sem água',
      css: 'mood-dehydrated',
      tapMsg: 'Estou seco... bebe uma água pra eu recuperar as forças!'
    };
  }
  // 3. Aquecido / Em forma: treinou hoje OU está bem hidratado (>=75%) e treinou recentemente
  if (trainedToday || (waterRatio >= 0.75 && daysSinceWorkout <= 2)) {
    return {
      id: 'pumped',
      iconKey: 'moodPumped',
      label: trainedToday ? 'Em forma' : 'Bem hidratado',
      shortLabel: trainedToday ? 'Ativo' : 'Disposto',
      css: 'mood-pumped',
      tapMsg: trainedToday ? 'Treino pago! Pronto pras masmorras!' : 'Hidratado e disposto!'
    };
  }
  // 4. Enferrujado / Pouco ativo: 3+ dias sem treinar (ou nenhum treino registrado)
  if (daysSinceWorkout >= 3) {
    const suffix = daysSinceWorkout < 90 ? ` (${daysSinceWorkout}d)` : '';
    return {
      id: 'sluggish',
      iconKey: 'moodSluggish',
      label: `Enferrujado${suffix}`,
      shortLabel: 'Pouco ativo',
      css: 'mood-sluggish',
      tapMsg: 'Estou meio enferrujado... bora fazer um treino hoje?'
    };
  }
  // 5. Normal / Pronto
  return {
    id: 'normal',
    iconKey: 'moodNormal',
    label: 'Pronto',
    shortLabel: 'Pronto',
    css: 'mood-normal',
    tapMsg: ''
  };
}
