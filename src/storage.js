const STORAGE_KEY = 'fitquest_32bit_save_v2';

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekKey(dateObj = new Date()) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const dayNum = d.getDay() || 7;
  d.setDate(d.getDate() + 4 - dayNum);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createDefaultState() {
  const today = getTodayKey();
  return {
    onboardingDone: false,
    name: 'Herói',
    level: 1,
    xp: 0,
    gold: 40,
    energy: 2,
    stagesPlayedToday: 0,
    combosCompleted: 0,
    bossesDefeated: 0,
    royalBossesDefeated: 0,
    stats: { str: 5, end: 5, vit: 5, agi: 5 },
    potions: 1,
    custom: { gender: 'masc', skin: 'clara', hair: 'castanho', outfit: 'azul', terrain: 'academia', frame: 'padrao' },
    ownedItems: [],
    equipped: { armor: null, weapon: null, amulet: null },
    forgeLevels: { armor: 0, weapon: 0, amulet: 0 },
    weeklyGoal: 4,
    streakWeeks: 0,
    lastStreakWeek: null,
    lastActiveDate: today,
    waterTodayMl: 0,
    waterGoalMl: 2000,
    waterXpGivenSteps: 0,
    waterMilestonesClaimed: [],
    waterMorningBonusDate: null,
    lastWaterTs: null,
    lastWorkoutTs: null,
    waterGoalDays: [],
    cloudCode: '',
    lastCloudSync: null,
    persona: {
      active: false,
      season: 1,
      heightCm: 175,
      startWeight: 90,
      currentWeight: 90,
      goalLossKg: 6,
      startDate: today,
      deadlineDate: null,
      destinyPoints: 0,
      weighInDay: 1,
      lastWeighInWeek: null,
      weighIns: [],
      bossDefeated: false
    },
    dailyQuests: { workout: false, water: false, recipe: false, battle: false },
    recipesMadeToday: [],
    recipesTotalCount: 0,
    workouts: [],
    dungeonProgress: { floresta: 1, caverna: 0, cripta: 0, vulcao: 0, cidadela: 0, abismo: 0, olimpo: 0, infinita: 0 },
    selectedDungeonId: 'floresta',
    notifications: {
      enabled: false,
      waterIntervalMin: 60,
      workoutTime: '18:00',
      lastWorkoutNotifDate: null
    }
  };
}

export function applyDailyRollover(state) {
  const today = getTodayKey();
  if (state.lastActiveDate !== today) {
    state.waterTodayMl = 0;
    state.waterXpGivenSteps = 0;
    state.waterMilestonesClaimed = [];
    state.stagesPlayedToday = 0;
    state.recipesMadeToday = [];
    state.dailyQuests = { workout: false, water: false, recipe: false, battle: false };
    state.lastActiveDate = today;
  }
  return state;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const def = createDefaultState();
    const merged = {
      ...def,
      ...parsed,
      stats: { ...def.stats, ...(parsed.stats || {}) },
      custom: { ...def.custom, ...(parsed.custom || {}) },
      equipped: { ...def.equipped, ...(parsed.equipped || {}) },
      forgeLevels: { ...def.forgeLevels, ...(parsed.forgeLevels || {}) },
      persona: { ...def.persona, ...(parsed.persona || {}) },
      dailyQuests: { ...def.dailyQuests, ...(parsed.dailyQuests || {}) },
      dungeonProgress: { ...def.dungeonProgress, ...(parsed.dungeonProgress || {}) },
      notifications: { ...def.notifications, ...(parsed.notifications || {}) }
    };
    return applyDailyRollover(merged);
  } catch {
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    state._savedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('hq-saved'));
  } catch (err) {
    console.error('Erro ao salvar estado:', err);
  }
}

export function resetState() {
  const fresh = createDefaultState();
  try {
    const old = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (old?.cloudCode) fresh.cloudCode = old.cloudCode;
  } catch {}
  saveState(fresh);
  return fresh;
}

/**
 * Merge seguro contra conflito entre save local e save da nuvem (ou widget offline).
 * Preserva água, treinos, progresso de masmorras, conquistas e itens sem sobrescrever ganhos mais novos!
 */
