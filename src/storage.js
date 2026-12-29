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
    royalGroupBossesDefeated: 0,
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
    royalGroup: {
      code: '',
      groupName: '',
      playerId: '',
      startWeight: 90,
      currentWeight: 90,
      goalLossKg: 6,
      startDate: today,
      deadlineDate: null,
      groupDeadlineDate: null,
      destinyPoints: 0,
      weighInDay: 1,
      lastWeighInWeek: null,
      weighIns: [],
      rewardClaimedSeason: 0,
      cachedMemberCount: 0,
      cachedBarrierPct: 100
    },
    royalGroups: [],
    activeRoyalGroupCode: '',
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
      royalGroup: { ...def.royalGroup, ...(parsed.royalGroup || {}) },
      royalGroups: Array.isArray(parsed.royalGroups) ? parsed.royalGroups : [],
      activeRoyalGroupCode: parsed.activeRoyalGroupCode || '',
      dailyQuests: { ...def.dailyQuests, ...(parsed.dailyQuests || {}) },
      dungeonProgress: { ...def.dungeonProgress, ...(parsed.dungeonProgress || {}) },
      notifications: { ...def.notifications, ...(parsed.notifications || {}) }
    };
    if (merged.royalGroups.length === 0 && merged.royalGroup?.code) {
      merged.royalGroups = [{ ...merged.royalGroup }];
      merged.activeRoyalGroupCode = merged.royalGroup.code;
    }
    if (merged.royalGroups.length > 0 && !merged.activeRoyalGroupCode) {
      merged.activeRoyalGroupCode = merged.royalGroups[0].code;
    }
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