export function mergeStates(localRaw, remoteRaw) {
  const def = createDefaultState();
  const a = applyDailyRollover({ ...def, ...(localRaw || {}) });
  const b = applyDailyRollover({ ...def, ...(remoteRaw || {}) });
  const aTs = Number(a._savedAt) || 0;
  const bTs = Number(b._savedAt) || 0;
  const newer = bTs >= aTs ? b : a;
  const older = bTs >= aTs ? a : b;
  const today = getTodayKey();

  // Union workouts by unique signature (id or date+name+minutes)
  const wMap = new Map();
  for (const w of [...(older.workouts || []), ...(newer.workouts || [])]) {
    if (!w || !w.date) continue;
    const key = w.id ? `id:${w.id}` : `${w.date}|${w.name}|${w.minutes}`;
    const existing = wMap.get(key);
    if (!existing || (w.xp || 0) >= (existing.xp || 0)) wMap.set(key, w);
  }
  const mergedWorkouts = Array.from(wMap.values())
    .sort((x, y) => (y.date || '').localeCompare(x.date || '') || (Number(y.id) || 0) - (Number(x.id) || 0))
    .slice(0, 365);

  // Union water days & milestones; keep max water for today
  const sameDay = a.lastActiveDate === today && b.lastActiveDate === today;
  const waterTodayMl = sameDay
    ? Math.max(Number(a.waterTodayMl) || 0, Number(b.waterTodayMl) || 0)
    : Number(newer.waterTodayMl) || 0;
  const waterMilestonesClaimed = Array.from(new Set([
    ...(sameDay ? (a.waterMilestonesClaimed || []) : []),
    ...(sameDay ? (b.waterMilestonesClaimed || []) : []),
    ...(newer.waterMilestonesClaimed || [])
  ]));
  const waterGoalDays = Array.from(new Set([...(a.waterGoalDays || []), ...(b.waterGoalDays || [])])).sort();

  // Dungeon progress: keep max stage per dungeon
  const dungeonProgress = { ...def.dungeonProgress };
  for (const k of new Set([...Object.keys(def.dungeonProgress), ...Object.keys(a.dungeonProgress || {}), ...Object.keys(b.dungeonProgress || {})])) {
    dungeonProgress[k] = Math.max(Number(a.dungeonProgress?.[k]) || 0, Number(b.dungeonProgress?.[k]) || 0);
  }

  // Forge levels: keep max per slot
  const forgeLevels = {
    armor: Math.max(Number(a.forgeLevels?.armor) || 0, Number(b.forgeLevels?.armor) || 0),
    weapon: Math.max(Number(a.forgeLevels?.weapon) || 0, Number(b.forgeLevels?.weapon) || 0),
    amulet: Math.max(Number(a.forgeLevels?.amulet) || 0, Number(b.forgeLevels?.amulet) || 0)
  };

  // Level & XP: highest progression wins
  const aLv = Number(a.level) || 1;
  const bLv = Number(b.level) || 1;
  const level = Math.max(aLv, bLv);
  const xp = aLv === bLv ? Math.max(Number(a.xp) || 0, Number(b.xp) || 0) : (bLv > aLv ? Number(b.xp) || 0 : Number(a.xp) || 0);

  // Owned items union
  const ownedItems = Array.from(new Set([...(a.ownedItems || []), ...(b.ownedItems || [])]));

  // Persona / Modo Royal: keep active/richer history, preferring newer weigh-ins
  const pA = a.persona || def.persona;
  const pB = b.persona || def.persona;
  const wInsMap = new Map();
  for (const wi of [...(pA.weighIns || []), ...(pB.weighIns || [])]) {
    if (wi && wi.date) wInsMap.set(`${wi.date}|${wi.week}`, wi);
  }
  const mergedPersona = {
    ...def.persona,
    ...(newer.persona || {}),
    destinyPoints: Math.max(Number(pA.destinyPoints) || 0, Number(pB.destinyPoints) || 0),
    bossDefeated: Boolean(pA.bossDefeated || pB.bossDefeated),
    weighIns: Array.from(wInsMap.values()).sort((x, y) => (y.date || '').localeCompare(x.date || ''))
  };

  // Daily quests: union true flags for today
  const dailyQuests = {
    workout: Boolean((a.dailyQuests?.workout) || (b.dailyQuests?.workout)),
    water: Boolean((a.dailyQuests?.water) || (b.dailyQuests?.water)),
    recipe: Boolean((a.dailyQuests?.recipe) || (b.dailyQuests?.recipe)),
    battle: Boolean((a.dailyQuests?.battle) || (b.dailyQuests?.battle))
  };

  return applyDailyRollover({
    ...def,
    ...newer,
    level,
    xp,
    gold: Math.max(Number(a.gold) || 0, Number(b.gold) || 0),
    potions: Math.max(Number(a.potions) || 0, Number(b.potions) || 0),
    energy: Math.max(Number(a.energy) || 0, Number(b.energy) || 0),
    stagesPlayedToday: sameDay ? Math.max(Number(a.stagesPlayedToday) || 0, Number(b.stagesPlayedToday) || 0) : (Number(newer.stagesPlayedToday) || 0),
    combosCompleted: Math.max(Number(a.combosCompleted) || 0, Number(b.combosCompleted) || 0),
    bossesDefeated: Math.max(Number(a.bossesDefeated) || 0, Number(b.bossesDefeated) || 0),
    royalBossesDefeated: Math.max(Number(a.royalBossesDefeated) || 0, Number(b.royalBossesDefeated) || 0),
    recipesTotalCount: Math.max(Number(a.recipesTotalCount) || 0, Number(b.recipesTotalCount) || 0),
    recipesMadeToday: Array.from(new Set([...(sameDay ? (a.recipesMadeToday || []) : []), ...(sameDay ? (b.recipesMadeToday || []) : [])])),
    stats: {
      str: Math.max(Number(a.stats?.str) || 5, Number(b.stats?.str) || 5),
      end: Math.max(Number(a.stats?.end) || 5, Number(b.stats?.end) || 5),
      vit: Math.max(Number(a.stats?.vit) || 5, Number(b.stats?.vit) || 5),
      agi: Math.max(Number(a.stats?.agi) || 5, Number(b.stats?.agi) || 5)
    },
    custom: { ...def.custom, ...(older.custom || {}), ...(newer.custom || {}) },
    equipped: { ...def.equipped, ...(older.equipped || {}), ...(newer.equipped || {}) },
    ownedItems,
    forgeLevels,
    dungeonProgress,
    workouts: mergedWorkouts,
    waterTodayMl,
    waterMilestonesClaimed,
    waterGoalDays,
    lastWaterTs: Math.max(Number(a.lastWaterTs) || 0, Number(b.lastWaterTs) || 0) || null,
    lastWorkoutTs: Math.max(Number(a.lastWorkoutTs) || 0, Number(b.lastWorkoutTs) || 0) || null,
    streakWeeks: Math.max(Number(a.streakWeeks) || 0, Number(b.streakWeeks) || 0),
    persona: mergedPersona,
    dailyQuests,
    cloudCode: newer.cloudCode || older.cloudCode || '',
    _savedAt: Date.now()
  });
}
