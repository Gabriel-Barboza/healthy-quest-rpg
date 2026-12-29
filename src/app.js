import {
  WORKOUT_TYPES,
  WEEKDAYS_PT,
  isBefore1230,
  getWaterStreak,
  calcWorkoutReward,
  calcSessionWorkoutReward,
  WATER_MILESTONES,
  HERO_TERRAINS,
  HERO_FRAMES,
  ACHIEVEMENTS,
  isAchievementUnlocked,
  HERO_TIERS,
  STAT_LABELS,
  MAX_ENERGY,
  MAX_DAILY_STAGES,
  getStreakBonusMult,
  getHeroTier,
  xpNeededForLevel,
  DUNGEONS,
  getDungeonStageEnemy,
  SHOP_ITEMS,
  getForgeCost,
  getForgeBonus,
  calcPersonaPlan,
  RECIPES,
  generateBrazilianRecipe,
  MOTIVATIONAL_TIPS,
  getHeroMoodState
} from './data.js';
import { HERO_CUSTOM_OPTIONS, drawHeroSprite, drawTerrainScene, drawMobSprite, drawItemSprite, drawArchipelagoMap } from './sprites.js';
import { loadState, saveState, resetState, getTodayKey, getWeekKey } from './storage.js';
import { pxIcon, hydratePixelIcons } from './icons.js';
import { initGroupRoyal, renderGroupRoyal, syncGroupProgressSilent, syncGroupWeighInFromSolo } from './group-royal.js';
import {
  getNotifPermission,
  requestNotifPermission,
  sendNotification,
  buildTestNotification,
  setupReminderTimers,
  downloadAndroidCalendarAlarms
} from './notifications.js';
import {
  unlockAudio,
  getAudioPrefs,
  setAudioPrefs,
  setBgmMode,
  playHeroAttack,
  playSpecialAttack,
  playHeroHurt,
  playMobSound,
  playHeal,
  playVictory,
  playDefeat,
  playLevelUp,
  playWater,
  playWorkout,
  playJump
} from './audio.js';

let state = loadState();
let selectedWorkoutType = WORKOUT_TYPES[0].id;
let selectedDuration = 30;
let sessionEntries = [];
let selectedRecipeCat = 'todas';
let selectedShopCat = 'all';
let activeHeroPanel = 'quests';
let generatedRecipe = null;
let deferredInstallPrompt = null;
let calViewYear = new Date().getFullYear();
let calViewMonth = new Date().getMonth();
let onboardingStep = 0;
let lastVictoryKind = null;
let spriteAnimFrame = 0;
const personaBoss = { hp: 1500, maxHp: 1500, busy: false };
const STAT_ICONS = { str: 'str', end: 'end', vit: 'vit', agi: 'agi' };

function haptic(pattern = 18) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {}
}

function spawnPixelBurst(targetEl, color = '#facc15', count = 8) {
  if (!targetEl) return;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = targetEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'px-particle';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const dist = 22 + Math.random() * 28;
      p.style.left = `${cx - 3}px`;
      p.style.top = `${cy - 3}px`;
      p.style.background = i % 3 === 0 ? '#fef9c3' : color;
      p.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
      p.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist - 10)}px`);
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 560);
    }
  } catch {}
}

function toastCategory(msg) {
  const s = String(msg || '');
  if (s.includes('ml') || s.includes('ÁGUA') || s.includes('água')) return 'water';
  if (s.includes('Híbrido') || s.includes('adicionado ao')) return 'combo';
  if (s.includes('Treino') || s.includes('Sessão')) return 'workout';
  if (s.includes('Nuvem') || s.includes('nuvem') || s.includes('Backup')) return 'sync';
  if (s.includes('Forja') || s.includes('equipou') || s.includes('comprou')) return 'shop';
  return 'gen:' + s.slice(0, 18);
}

const _toastTimers = new Map();

const ONBOARDING_STEPS = [
  { icon: 'hero', title: 'Bem-vindo ao Healthy Quest RPG!', desc: 'Aqui o seu Herói 32-Bit evolui em 12 estágios enquanto VOCÊ cria uma rotina sólida de 66 dias! Treinar, beber água e comer bem fortalecem seu personagem e desbloqueiam cenários e molduras.' },
  { icon: 'royal', title: '1º Passo: Modo Royal', desc: 'Na aba Royal (2ª aba), informe seu peso, altura, meta de kg, prazo e escolha o DIA FIXO DA SEMANA para se pesar (1x por semana). Isso libera o Arquipélago de 7 ilhas!' },
  { icon: 'workouts', title: '1 Sessão Diária + Treino Híbrido', desc: 'Use + ADICIONAR para combinar Musculação, Cardio, HIIT e Alongamento na sua única sessão diária! Sua meta semanal protege sua sequência nos dias de descanso.' },
  { icon: 'health', title: 'Copo de Água & Streak Hídrico', desc: 'Encha seu copo gigante de água até 100% da meta para ganhar recompensas em 25%, 50%, 75% e 100% (além do bônus matinal antes das 12:30). Mantenha seu Streak de Água!' },
  { icon: 'battle', title: '7 Ilhas, 20 Conquistas & Nuvem', desc: 'São 7 masmorras (140 fases = 70 dias no mínimo!) + Torre Infinita ∞. Complete 20 conquistas para ganhar Cenários Pixel-Art e Molduras Ornamentadas, e salve tudo na nuvem em Config!' }
];

const battle = { viewMode: 'map', dungeonId: state.selectedDungeonId || 'floresta', stage: 1, enemy: null, heroHp: 100, heroMaxHp: 100, enemyHp: 65, enemyMaxHp: 65, specialCharge: 0, inCombat: false, busy: false };
const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function showToast(message, isWarn = false) {
  const container = $('toast-container');
  if (!container) return;
  const key = toastCategory(message);
  // Deduplica: se já existe toast da mesma categoria, atualiza no lugar em vez de empilhar!
  const existing = Array.from(container.children).find((c) => c.dataset.toastKey === key || c.textContent === message);
  if (existing) {
    existing.textContent = message;
    existing.className = `toast${isWarn ? ' warn' : ''}`;
    void existing.offsetWidth;
    existing.classList.add('toast-bump');
    if (_toastTimers.has(existing)) clearTimeout(_toastTimers.get(existing));
    _toastTimers.set(existing, setTimeout(() => { existing.remove(); _toastTimers.delete(existing); }, 2800));
    return;
  }
  // Máximo de 2 toasts visíveis ao mesmo tempo
  while (container.children.length >= 2) {
    const oldest = container.firstElementChild;
    if (_toastTimers.has(oldest)) { clearTimeout(_toastTimers.get(oldest)); _toastTimers.delete(oldest); }
    oldest.remove();
  }
  const el = document.createElement('div');
  el.className = `toast${isWarn ? ' warn' : ''}`;
  el.dataset.toastKey = key;
  el.textContent = message;
  container.appendChild(el);
  _toastTimers.set(el, setTimeout(() => { el.remove(); _toastTimers.delete(el); }, 3000));
}

function hasTrainedToday() {
  const today = getTodayKey();
  return (state.workouts || []).some((w) => w.date === today);
}

function getNextWeighInInfo(p) {
  const targetDay = typeof p?.weighInDay === 'number' ? p.weighInDay : 1;
  const todayDay = new Date().getDay();
  const curWeek = getWeekKey(new Date());
  const alreadyThisWeek = p?.lastWeighInWeek === curWeek;
  const daysUntil = (targetDay - todayDay + 7) % 7;
  return {
    dayName: WEEKDAYS_PT[targetDay] || 'Segunda-feira',
    isTargetDay: todayDay === targetDay,
    alreadyThisWeek,
    daysUntil,
    canLog: !alreadyThisWeek && todayDay === targetDay
  };
}

function getUniqueWorkoutDaysThisWeek() {
  const curWeek = getWeekKey(new Date());
  const days = new Set();
  for (const w of state.workouts) {
    if (!w.date) continue;
    const [y, m, d] = w.date.split('-').map(Number);
    if (getWeekKey(new Date(y, m - 1, d)) === curWeek) days.add(w.date);
  }
  return days.size;
}

function checkWeeklyStreak() {
  const curWeek = getWeekKey(new Date());
  const daysThisWeek = getUniqueWorkoutDaysThisWeek();
  if (daysThisWeek >= state.weeklyGoal && state.lastStreakWeek !== curWeek) {
    state.streakWeeks += 1;
    state.lastStreakWeek = curWeek;
    showToast(`META SEMANAL BATIDA! Sequência: ${state.streakWeeks} semana(s)! (+${Math.min(50, state.streakWeeks * 5)}% XP/Ouro!)`);
  }
}

function addEnergy(amount) {
  if (amount <= 0) return 0;
  const before = state.energy;
  state.energy = Math.min(MAX_ENERGY, state.energy + amount);
  return state.energy - before;
}

function getEquippedGear() {
  const armor = SHOP_ITEMS.find((i) => i.id === state.equipped.armor) || null;
  const weapon = SHOP_ITEMS.find((i) => i.id === state.equipped.weapon) || null;
  const amulet = SHOP_ITEMS.find((i) => i.id === state.equipped.amulet) || null;
  return { armor, weapon, amulet };
}

function getHydrationStatus() {
  const ratio = state.waterTodayMl / Math.max(1, state.waterGoalMl);
  if (ratio >= 1) return { iconKey: 'health', label: 'Hidratado (+15% ATK)', atkMult: 1.15, css: 'water' };
  if (ratio >= 0.5) return { iconKey: 'health', label: 'Bem hidratado (+5% ATK)', atkMult: 1.05, css: 'water' };
  if (ratio >= 0.25) return { iconKey: 'potion', label: 'Beba mais água', atkMult: 1.0, css: '' };
  return { iconKey: 'moodDehydrated', label: 'Desidratado (-10% ATK)', atkMult: 0.9, css: 'debuff' };
}

function getHeroCombatStats() {
  const { str, end, vit, agi } = state.stats;
  const { armor, weapon, amulet } = getEquippedGear();
  const hydration = getHydrationStatus();
  const fArm = getForgeBonus('armor', state.forgeLevels?.armor || 0);
  const fWpn = getForgeBonus('weapon', state.forgeLevels?.weapon || 0);
  const fAmu = getForgeBonus('amulet', state.forgeLevels?.amulet || 0);
  const bonusHp = (armor?.hpBonus || 0) + (amulet?.hpBonus || 0) + fArm.hp + fAmu.hp;
  const bonusAtk = (weapon?.atkBonus || 0) + (amulet?.atkBonus || 0) + fWpn.atk + fAmu.atk;
  const bonusDef = (armor?.defBonus || 0) + (amulet?.defBonus || 0) + fArm.def + fAmu.def;
  const maxHp = 85 + vit * 8 + state.level * 12 + bonusHp;
  const baseAtk = 10 + str * 2.2 + agi * 0.7 + state.level * 2 + bonusAtk;
  const atk = Math.round(baseAtk * hydration.atkMult);
  const def = Math.round(2 + end * 1.1 + state.level * 0.6 + bonusDef);
  const critChance = Math.min(0.55, 0.08 + agi * 0.01 + (amulet?.critBonus || 0));
  const stagesCleared = Object.values(state.dungeonProgress).reduce((a, b) => a + Math.max(0, b - 1), 0);
  const power = Math.round(str + end + vit + agi + state.level * 8 + stagesCleared * 2 + bonusDef + bonusAtk);
  return { maxHp, atk, def, critChance, power, hydration, armor, weapon, amulet };
}

function getHeroSpriteOptions(frameOverride = null) {
  const tier = getHeroTier(state.level);
  const { armor, weapon } = getEquippedGear();
  const mood = getHeroMoodState(state);
  return {
    tierIndex: tier.spriteTier,
    custom: state.custom,
    armorColors: armor?.colors || null,
    weaponColors: weapon?.colors || null,
    hasAura: state.streakWeeks >= 1,
    mood: mood.id,
    frame: frameOverride === null ? spriteAnimFrame : frameOverride
  };
}

function grantXpAndGold(xpAmount, goldAmount = 0, applyStreak = true) {
  const streakMult = applyStreak ? getStreakBonusMult(state.streakWeeks) : 1.0;
  const finalXp = Math.round(xpAmount * streakMult);
  const finalGold = Math.round(goldAmount * streakMult);
  state.xp += finalXp;
  state.gold += finalGold;
  let leveledUp = false;
  let levelsGained = 0;
  while (state.xp >= xpNeededForLevel(state.level)) {
    state.xp -= xpNeededForLevel(state.level);
    state.level += 1;
    levelsGained += 1;
    leveledUp = true;
    state.stats.str += 1; state.stats.end += 1; state.stats.vit += 1; state.stats.agi += 1;
  }
  saveState(state);
  if (leveledUp) {
    playLevelUp();
    const tier = getHeroTier(state.level);
    $('levelup-title').textContent = `NÍVEL ${state.level}!`;
    $('levelup-desc').textContent = `Você subiu ${levelsGained} nível(is)! +${levelsGained} em todos atributos. Classe: ${tier.title} (${tier.rank}). Confira a aba Evolução!`;
    $('levelup-modal').classList.remove('hidden');
    syncBattleMaxHp(true);
  }
  return { finalXp, finalGold };
}

function checkDailyQuest(questKey, bonusXp, label) {
  if (!state.dailyQuests[questKey]) {
    state.dailyQuests[questKey] = true;
    grantXpAndGold(bonusXp, 15);
    showToast(`Missão Diária: ${label} (+${bonusXp} XP!)`);
  }
}

function renderAll() {
  renderHud();
  renderHeroTab();
  renderWorkoutsTab();
  renderBattleTab();
  renderHealthTab();
  renderRankTab();
  renderGroupRoyal();
}

function renderHud() {
  const tier = getHeroTier(state.level);
  if ($('hud-rank-badge')) $('hud-rank-badge').textContent = tier.rank;
  if ($('hud-energy-val')) $('hud-energy-val').textContent = `${state.energy}/${MAX_ENERGY}`;
  else if ($('hud-energy')) $('hud-energy').innerHTML = `${pxIcon('energy')} ${state.energy}/${MAX_ENERGY}`;
  if ($('hud-streak-val')) $('hud-streak-val').textContent = `${state.streakWeeks}s`;
  else if ($('hud-streak')) $('hud-streak').innerHTML = `${pxIcon('streak')} ${state.streakWeeks}s`;
  if ($('hud-gold-val')) $('hud-gold-val').textContent = `${state.gold}`;
  else if ($('hud-gold')) $('hud-gold').innerHTML = `${pxIcon('gold')} ${state.gold}`;
}

function getP5ObjectiveText(plan) {
  const p = state.persona;
  if (!plan || !p?.active) return 'Trace sua meta no Modo Royal';
  if (p.bossDefeated) return 'Dragão derrotado — inicie nova meta';
  if (plan.daysLeft === 0 || plan.canChallengeBoss) return 'Derrote o Dragão do Sedentarismo';
  const wInfo = getNextWeighInInfo(p);
  if (wInfo.canLog) return 'Faça sua pesagem oficial hoje';
  if (!hasTrainedToday()) return 'Complete seu treino de hoje';
  if (state.waterTodayMl < state.waterGoalMl) return 'Bata sua meta de água hoje';
  if ((state.stagesPlayedToday || 0) < MAX_DAILY_STAGES) return 'Avance nas masmorras hoje';
  return 'Meta do dia concluída — continue firme';
}

function buildP5CountdownInner(plan) {
  const objective = getP5ObjectiveText(plan);
  let digitsHtml = '<span class="p5-digit d0 p5-word">META</span>';
  let kicker = 'Modo Royal';
  let eventTitle = 'Sem Prazo:';
  if (plan) {
    kicker = 'Dias até a';
    eventTitle = 'Batalha Final:';
    if (plan.daysLeft === 0) {
      digitsHtml = '<span class="p5-digit d0 p5-word">HOJE</span>';
    } else {
      const chars = String(plan.daysLeft).split('');
      digitsHtml = chars.map((ch, idx) => `<span class="p5-digit d${idx % 2}">${ch}</span>`).join('');
    }
  }
  return `
    <div class="p5-top">
      <div class="p5-label-col">
        <span class="p5-kicker">${kicker}</span>
        <span class="p5-event">${eventTitle}</span>
      </div>
      <div class="p5-digits">${digitsHtml}</div>
    </div>
    <div class="p5-ribbon"><span class="p5-objective">${objective}</span></div>
  `;
}

function renderHeroTab() {
  const tier = getHeroTier(state.level);
  const combat = getHeroCombatStats();
  const needed = xpNeededForLevel(state.level);
  const streakBonusPct = Math.min(50, state.streakWeeks * 5);

  $('hero-name').textContent = state.name;
  $('hero-class').textContent = tier.title;
  $('hero-level').textContent = state.level;

  const royalBanner = $('hero-royal-countdown');
  if (royalBanner) {
    const plan = calcPersonaPlan(state.persona);
    royalBanner.innerHTML = buildP5CountdownInner(plan);
    royalBanner.onclick = () => {
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'rank'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-rank'));
      $('main-content').scrollTop = 0;
    };
  }

  const mood = getHeroMoodState(state);
  const stageBox = $('hero-arena-preview');
  if (stageBox) {
    const terrain = HERO_TERRAINS.find((t) => t.id === (state.custom.terrain || 'academia')) || HERO_TERRAINS[0];
    const frame = HERO_FRAMES.find((f) => f.id === (state.custom.frame || 'padrao')) || HERO_FRAMES[0];
    stageBox.className = `hero-arena-preview frame-${frame.id} stage-${mood.css}`;
    stageBox.style.background = '';
    stageBox.style.borderColor = '';
    stageBox.style.boxShadow = '';
    drawTerrainScene($('hero-bg-canvas'), terrain.id);
    if ($('hero-frame-emblem')) $('hero-frame-emblem').innerHTML = pxIcon(frame.emblem || 'hero');
    const moodTag = $('hero-mood-tag');
    if (moodTag) {
      moodTag.innerHTML = `${pxIcon(mood.iconKey || 'moodNormal')} ${mood.label}`;
      moodTag.className = `hero-mood-tag ${mood.css}`;
    }
  }

  const heroCv = $('hero-canvas');
  if (heroCv) {
    heroCv.className = `hd-sprite pixel-sprite hero-fg-sprite ${mood.css}`;
  }
  drawHeroSprite(heroCv, getHeroSpriteOptions());

  const buffsEl = $('hero-buffs');
  buffsEl.innerHTML = '';
  const hydBadge = document.createElement('span');
  hydBadge.className = `buff-badge ${combat.hydration.css}`;
  hydBadge.innerHTML = `${pxIcon(combat.hydration.iconKey)} ${combat.hydration.label}`;
  buffsEl.appendChild(hydBadge);
  if (state.streakWeeks >= 1) {
    const sBadge = document.createElement('span');
    sBadge.className = 'buff-badge';
    sBadge.innerHTML = `${pxIcon('streak')} ${state.streakWeeks} sem (+${streakBonusPct}% XP/Ouro)`;
    buffsEl.appendChild(sBadge);
  }

  const hpCur = Math.min(battle.heroHp, combat.maxHp);
  $('hero-hp-text').textContent = `${hpCur} / ${combat.maxHp}`;
  $('hero-hp-fill').style.width = `${Math.round((hpCur / combat.maxHp) * 100)}%`;
  $('hero-xp-text').textContent = `${state.xp} / ${needed}`;
  $('hero-xp-fill').style.width = `${Math.min(100, Math.round((state.xp / needed) * 100))}%`;
  $('hero-energy-text').textContent = `${state.energy} / ${MAX_ENERGY}`;
  $('hero-energy-fill').style.width = `${Math.round((state.energy / MAX_ENERGY) * 100)}%`;
  $('hero-water-text').textContent = `${state.waterTodayMl} / ${state.waterGoalMl} ml`;
  $('hero-water-fill').style.width = `${Math.min(100, Math.round((state.waterTodayMl / state.waterGoalMl) * 100))}%`;

  $('stat-str').textContent = state.stats.str;
  $('stat-end').textContent = state.stats.end;
  $('stat-vit').textContent = state.stats.vit;
  $('stat-agi').textContent = state.stats.agi;
  if ($('hero-power')) $('hero-power').textContent = combat.power;
  if ($('hero-potions')) $('hero-potions').textContent = state.potions;
  if ($('hero-streak-bonus')) $('hero-streak-bonus').textContent = `+${streakBonusPct}%`;

  document.querySelectorAll('.subtab-btn').forEach((b) => b.classList.toggle('active', b.dataset.heropanel === activeHeroPanel));
  document.querySelectorAll('.hero-subpanel').forEach((p) => p.classList.toggle('hidden', p.id !== `heropanel-${activeHeroPanel}`));

  const daysThisWeek = getUniqueWorkoutDaysThisWeek();
  $('weekly-progress-pill').textContent = `Semana: ${daysThisWeek}/${state.weeklyGoal}`;
  const quests = [
    { key: 'workout', title: 'Fazer 1 sessão de treino hoje', reward: '+20 XP' },
    { key: 'water', title: `Bater meta de água (${state.waterGoalMl} ml)`, reward: '+25 XP' },
    { key: 'recipe', title: 'Fazer 1 receita fit', reward: '+15 XP' },
    { key: 'battle', title: 'Vencer 1 fase de Masmorra', reward: '+15 XP' }
  ];
  $('daily-quests-list').innerHTML = quests.map((q) => {
    const done = state.dailyQuests[q.key];
    return `<div class="quest-item ${done ? 'done' : ''}"><div class="quest-left"><span class="quest-check">${done ? pxIcon('check') : ''}</span><span>${q.title}</span></div><span class="quest-reward">${done ? 'FEITO!' : q.reward}</span></div>`;
  }).join('');

  if ($('daily-tip-text')) $('daily-tip-text').textContent = MOTIVATIONAL_TIPS[new Date().getDate() % MOTIVATIONAL_TIPS.length];

  renderCustomSwatches('custom-genders', HERO_CUSTOM_OPTIONS.genders, 'gender');
  renderCustomSwatches('custom-skins', HERO_CUSTOM_OPTIONS.skins, 'skin');
  renderCustomSwatches('custom-hairs', HERO_CUSTOM_OPTIONS.hairs, 'hair');
  renderCustomSwatches('custom-outfits', HERO_CUSTOM_OPTIONS.outfits, 'outfit');
  renderCosmeticSwatches('custom-terrains', HERO_TERRAINS, 'terrain');
  renderCosmeticSwatches('custom-frames', HERO_FRAMES, 'frame');

  renderShop();
  renderEvolutionPanel();
}

function renderCosmeticSwatches(containerId, list, key) {
  const el = $(containerId);
  if (!el) return;
  el.innerHTML = list.map((item) => {
    const unlocked = isAchievementUnlocked(state, item.unlockAch);
    const active = (state.custom[key] || list[0].id) === item.id;
    const icon = item.icon || item.emblem || 'xp';
    return `<button type="button" class="swatch-btn ${active ? 'active' : ''}" data-coskey="${key}" data-cosval="${item.id}" title="${escapeHtml(item.desc || '')}" ${unlocked ? '' : 'disabled style="opacity:0.45; cursor:not-allowed;"'}><span>${pxIcon(unlocked ? icon : 'lock')} ${item.label}</span></button>`;
  }).join('');
  el.querySelectorAll('.swatch-btn:not(:disabled)').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.custom[btn.dataset.coskey] = btn.dataset.cosval;
      saveState(state);
      renderHeroTab();
    });
  });
}

function renderEvolutionPanel() {
  const compareEl = $('evolution-compare');
  const timelineEl = $('evolution-timeline');
  if (!compareEl || !timelineEl) return;

  const curTier = getHeroTier(state.level);
  if ($('evo-tier-tag')) $('evo-tier-tag').textContent = `Estágio ${curTier.spriteTier + 1}/${HERO_TIERS.length}`;

  compareEl.innerHTML = '';
  const beforeCard = document.createElement('div');
  beforeCard.className = 'evo-card';
  beforeCard.innerHTML = `<span class="mob-role-pill">ANTES (NV 1)</span>`;
  const cBefore = document.createElement('canvas');
  cBefore.width = 96; cBefore.height = 96; cBefore.className = 'pixel-sprite';
  drawHeroSprite(cBefore, { tierIndex: 0, custom: state.custom, armorColors: null, weaponColors: null, hasAura: false });
  beforeCard.appendChild(cBefore);
  const bInfo = document.createElement('div');
  bInfo.innerHTML = `<strong>Novato</strong><div class="history-sub">Sem armadura</div>`;
  beforeCard.appendChild(bInfo);
  compareEl.appendChild(beforeCard);

  const nowCard = document.createElement('div');
  nowCard.className = 'evo-card current';
  nowCard.innerHTML = `<span class="mob-role-pill" style="background:#16a34a; color:#fff;">ATUAL (NV ${state.level})</span>`;
  const cNow = document.createElement('canvas');
  cNow.width = 96; cNow.height = 96; cNow.className = 'pixel-sprite';
  drawHeroSprite(cNow, getHeroSpriteOptions());
  nowCard.appendChild(cNow);
  const nInfo = document.createElement('div');
  nInfo.innerHTML = `<strong>${curTier.title}</strong><div class="history-sub">${curTier.rank}</div>`;
  nowCard.appendChild(nInfo);
  compareEl.appendChild(nowCard);

  timelineEl.innerHTML = '';
  for (const t of HERO_TIERS) {
    const unlocked = state.level >= t.minLevel;
    const isCurrent = curTier.spriteTier === t.spriteTier;
    const card = document.createElement('div');
    card.className = `evo-card ${isCurrent ? 'current' : ''} ${unlocked ? '' : 'locked'}`;
    const cv = document.createElement('canvas');
    cv.width = 72; cv.height = 72; cv.className = 'pixel-sprite';
    drawHeroSprite(cv, { tierIndex: t.spriteTier, custom: state.custom, hasAura: t.spriteTier >= 2 });
    card.appendChild(cv);
    const info = document.createElement('div');
    info.innerHTML = `<strong>${pxIcon(unlocked ? 'check' : 'lock')} Nv ${t.minLevel}</strong><div class="history-sub" style="font-size:12px;">${t.evoDesc || ''}</div>`;
    card.appendChild(info);
    timelineEl.appendChild(card);
  }
}

function renderCustomSwatches(containerId, list, key) {
  const el = $(containerId);
  if (!el) return;
  el.innerHTML = list.map((item) => `<button type="button" class="swatch-btn ${state.custom[key] === item.id ? 'active' : ''}" data-ckey="${key}" data-cval="${item.id}">${item.base ? `<span class="swatch-dot" style="background:${item.base}"></span>` : ''}<span>${item.label}</span></button>`).join('');
  el.querySelectorAll('.swatch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.custom[btn.dataset.ckey] = btn.dataset.cval;
      saveState(state);
      renderHeroTab();
      renderBattleTab();
    });
  });
}

function renderShop() {
  $('shop-gold-tag').innerHTML = `${pxIcon('gold')} ${state.gold}`;
  const list = $('shop-items-list');
  if (selectedShopCat === 'forge') {
    const maxForge = state.level * 2;
    const slots = [
      { key: 'weapon', icon: 'sword', label: 'Forja de Arma', gain: '+3 ATK por nível' },
      { key: 'armor', icon: 'hero', label: 'Forja de Armadura', gain: '+2 DEF e +16 HP por nível' },
      { key: 'amulet', icon: 'amulet', label: 'Forja de Amuleto', gain: '+2 ATK, +1 DEF e +10 HP' }
    ];
    list.innerHTML = slots.map((s) => {
      const curLv = state.forgeLevels?.[s.key] || 0;
      const cost = getForgeCost(curLv);
      const lockedByLevel = curLv >= maxForge;
      const canUpgrade = !lockedByLevel && state.gold >= cost;
      return `<div class="shop-item"><div><div><strong>${pxIcon(s.icon)} ${s.label} (+${curLv})</strong></div><div class="shop-meta">${s.gain} • Limite atual: +${maxForge}</div></div><button type="button" class="pixel-btn ${lockedByLevel ? 'btn-secondary' : 'btn-warning'}" data-forge="${s.key}" ${canUpgrade ? '' : 'disabled'}>${lockedByLevel ? `${pxIcon('lock')} TREINE` : `${pxIcon('forge')} ${pxIcon('gold')}${cost}`}</button></div>`;
    }).join('');
    list.querySelectorAll('[data-forge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.forge;
        const curLv = state.forgeLevels?.[slot] || 0;
        const cost = getForgeCost(curLv);
        if (curLv >= state.level * 2 || state.gold < cost) return;
        state.gold -= cost; state.forgeLevels[slot] = curLv + 1;
        saveState(state); syncBattleMaxHp(false); renderAll();
        showToast(`Forja evoluída para +${curLv + 1}!`);
      });
    });
    return;
  }
  const items = selectedShopCat === 'all' ? SHOP_ITEMS : SHOP_ITEMS.filter((i) => i.slot === selectedShopCat);
  const slotIcon = { armor: 'hero', weapon: 'sword', amulet: 'amulet' };
  list.innerHTML = items.map((item) => {
    const owned = state.ownedItems.includes(item.id);
    const equipped = state.equipped[item.slot] === item.id;
    const levelOk = state.level >= item.minLevel;
    const canBuy = !owned && levelOk && state.gold >= item.price;
    const btnHtml = equipped ? `<button type="button" class="pixel-btn btn-secondary" data-unequip="${item.slot}">EQUIPADO</button>`
      : owned ? `<button type="button" class="pixel-btn btn-primary" data-equip="${item.id}">EQUIPAR</button>`
      : !levelOk ? `<button type="button" class="pixel-btn btn-secondary" disabled>${pxIcon('lock')} NV ${item.minLevel}</button>`
      : `<button type="button" class="pixel-btn btn-warning" data-buy="${item.id}" ${canBuy ? '' : 'disabled'}>${pxIcon('gold')} ${item.price}</button>`;
    return `<div class="shop-item ${equipped ? 'equipped' : ''}"><div class="shop-item-left"><canvas class="shop-item-icon pixel-sprite" width="44" height="44" data-item-canvas="${item.id}"></canvas><div><div><strong>${pxIcon(slotIcon[item.slot] || 'xp')} ${item.name}</strong></div><div class="shop-meta">${item.desc} • Req: Nv ${item.minLevel}</div></div></div>${btnHtml}</div>`;
  }).join('');
  list.querySelectorAll('[data-item-canvas]').forEach((cv) => { const item = SHOP_ITEMS.find((i) => i.id === cv.dataset.itemCanvas); if (item) drawItemSprite(cv, item); });
  list.querySelectorAll('[data-buy]').forEach((btn) => { btn.addEventListener('click', () => { const item = SHOP_ITEMS.find((i) => i.id === btn.dataset.buy); if (!item || state.gold < item.price || state.level < item.minLevel) return; state.gold -= item.price; state.ownedItems.push(item.id); state.equipped[item.slot] = item.id; saveState(state); syncBattleMaxHp(false); renderAll(); showToast(`Você comprou e equipou: ${item.name}!`); }); });
  list.querySelectorAll('[data-equip]').forEach((btn) => { btn.addEventListener('click', () => { const item = SHOP_ITEMS.find((i) => i.id === btn.dataset.equip); if (!item) return; state.equipped[item.slot] = item.id; saveState(state); syncBattleMaxHp(false); renderAll(); }); });
  list.querySelectorAll('[data-unequip]').forEach((btn) => { btn.addEventListener('click', () => { state.equipped[btn.dataset.unequip] = null; saveState(state); syncBattleMaxHp(false); renderAll(); }); });
}

function renderWorkoutsTab() {
  const grid = $('workout-types-grid');
  grid.innerHTML = WORKOUT_TYPES.map((w) => `<button type="button" class="workout-type-btn ${w.id === selectedWorkoutType ? 'selected' : ''}" data-workout="${w.id}"><span>${pxIcon(w.icon)} ${w.name}</span><span class="workout-type-meta">${w.desc}</span></button>`).join('');
  grid.querySelectorAll('.workout-type-btn').forEach((btn) => { btn.addEventListener('click', () => { selectedWorkoutType = btn.dataset.workout; renderWorkoutsTab(); }); });
  $('duration-display').textContent = `${selectedDuration} min`;
  $('duration-slider').value = selectedDuration;
  document.querySelectorAll('#duration-presets .preset-btn').forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.min) === selectedDuration));

  const sessionListEl = $('session-combo-list');
  const comboPill = $('combo-count-pill');
  if (comboPill) {
    comboPill.classList.toggle('hidden', sessionEntries.length === 0);
    comboPill.textContent = `${sessionEntries.length}x`;
  }
  if (sessionListEl) {
    if (sessionEntries.length === 0) {
      sessionListEl.classList.add('hidden');
      sessionListEl.innerHTML = '';
    } else {
      sessionListEl.classList.remove('hidden');
      sessionListEl.innerHTML = sessionEntries.map((entry, idx) => {
        const wObj = WORKOUT_TYPES.find((w) => w.id === entry.typeId) || WORKOUT_TYPES[0];
        return `<div class="session-chip"><span>${idx + 1}. ${pxIcon(wObj.icon)} <strong>${wObj.name}</strong> (${entry.minutes}m)</span><button type="button" class="mini-btn" data-rem-session="${idx}" title="Remover">${pxIcon('cross')}</button></div>`;
      }).join('');
      sessionListEl.querySelectorAll('[data-rem-session]').forEach((btn) => { btn.addEventListener('click', () => { sessionEntries.splice(Number(btn.dataset.remSession), 1); renderWorkoutsTab(); }); });
    }
  }

  const trainedToday = hasTrainedToday();
  const lockBox = $('workout-daily-lock');
  if (lockBox) {
    lockBox.classList.toggle('hidden', !trainedToday);
    lockBox.innerHTML = `${pxIcon('check')} <strong>Treino de hoje já registrado!</strong> Volta amanhã.`;
  }
  if ($('btn-add-to-session')) $('btn-add-to-session').disabled = trainedToday;

  const morningNow = isBefore1230();
  const buildGainsHtml = (title, xp, gold, energy, statsObj) => {
    const chips = [
      `<span class="gain-chip is-xp">${pxIcon('xp')} +${xp} XP</span>`,
      `<span class="gain-chip">${pxIcon('gold')} +${gold} Ouro</span>`,
      `<span class="gain-chip">${pxIcon('energy')} +${energy} Energia</span>`,
      ...Object.entries(statsObj).map(([k, v]) => `<span class="gain-chip">${pxIcon(STAT_ICONS[k] || 'xp')} +${v} ${STAT_LABELS[k]}</span>`)
    ];
    return `<div class="gains-title">${title}</div><div class="gains-grid">${chips.join('')}</div>`;
  };
  if (sessionEntries.length > 0) {
    const sess = calcSessionWorkoutReward(sessionEntries, state.streakWeeks, morningNow);
    const hybridLabel = sess.comboPct > 0 ? `Híbrido ${sess.count}x (+${sess.comboPct}%)` : `Sessão (${sess.minutes}m)`;
    const hdr = `Ganhos • ${hybridLabel}${morningNow ? ' • Bônus +10%' : ''}`;
    $('workout-preview').innerHTML = buildGainsHtml(hdr, sess.xp, sess.gold, sess.energy, sess.stats);
    $('btn-complete-workout').innerHTML = trainedToday ? `${pxIcon('check')} CONCLUÍDO HOJE` : `${pxIcon('sword')} CONCLUIR (${sess.count}x) • +${sess.xp} XP`;
  } else {
    const reward = calcWorkoutReward(selectedWorkoutType, selectedDuration, state.streakWeeks, morningNow);
    const hdr = `Ganhos do Treino${morningNow ? ' • Bônus +10%' : ''}`;
    $('workout-preview').innerHTML = buildGainsHtml(hdr, reward.xp, reward.gold, reward.energy, reward.stats);
    $('btn-complete-workout').innerHTML = trainedToday ? `${pxIcon('check')} CONCLUÍDO HOJE` : `${pxIcon('sword')} CONCLUIR TREINO`;
  }
  $('btn-complete-workout').disabled = trainedToday;

  $('weekly-goal-select').value = String(state.weeklyGoal);
  const daysThisWeek = getUniqueWorkoutDaysThisWeek();
  const remaining = Math.max(0, state.weeklyGoal - daysThisWeek);
  $('weekly-goal-status').innerHTML = remaining === 0
    ? `${pxIcon('streak')} <strong>Meta da semana concluída (${daysThisWeek}/${state.weeklyGoal})!</strong> Dias de descanso agora são livres sem perder sua sequência!`
    : `${pxIcon('calendar')} Esta semana: <strong>${daysThisWeek}/${state.weeklyGoal} dias</strong> treinados. Faltam ${remaining} dia(s) para aumentar sua sequência (${state.streakWeeks} sem)!`;

  renderMonthlyCalendar();

  const today = getTodayKey();
  const todayMinutes = state.workouts.filter((w) => w.date === today).reduce((sum, w) => sum + w.minutes, 0);
  $('today-minutes-badge').textContent = `Hoje: ${todayMinutes} min`;
  const list = $('workout-history-list');
  list.innerHTML = state.workouts.length === 0
    ? `<div class="helper-text">Nenhum treino registrado ainda. Marque seu primeiro treino acima!</div>`
    : state.workouts.slice(0, 12).map((w) => {
        const wKey = w.name?.startsWith('Híbrido') ? 'sword' : (WORKOUT_TYPES.find((t) => t.id === w.typeId)?.icon || 'workouts');
        return `<div class="history-item"><div><div>${pxIcon(wKey)} <strong>${w.name}</strong> (${w.minutes} min)</div><div class="history-sub">${w.date}${w.note ? ` • ${escapeHtml(w.note)}` : ''}</div></div><span class="history-xp">+${w.xp} XP</span></div>`;
      }).join('');
}

function renderMonthlyCalendar() {
  const year = calViewYear, month = calViewMonth;
  const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  $('calendar-month-label').textContent = `${monthNames[month]} ${year}`;
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = getTodayKey();
  const trainedDates = new Set(state.workouts.map((w) => w.date));
  const waterDates = new Set(state.waterGoalDays || []);
  let html = '';
  for (let i = 0; i < firstDayOfWeek; i++) html += `<div class="cal-day empty"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const trained = trainedDates.has(key);
    const water = waterDates.has(key);
    const isToday = key === todayKey;
    const cls = trained && water ? 'both' : trained ? 'trained' : water ? 'water-only' : '';
    const icon = `${trained ? pxIcon('workouts') : ''}${water ? pxIcon('health') : ''}`;
    html += `<div class="cal-day ${cls} ${isToday ? 'today' : ''}"><span>${d}</span><span style="display:inline-flex; gap:1px; line-height:1;">${icon}</span></div>`;
  }
  $('calendar-grid').innerHTML = html;
}

function completeWorkout() {
  if (hasTrainedToday()) {
    showToast('Você já registrou sua sessão de hoje! Use o Treino Híbrido antes de concluir para somar mais treinos.', true);
    return;
  }
  const morningNow = isBefore1230();
  const noteInput = $('workout-note');
  const note = noteInput ? noteInput.value.trim() : '';
  const entriesToLog = sessionEntries.length > 0 ? [...sessionEntries] : [{ typeId: selectedWorkoutType, minutes: selectedDuration }];
  const previewSess = calcSessionWorkoutReward(entriesToLog, state.streakWeeks, morningNow);
  const isCombo = previewSess.count >= 2;
  const labelName = isCombo ? `Híbrido (${previewSess.count}x): ${previewSess.rewards.map((r) => r.type.name.split(' ')[0]).join(' + ')}` : previewSess.rewards[0].type.name;
  const labelIcon = isCombo ? 'sword' : previewSess.rewards[0].type.icon;
  for (const [statKey, val] of Object.entries(previewSess.stats)) state.stats[statKey] += val;
  if (isCombo) state.combosCompleted = (state.combosCompleted || 0) + 1;
  const today = getTodayKey();
  state.workouts.unshift({ id: Date.now(), date: today, typeId: entriesToLog[0].typeId, name: labelName, icon: labelIcon, minutes: previewSess.minutes, xp: previewSess.xp, note });
  if (state.workouts.length > 365) state.workouts.pop();
  sessionEntries = [];
  state.lastWorkoutTs = Date.now();
  const gainedEnergy = addEnergy(previewSess.energy);
  checkWeeklyStreak();
  const sess = calcSessionWorkoutReward(entriesToLog, state.streakWeeks, morningNow);
  state.workouts[0].xp = sess.xp;
  grantXpAndGold(sess.xp, sess.gold, false);
  const uniqueDays = new Set(state.workouts.map((w) => w.date)).size;
  if (uniqueDays >= 15 && !state.ach15Claimed) {
    state.ach15Claimed = true;
    state.gold += 150;
    showToast('Conquista 15 Dias! Bônus +150 Ouro recebido!');
  }
  checkDailyQuest('workout', 20, 'Treino do Dia');
  if (noteInput) noteInput.value = '';
  saveState(state);
  autoSyncCloud();
  syncGroupProgressSilent();
  syncBattleMaxHp(false);
  renderAll();
  showToast(morningNow ? `BÔNUS MANHÃ (+10%)! ${labelName} (${sess.minutes}m): +${sess.xp} XP e +${gainedEnergy} Energia!` : `${labelName} (${sess.minutes}m)! +${sess.xp} XP e +${gainedEnergy} Energia!`);
  playWorkout();
}

function isDungeonUnlocked(dungeonId) {
  if (dungeonId === 'floresta') return true;
  if (dungeonId === 'infinita') return (state.dungeonProgress.olimpo || 0) > 20;
  const idx = DUNGEONS.findIndex((d) => d.id === dungeonId);
  if (idx <= 0) return true;
  return (state.dungeonProgress[DUNGEONS[idx - 1].id] || 0) > 20;
}

function syncBattleMaxHp(fullHeal = false) {
  const combat = getHeroCombatStats();
  battle.heroMaxHp = combat.maxHp;
  if (fullHeal || battle.heroHp > combat.maxHp || battle.heroHp <= 0) battle.heroHp = combat.maxHp;
}

function loadDungeonStage(dungeonId, stageNum) {
  battle.dungeonId = dungeonId;
  state.selectedDungeonId = dungeonId;
  const maxReached = state.dungeonProgress[dungeonId] || 1;
  const clampedStage = dungeonId === 'infinita' ? Math.max(1, stageNum || maxReached) : Math.max(1, Math.min(20, stageNum || Math.min(20, maxReached)));
  battle.stage = clampedStage;
  battle.enemy = getDungeonStageEnemy(dungeonId, clampedStage);
  battle.enemyMaxHp = battle.enemy.hp;
  battle.enemyHp = battle.enemy.hp;
  battle.specialCharge = 0;
  battle.inCombat = false;
  battle.busy = false;
  syncBattleMaxHp(true);
  saveState(state);
  $('battle-log').textContent = `${battle.enemy.name} (${battle.enemy.role}) te aguarda! Gaste 1 Energia para iniciar a batalha.`;
  renderBattleTab();
}

function renderBattleTab() {
  syncBattleMaxHp(false);
  if (!battle.enemy) loadDungeonStage(battle.dungeonId, state.dungeonProgress[battle.dungeonId] || 1);
  $('battle-energy-pill').innerHTML = `${pxIcon('energy')} ${state.energy}/${MAX_ENERGY}`;
  if ($('battle-daily-pill')) $('battle-daily-pill').innerHTML = `${pxIcon('sword')} ${state.stagesPlayedToday || 0}/${MAX_DAILY_STAGES} hoje`;
  const royalReady = Boolean(state.persona && state.persona.active);
  if ($('map-royal-gate')) $('map-royal-gate').classList.toggle('hidden', royalReady);
  if (!royalReady) battle.viewMode = 'map';
  drawArchipelagoMap($('archipelago-canvas'));
  const mapView = $('overworld-view'), arenaView = $('dungeon-battle-view'), achCard = $('map-achievements-card');
  if (mapView && arenaView) {
    mapView.classList.toggle('hidden', battle.viewMode !== 'map');
    arenaView.classList.toggle('hidden', battle.viewMode === 'map');
    if (achCard) achCard.classList.toggle('hidden', battle.viewMode !== 'map');
  }
  renderAchievements();

  const pinsEl = $('overworld-pins');
  if (pinsEl) {
    const pinsHtml = DUNGEONS.map((d) => {
      const unlocked = royalReady && isDungeonUnlocked(d.id);
      const prog = state.dungeonProgress[d.id] || 0;
      const cleared = Math.min(20, Math.max(0, prog - 1));
      return `<button type="button" class="map-pin ${!unlocked ? 'locked' : ''} ${cleared >= 20 ? 'cleared' : ''}" style="left:${d.mapX}%; top:${d.mapY}%;" data-dungeon="${d.id}" ${!unlocked ? 'disabled' : ''}><span class="map-pin-icon">${pxIcon(unlocked ? d.icon : 'lock')}</span><span>${d.name.split(' ')[0]} ${cleared >= 20 ? pxIcon('check') : `${Math.max(1, Math.min(20, prog))}/20`}</span></button>`;
    }).join('');
    const infUnlocked = royalReady && isDungeonUnlocked('infinita');
    const infFloor = Math.max(1, state.dungeonProgress.infinita || 1);
    const infPin = `<button type="button" class="map-pin ${!infUnlocked ? 'locked' : ''}" style="left:50%; top:18%; border-color:#c084fc;" data-dungeon="infinita" ${!infUnlocked ? 'disabled' : ''}><span class="map-pin-icon">${pxIcon(infUnlocked ? 'tower' : 'lock')}</span><span>Torre ∞ ${infUnlocked ? `#${infFloor}` : ''}</span></button>`;
    pinsEl.innerHTML = pinsHtml + infPin;
    pinsEl.querySelectorAll('.map-pin:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.dungeon;
        const curProg = state.dungeonProgress[id] || 1;
        battle.viewMode = 'dungeon';
        loadDungeonStage(id, id === 'infinita' ? curProg : Math.min(20, curProg));
      });
    });
  }

  const dObj = DUNGEONS.find((d) => d.id === battle.dungeonId);
  $('battle-dungeon-title').innerHTML = dObj ? `${pxIcon(dObj.icon)} ${dObj.name}` : `${pxIcon('tower')} Torre Infinita ∞`;
  $('battle-stage-label').textContent = battle.enemy.role;
  $('battle-stage').style.background = dObj ? dObj.themeBg : 'linear-gradient(180deg, #160d2e 0%, #2a1447 65%, #241933 65%, #120b1c 100%)';
  $('battle-hero-name').textContent = state.name;
  $('battle-hero-lv').textContent = `Nv ${state.level}`;
  $('battle-hero-hp-text').textContent = `${battle.heroHp} / ${battle.heroMaxHp}`;
  const heroHpPct = `${Math.max(0, Math.round((battle.heroHp / battle.heroMaxHp) * 100))}%`;
  $('battle-hero-hp-fill').style.width = heroHpPct;
  if ($('battle-hero-hp-trail')) $('battle-hero-hp-trail').style.width = heroHpPct;
  drawHeroSprite($('battle-hero-canvas'), getHeroSpriteOptions());
  $('enemy-name').textContent = battle.enemy.name;
  $('enemy-level').textContent = `Nv ${battle.enemy.level}`;
  $('enemy-hp-text').textContent = `${battle.enemyHp} / ${battle.enemyMaxHp}`;
  const enemyHpPct = `${Math.max(0, Math.round((battle.enemyHp / battle.enemyMaxHp) * 100))}%`;
  $('enemy-hp-fill').style.width = enemyHpPct;
  if ($('enemy-hp-trail')) $('enemy-hp-trail').style.width = enemyHpPct;
  drawMobSprite($('enemy-canvas'), battle.enemy.sprite, battle.enemy.color, battle.enemy.isBoss, spriteAnimFrame);

  const startBtn = $('btn-start-stage'), prevBtn = $('btn-prev-stage'), nextBtn = $('btn-next-stage');
  const defeated = battle.enemyHp <= 0, heroDead = battle.heroHp <= 0;
  const dailyLimitReached = (state.stagesPlayedToday || 0) >= MAX_DAILY_STAGES;
  startBtn.classList.toggle('hidden', battle.inCombat && !defeated && !heroDead);
  if (dailyLimitReached) { startBtn.innerHTML = `${pxIcon('lock')} LIMITE DE ${MAX_DAILY_STAGES} FASES/DIA ATINGIDO (VOLTA AMANHÃ!)`; startBtn.disabled = true; }
  else if (state.energy <= 0) { startBtn.innerHTML = `${pxIcon('energy')} SEM ENERGIA — TREINE OU BEBA ÁGUA!`; startBtn.disabled = true; }
  else { startBtn.innerHTML = `${pxIcon('energy')} ${heroDead || defeated ? 'LUTAR NOVAMENTE' : 'ENTRAR NA FASE'} (1 Energia • ${state.stagesPlayedToday || 0}/${MAX_DAILY_STAGES} hoje)`; startBtn.disabled = false; }
  if (prevBtn) prevBtn.classList.toggle('hidden', battle.stage <= 1 || (battle.inCombat && !defeated && !heroDead));
  nextBtn.classList.toggle('hidden', !defeated);
  $('btn-attack').disabled = !battle.inCombat || battle.busy || defeated || heroDead;
  $('btn-special').innerHTML = `${pxIcon('special')} ESPECIAL (${battle.specialCharge}/3)`;
  $('btn-special').disabled = !battle.inCombat || battle.specialCharge < 3 || battle.busy || defeated || heroDead;
  $('btn-heal').innerHTML = `${pxIcon('potion')} POÇÃO (${state.potions})`;
  $('btn-heal').disabled = !battle.inCombat || state.potions <= 0 || battle.busy || battle.heroHp >= battle.heroMaxHp || heroDead;
}

function startDungeonFight() {
  if ((state.stagesPlayedToday || 0) >= MAX_DAILY_STAGES) { showToast(`Você já jogou ${MAX_DAILY_STAGES} fases hoje! Volte amanhã!`, true); return; }
  if (state.energy <= 0) { showToast('Sem Energia! Treine ou bata sua meta de água!', true); return; }
  state.energy -= 1; state.stagesPlayedToday = (state.stagesPlayedToday || 0) + 1;
  battle.inCombat = true; battle.busy = false; battle.specialCharge = 0; battle.enemyHp = battle.enemyMaxHp;
  syncBattleMaxHp(true); saveState(state);
  setBgmMode(battle.enemy?.isBoss ? 'boss' : 'battle');
  playMobSound(battle.enemy?.sprite, battle.enemy?.isBoss);
  $('battle-log').textContent = `Combate iniciado contra ${battle.enemy.name}! Ataque agora!`;
  renderAll();
}

function spawnFloatText(layerId, text, cls = '') {
  const layer = $(layerId);
  const el = document.createElement('span');
  el.className = `dmg-float ${cls}`;
  el.textContent = text;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 750);
}

function triggerShake(canvasId) {
  const el = $(canvasId);
  el.classList.remove('hit-shake'); void el.offsetWidth; el.classList.add('hit-shake');
}

function performPlayerAttack(isSpecial = false) {
  if (!battle.inCombat || battle.busy || battle.enemyHp <= 0 || battle.heroHp <= 0) return;
  battle.busy = true;
  const combat = getHeroCombatStats();
  const isCrit = Math.random() < combat.critChance;
  const mult = (isSpecial ? 2.25 : 1.0) * (isCrit ? 1.5 : 1.0);
  const rawDmg = combat.atk * mult - battle.enemy.def * 0.5;
  const dmg = Math.max(4, Math.round(rawDmg * (0.9 + Math.random() * 0.2)));
  battle.specialCharge = isSpecial ? 0 : Math.min(3, battle.specialCharge + 1);
  battle.enemyHp = Math.max(0, battle.enemyHp - dmg);
  if (isSpecial) playSpecialAttack(); else playHeroAttack(isCrit);
  haptic(isSpecial ? [24, 30, 38] : isCrit ? [22, 20, 22] : 16);
  triggerShake('enemy-canvas');
  spawnPixelBurst($('enemy-canvas'), isSpecial ? '#facc15' : isCrit ? '#fb923c' : '#f8fafc', isSpecial ? 14 : isCrit ? 10 : 7);
  spawnFloatText('enemy-float-layer', `-${dmg}${isCrit ? '!' : ''}`, isCrit || isSpecial ? 'crit' : '');

  if (battle.enemyHp <= 0) {
    battle.inCombat = false;
    const curProg = state.dungeonProgress[battle.dungeonId] || 1;
    const isFirstClear = battle.stage >= curProg;
    if (isFirstClear) {
      state.dungeonProgress[battle.dungeonId] = battle.stage + 1;
      if (battle.dungeonId !== 'infinita' && battle.stage === 20) {
        const idx = DUNGEONS.findIndex((d) => d.id === battle.dungeonId);
        if (idx >= 0 && idx < DUNGEONS.length - 1) {
          const nextId = DUNGEONS[idx + 1].id;
          if (!state.dungeonProgress[nextId]) state.dungeonProgress[nextId] = 1;
          showToast(`NOVA MASMORRA DESBLOQUEADA: ${DUNGEONS[idx + 1].name}!`);
        } else if (idx === DUNGEONS.length - 1) {
          if (!state.dungeonProgress.infinita) state.dungeonProgress.infinita = 1;
          showToast('TORRE INFINITA ∞ DESBLOQUEADA! O jogo agora não tem fim!');
        }
      }
    }
    if (battle.enemy.isBoss) state.bossesDefeated = (state.bossesDefeated || 0) + 1;
    const xpGain = isFirstClear ? battle.enemy.xp : Math.round(battle.enemy.xp * 0.5);
    const goldGain = isFirstClear ? battle.enemy.gold : Math.round(battle.enemy.gold * 0.55);
    const granted = grantXpAndGold(xpGain, goldGain);
    checkDailyQuest('battle', 15, 'Vitória na Masmorra');
    $('battle-log').textContent = `VITÓRIA! ${battle.enemy.name} derrotado! +${granted.finalXp} XP e +${granted.finalGold} Ouro!`;
    saveState(state); autoSyncCloud(); battle.busy = false; renderAll();
    setBgmMode('explore');
    playVictory(battle.enemy.isBoss ? 'boss' : 'mob');
    showVictoryModal(battle.enemy.isBoss ? 'boss' : 'mob', {
      title: battle.enemy.isBoss ? 'CHEFE DERROTADO!' : 'VITÓRIA NA FASE!',
      desc: battle.enemy.isBoss ? `Você derrubou ${battle.enemy.name} (${battle.enemy.role})! Que conquista épica!` : `${battle.enemy.name} foi derrotado com sucesso!`,
      loot: `+${granted.finalXp} XP • +${granted.finalGold} Ouro`,
      sprite: battle.enemy.sprite, color: battle.enemy.color, isBoss: battle.enemy.isBoss
    });
    return;
  }

  $('battle-log').textContent = `${isSpecial ? 'Golpe Especial!' : 'Ataque!'} Você causou ${dmg} de dano!`;
  renderBattleTab();
  setTimeout(() => {
    const enemyDmg = Math.max(2, Math.round((battle.enemy.atk - combat.def * 0.45) * (0.85 + Math.random() * 0.3)));
    battle.heroHp = Math.max(0, battle.heroHp - enemyDmg);
    playHeroHurt();
    haptic([35, 25, 35]);
    triggerShake('battle-hero-canvas');
    spawnPixelBurst($('battle-hero-canvas'), '#f87171', 7);
    spawnFloatText('hero-float-layer', `-${enemyDmg}`, 'hurt');
    if (battle.heroHp <= 0) { battle.inCombat = false; setBgmMode('explore'); playDefeat(); $('battle-log').textContent = 'Derrota! Treine na vida real para ficar mais forte e volte!'; }
    else { $('battle-log').textContent = `${battle.enemy.name} contra-atacou causando ${enemyDmg} de dano!`; }
    battle.busy = false; renderBattleTab(); renderHeroTab();
  }, 340);
}

function useHealPotion() {
  if (!battle.inCombat || state.potions <= 0 || battle.busy || battle.heroHp <= 0) return;
  state.potions -= 1;
  const healAmt = Math.round(battle.heroMaxHp * 0.45);
  battle.heroHp = Math.min(battle.heroMaxHp, battle.heroHp + healAmt);
  playHeal();
  spawnFloatText('hero-float-layer', `+${healAmt}`, 'heal');
  $('battle-log').textContent = `Poção de Água usada! +${healAmt} HP recuperado!`;
  saveState(state); renderBattleTab(); renderHeroTab();
}

function renderAchievements() {
  const listEl = $('achievements-list'), tagEl = $('ach-count-tag');
  if (!listEl) return;
  let unlockedCount = 0;
  listEl.innerHTML = ACHIEVEMENTS.map((a) => {
    const cur = Math.min(a.target, a.getVal(state));
    const unlocked = cur >= a.target;
    if (unlocked) unlockedCount += 1;
    const pct = Math.min(100, Math.round((cur / a.target) * 100));
    return `<div class="ach-item ${unlocked ? 'unlocked' : ''}"><div class="ach-top"><span>${pxIcon(a.icon)} <strong>${a.title}</strong> (${cur}/${a.target})</span><span class="ach-reward">${pxIcon(unlocked ? 'check' : 'lock')} ${a.reward}</span></div><div class="history-sub">${a.desc}</div><div class="dungeon-progress-bar"><div class="dungeon-progress-fill" style="width:${pct}%; background:${unlocked ? '#facc15' : '#4ade80'};"></div></div></div>`;
  }).join('');
  if (tagEl) tagEl.textContent = `${unlockedCount} / ${ACHIEVEMENTS.length}`;
}

function showVictoryModal(kind, opts) {
  const modal = $('victory-modal'), box = $('victory-box');
  if (!modal || !box) return;
  lastVictoryKind = kind;
  box.className = `pixel-card modal-box victory-${kind}`;
  $('victory-badge').innerHTML = kind === 'royal' ? `${pxIcon('royal')} DRAGÃO DO SEDENTARISMO DERROTADO! ${pxIcon('royal')}` : kind === 'boss' ? `${pxIcon('trophy')} CHEFE DERROTADO! ${pxIcon('trophy')}` : `${pxIcon('sword')} VITÓRIA! ${pxIcon('sword')}`;
  $('victory-title').textContent = opts.title || 'VITÓRIA!';
  $('victory-desc').textContent = opts.desc || '';
  $('victory-loot').innerHTML = `<strong>RECOMPENSA:</strong> <span class="xp-preview-highlight">${opts.loot || ''}</span>`;
  const cv = $('victory-canvas');
  if (cv) {
    if (kind === 'royal') drawHeroSprite(cv, { ...getHeroSpriteOptions(), hasAura: true });
    else drawMobSprite(cv, opts.sprite || 'slime', opts.color || '#4ade80', Boolean(opts.isBoss));
  }
  modal.classList.remove('hidden');
}

function addWater(deltaMl) {
  const prevMl = state.waterTodayMl;
  state.waterTodayMl = Math.max(0, Math.min(6000, state.waterTodayMl + deltaMl));
  state.waterMilestonesClaimed = state.waterMilestonesClaimed || [];
  if (deltaMl > 0) {
    playWater();
    haptic(14);
    spawnPixelBurst($('big-water-glass'), '#38bdf8', 7);
    state.lastWaterTs = Date.now();
    const pctNow = Math.round((state.waterTodayMl / Math.max(1, state.waterGoalMl)) * 100);
    let gainedXp = 0, gainedGold = 0, gainedPot = 0, gainedEn = 0;
    for (const m of WATER_MILESTONES) {
      if (pctNow >= m.pct && !state.waterMilestonesClaimed.includes(m.pct)) {
        state.waterMilestonesClaimed.push(m.pct);
        gainedXp += m.xp; gainedGold += m.gold; gainedPot += m.potions; gainedEn += m.energy;
      }
    }
    if (gainedXp > 0) {
      if (gainedPot > 0) state.potions += gainedPot;
      if (gainedEn > 0) addEnergy(gainedEn);
      grantXpAndGold(gainedXp, gainedGold);
      const extras = [gainedPot > 0 ? `+${gainedPot} Poção` : '', gainedEn > 0 ? `+${gainedEn} Energia` : ''].filter(Boolean).join(' ');
      showToast(`+${deltaMl} ml (${Math.min(100, pctNow)}% da meta)! +${gainedXp} XP ${extras}`);
    } else {
      showToast(`+${deltaMl} ml registrado! (${pctNow}% da meta diária)`);
    }
    if (prevMl < state.waterGoalMl && state.waterTodayMl >= state.waterGoalMl) {
      const today = getTodayKey();
      if (!state.waterGoalDays.includes(today)) state.waterGoalDays.push(today);
      checkDailyQuest('water', 25, 'Meta de Água Diária');
    }
    const today = getTodayKey();
    if (isBefore1230() && state.waterTodayMl >= state.waterGoalMl * 0.5 && state.waterMorningBonusDate !== today) {
      state.waterMorningBonusDate = today;
      state.potions += 1; addEnergy(1); grantXpAndGold(20, 10);
      showToast('BÔNUS ÁGUA MATINAL (antes 12:30)! +20 XP, +1 Poção e +1 Energia!');
    }
  }
  saveState(state); autoSyncCloud(); syncGroupProgressSilent(); renderAll();
}

function buildRecipeCardHtml(r, isGenerated = false) {
  const madeToday = state.recipesMadeToday.includes(r.id);
  return `<div class="recipe-card" style="${isGenerated ? 'border-color:#facc15; margin-bottom:10px;' : ''}"><div class="recipe-top" data-toggle="${r.id}"><div><div class="recipe-title">${isGenerated ? `${pxIcon('xp')} ` : ''}${r.title}</div><div class="recipe-macros">${pxIcon('clock')} ${r.time} • ${r.macros}</div></div><span class="muted-tag">${isGenerated ? 'Aberta' : 'Ver v'}</span></div><div id="recipe-detail-${r.id}" class="recipe-details ${isGenerated ? '' : 'hidden'}"><strong>Ingredientes:</strong><ul>${r.ingredients.map((i) => `<li>${i}</li>`).join('')}</ul><p><strong>Preparo:</strong> ${r.steps}</p><p class="history-sub">${r.tip}</p><button type="button" class="pixel-btn ${madeToday ? 'btn-secondary' : 'btn-primary'} full-width" data-make-recipe="${r.id}" ${madeToday ? 'disabled' : ''}>${madeToday ? `${pxIcon('check')} FEITA HOJE!` : `${pxIcon('plate')} FIZ ESSA RECEITA (+15 XP • +1 VIT • +1 En)`}</button></div></div>`;
}

function bindRecipeCardEvents(container) {
  container.querySelectorAll('[data-toggle]').forEach((el) => { el.addEventListener('click', () => { const detail = $(`recipe-detail-${el.dataset.toggle}`); if (detail) detail.classList.toggle('hidden'); }); });
  container.querySelectorAll('[data-make-recipe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.makeRecipe;
      if (state.recipesMadeToday.includes(id)) return;
      if (state.recipesMadeToday.length >= 2) { showToast('Limite diário de 2 receitas com bônus atingido!', true); return; }
      state.recipesMadeToday.push(id);
      state.recipesTotalCount = (state.recipesTotalCount || 0) + 1;
      state.stats.vit += 1; addEnergy(1); grantXpAndGold(15, 8);
      checkDailyQuest('recipe', 15, 'Alimentação Saudável');
      saveState(state); autoSyncCloud(); syncGroupProgressSilent(); renderAll();
      showToast('Receita BR registrada! +15 XP, +1 VIT e +1 Energia!');
    });
  });
}

function renderHealthTab() {
  $('water-goal-label').textContent = `Meta: ${state.waterGoalMl} ml`;
  $('water-goal-select').value = String(state.waterGoalMl);
  const pct = Math.min(100, Math.round((state.waterTodayMl / Math.max(1, state.waterGoalMl)) * 100));
  const remainingMl = Math.max(0, state.waterGoalMl - state.waterTodayMl);
  const goalMet = state.waterTodayMl >= state.waterGoalMl;
  $('water-today-big').textContent = `${state.waterTodayMl} / ${state.waterGoalMl} ml (${pct}%)`;
  $('health-water-fill').style.width = `${pct}%`;
  const badge = $('water-goal-badge');
  badge.innerHTML = goalMet ? `${pxIcon('check')} META BATIDA!` : `Faltam ${remainingMl} ml`;
  badge.className = `water-badge ${goalMet ? 'done' : 'pending'}`;
  $('water-status-banner').classList.toggle('goal-met', goalMet);

  const halfGoal = Math.round(state.waterGoalMl * 0.5), today = getTodayKey();
  const morningHint = $('water-morning-hint');
  if (morningHint) {
    if (state.waterMorningBonusDate === today) {
      morningHint.classList.remove('hidden');
      morningHint.innerHTML = `${pxIcon('sun')} Bônus Matinal: ${pxIcon('check')} Conquistado!`;
    } else if (isBefore1230()) {
      morningHint.classList.remove('hidden');
      morningHint.innerHTML = `${pxIcon('sun')} Bônus Matinal (50%): faltam ${Math.max(0, halfGoal - state.waterTodayMl)} ml`;
    } else {
      morningHint.classList.add('hidden');
    }
  }
  const wStreak = getWaterStreak(state.waterGoalDays, today);
  if ($('water-streak-hint')) $('water-streak-hint').innerHTML = `${pxIcon('streak')} Sequência de água: ${wStreak} dia(s) seguidos`;

  const glassFill = $('big-glass-fill');
  if (glassFill) {
    glassFill.style.height = `${pct}%`;
    $('big-glass-pct').textContent = `${pct}%`;
    $('big-glass-ml').textContent = `${state.waterTodayMl} ml`;
  }

  const genSlot = $('generated-recipe-slot');
  if (generatedRecipe) { genSlot.innerHTML = buildRecipeCardHtml(generatedRecipe, true); bindRecipeCardEvents(genSlot); }
  else { genSlot.innerHTML = ''; }
  const filtered = selectedRecipeCat === 'todas' ? RECIPES : RECIPES.filter((r) => r.tags.includes(selectedRecipeCat));
  const list = $('recipes-list');
  list.innerHTML = filtered.map((r) => buildRecipeCardHtml(r, false)).join('');
  bindRecipeCardEvents(list);
}

async function cloudSave(silent = false) {
  const code = ($('cloud-code-input')?.value || state.cloudCode || '').trim().toLowerCase();
  if (code.length < 4) { if (!silent) showToast('Digite um código pessoal com pelo menos 4 caracteres!', true); return; }
  state.cloudCode = code; saveState(state);
  try {
    const res = await fetch('/api/cloud-save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, state }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erro');
    state.lastCloudSync = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    saveState(state);
    if ($('cloud-sync-status')) $('cloud-sync-status').textContent = `Nuvem ${state.lastCloudSync} OK`;
    if ($('royal-cloud-pill')) $('royal-cloud-pill').textContent = `Nuvem ${state.lastCloudSync} OK`;
    if (!silent) showToast(`Save salvo no código "${code}"!`);
  } catch (err) { if (!silent) showToast(`Erro na nuvem: ${err.message}`, true); }
}

async function cloudLoad() {
  const code = ($('cloud-code-input')?.value || state.cloudCode || '').trim().toLowerCase();
  if (code.length < 4) { showToast('Digite seu código pessoal para restaurar!', true); return; }
  try {
    const res = await fetch(`/api/cloud-save?code=${encodeURIComponent(code)}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok || !data.state) throw new Error(data.error || 'Save não encontrado');
    state = { ...resetState(), ...data.state, cloudCode: code };
    saveState(state);
    loadDungeonStage(state.selectedDungeonId || 'floresta', state.dungeonProgress[state.selectedDungeonId || 'floresta'] || 1);
    renderAll();
    showToast(`Save trocado para o código "${code}"!`);
  } catch (err) { showToast(`Não encontrado: ${err.message}`, true); }
}

function autoSyncCloud() {
  if (state.cloudCode && state.cloudCode.length >= 4) cloudSave(true);
}

function renderRankTab() {
  const p = state.persona || {};
  if ($('persona-season-badge')) $('persona-season-badge').textContent = `Cap. ${p.season || 1}`;
  const setupEl = $('persona-setup-panel'), activeEl = $('persona-active-panel');
  if (!p.active) {
    setupEl.classList.remove('hidden'); activeEl.classList.add('hidden');
    if (!$('p-deadline').value) {
      const defEnd = new Date(Date.now() + 66 * 86400000);
      $('p-deadline').value = `${defEnd.getFullYear()}-${String(defEnd.getMonth() + 1).padStart(2, '0')}-${String(defEnd.getDate()).padStart(2, '0')}`;
    }
  } else {
    setupEl.classList.add('hidden'); activeEl.classList.remove('hidden');
    const plan = calcPersonaPlan(p);
    if (plan) {
      if ($('persona-p5-countdown')) $('persona-p5-countdown').innerHTML = buildP5CountdownInner(plan);
      if ($('persona-days-left')) $('persona-days-left').textContent = plan.daysLeft === 0 ? 'DIA FINAL!' : `FALTAM ${plan.daysLeft} DIAS`;
      if ($('persona-deadline-sub')) $('persona-deadline-sub').textContent = `PRAZO: ${p.deadlineDate} • SEMANA ${plan.currentWeek}/${plan.totalWeeks}`;
      if ($('persona-w-start')) $('persona-w-start').textContent = `${Number(p.startWeight).toFixed(1)} kg`;
      if ($('persona-w-current')) $('persona-w-current').textContent = `${Number(p.currentWeight).toFixed(1)} kg`;
      if ($('persona-w-target')) $('persona-w-target').textContent = `${plan.targetWeight} kg`;
      $('persona-weight-txt').textContent = `${plan.progressPct}% (-${plan.actualLoss} kg)`;
      $('persona-weight-fill').style.width = `${plan.progressPct}%`;
      $('persona-barrier-txt').textContent = `${plan.bossBarrierPct}% (${plan.bossBarrierPct <= 25 ? 'Vulnerável!' : 'Forte'})`;
      $('persona-barrier-fill').style.width = `${plan.bossBarrierPct}%`;
      if ($('persona-health-box')) $('persona-health-box').textContent = plan.healthStatus;
      if ($('persona-stats-banner')) $('persona-stats-banner').textContent = `IMC: ${plan.bmiCurrent} -> ${plan.bmiTarget} • Destino: ${p.destinyPoints || 0} pts`;
      $('persona-week-target').textContent = `${plan.thisWeekTarget} kg`;

      const wInfo = getNextWeighInInfo(p);
      const schedEl = $('persona-weighin-schedule');
      const logBtn = $('btn-log-weighin');
      const logInput = $('p-weighin-input');
      if (schedEl && logBtn && logInput) {
        if (wInfo.alreadyThisWeek) {
          schedEl.innerHTML = `${pxIcon('check')} Pesagem da semana concluída! Próxima: ${wInfo.dayName}`;
          logBtn.disabled = true; logBtn.innerHTML = `${pxIcon('check')} FEITA NA SEMANA`; logInput.disabled = true;
        } else if (!wInfo.isTargetDay) {
          schedEl.innerHTML = `${pxIcon('calendar')} Dia oficial: ${wInfo.dayName} (libera em ${wInfo.daysUntil} dia${wInfo.daysUntil > 1 ? 's' : ''})`;
          logBtn.disabled = true; logBtn.innerHTML = `${pxIcon('lock')} SÓ ${wInfo.dayName.split('-')[0].toUpperCase()}`; logInput.disabled = true;
        } else {
          schedEl.innerHTML = `${pxIcon('check')} Hoje é seu dia oficial de pesagem (${wInfo.dayName})!`;
          logBtn.disabled = false; logBtn.innerHTML = `${pxIcon('scale')} REGISTRAR PESO`; logInput.disabled = false;
        }
      }

      const barrierMult = 1 + (plan.bossBarrierPct / 100) * 3.5;
      const desiredMaxHp = Math.round(900 * barrierMult);
      if (personaBoss.maxHp !== desiredMaxHp) { personaBoss.maxHp = desiredMaxHp; personaBoss.hp = p.bossDefeated ? 0 : desiredMaxHp; }
      drawMobSprite($('persona-boss-canvas'), 'hydra3', plan.bossBarrierPct <= 25 ? '#c084fc' : '#b91c1c', true);
      $('persona-boss-hp-txt').textContent = `HP: ${personaBoss.hp} / ${personaBoss.maxHp}`;
      $('persona-boss-hp-fill').style.width = `${Math.max(0, Math.round((personaBoss.hp / personaBoss.maxHp) * 100))}%`;

      const atkBtn = $('btn-persona-attack');
      if (p.bossDefeated) { atkBtn.innerHTML = `${pxIcon('trophy')} SUPER BOSS DERROTADO! INICIE NOVA TEMPORADA!`; atkBtn.disabled = true; }
      else if (!plan.canChallengeBoss) { atkBtn.innerHTML = `${pxIcon('lock')} LIBERA NO DIA FINAL OU EM 85% DA META (${plan.progressPct}%)`; atkBtn.disabled = true; }
      else { atkBtn.innerHTML = plan.bossBarrierPct > 35 ? `${pxIcon('sword')} ATACAR SUPER BOSS (BARREIRA ${plan.bossBarrierPct}% — MUITO FORTE!)` : `${pxIcon('sword')} ATACAR SUPER BOSS (BARREIRA QUEBRADA!)`; atkBtn.disabled = false; }

      $('persona-weighins-list').innerHTML = (p.weighIns || []).slice(0, 8).map((w) => `<div class="history-item"><div><div>${pxIcon('scale')} <strong>${w.weight.toFixed(1)} kg</strong> (Sem. ${w.week})</div><div class="history-sub">${w.date} • ${w.hitGoal ? `${pxIcon('check')} Dentro da meta (+1 pt)` : 'Fora da meta esta semana'}</div></div><span class="history-xp">${w.hitGoal ? '+80 XP' : '0 pts'}</span></div>`).join('');
    }
  }
  if ($('cloud-code-input') && !$('cloud-code-input').value && state.cloudCode) $('cloud-code-input').value = state.cloudCode;
  if ($('cloud-sync-status')) $('cloud-sync-status').textContent = state.lastCloudSync ? `Nuvem ${state.lastCloudSync} OK` : 'Local';
  if ($('royal-cloud-pill')) $('royal-cloud-pill').textContent = state.cloudCode ? `Nuvem ${state.lastCloudSync || 'OK'}` : 'Local';
  const perm = getNotifPermission(), statusEl = $('notif-status-tag');
  statusEl.textContent = perm === 'granted' ? 'Ativo' : perm === 'denied' ? 'Bloqueado' : perm === 'unsupported' ? 'Use .ICS' : 'Inativo';
  $('notif-water-interval').value = String(state.notifications.waterIntervalMin);
  $('notif-workout-time').value = state.notifications.workoutTime || '18:00';
}

function startPersonaSeason() {
  const startWeight = Number($('p-weight').value), heightCm = Number($('p-height').value), goalLossKg = Number($('p-loss').value), deadlineDate = $('p-deadline').value;
  const weighInDay = Number($('p-weighin-day')?.value ?? new Date().getDay());
  if (!startWeight || !heightCm || !goalLossKg || !deadlineDate) { showToast('Preencha peso, altura, quantos kg quer perder e a data final!', true); return; }
  state.persona = { active: true, season: (state.persona?.season || 0) + (state.persona?.bossDefeated ? 1 : 0) || 1, heightCm, startWeight, currentWeight: startWeight, goalLossKg, startDate: getTodayKey(), deadlineDate, weighInDay, lastWeighInWeek: null, destinyPoints: 0, weighIns: [], bossDefeated: false };
  personaBoss.maxHp = 0; saveState(state); autoSyncCloud(); renderAll();
  showToast(`Modo Royal iniciado! Pesagem oficial toda ${WEEKDAYS_PT[weighInDay]}!`);
}

function logWeeklyWeighIn() {
  const p = state.persona, plan = calcPersonaPlan(p);
  if (!plan) return;
  const wInfo = getNextWeighInInfo(p);
  if (!wInfo.canLog) {
    showToast(wInfo.alreadyThisWeek ? `Pesagem desta semana já registrada! Próxima: ${wInfo.dayName}.` : `Pesagem liberada apenas toda ${wInfo.dayName} (faltam ${wInfo.daysUntil} dias)!`, true);
    return;
  }
  const val = Number($('p-weighin-input').value);
  if (!val || val < 30 || val > 300) { showToast('Digite um peso válido em kg!', true); return; }
  p.currentWeight = val;
  p.lastWeighInWeek = getWeekKey(new Date());
  const hitGoal = Number((p.startWeight - val).toFixed(2)) >= plan.expectedLossByNow * 0.85;
  p.weighIns = p.weighIns || [];
  p.weighIns.unshift({ date: getTodayKey(), week: plan.currentWeek, weight: val, hitGoal });
  if (hitGoal) { p.destinyPoints = (p.destinyPoints || 0) + 1; grantXpAndGold(80, 50); addEnergy(2); showToast('PESAGEM DENTRO DA META! +1 pt, +80 XP, +50 Ouro e +2 Energia!'); }
  else { showToast(`Peso registrado (${val.toFixed(1)} kg). Sem pontos esta semana — continue firme!`, true); }
  $('p-weighin-input').value = ''; saveState(state); autoSyncCloud(); syncGroupWeighInFromSolo(val); renderAll();
}

function attackPersonaBoss() {
  const p = state.persona, plan = calcPersonaPlan(p);
  if (!plan || !plan.canChallengeBoss || p.bossDefeated) return;
  const combat = getHeroCombatStats();
  const prepMult = 1 + Math.min(0.4, getUniqueWorkoutDaysThisWeek() * 0.08 + (state.waterTodayMl >= state.waterGoalMl ? 0.1 : 0));
  const barrierReduction = Math.max(0.15, 1 - (plan.bossBarrierPct / 100) * 0.85);
  const dmg = Math.max(8, Math.round(combat.atk * 2.2 * prepMult * barrierReduction));
  personaBoss.hp = Math.max(0, personaBoss.hp - dmg);
  playSpecialAttack();
  const logEl = $('persona-boss-log');
  if (personaBoss.hp <= 0) {
    p.bossDefeated = true;
    state.royalBossesDefeated = (state.royalBossesDefeated || 0) + 1;
    grantXpAndGold(600, 450); addEnergy(4);
    playVictory('royal');
    if (logEl) { logEl.classList.remove('hidden'); logEl.textContent = `DRAGÃO DO SEDENTARISMO DERROTADO! +600 XP e +450 Ouro!`; }
    saveState(state); autoSyncCloud();
    showVictoryModal('royal', {
      title: 'PALÁCIO ROYAL CONQUISTADO!',
      desc: `INCRÍVEL! Você derrotou o Dragão do Sedentarismo do Capítulo ${p.season} perdendo ${plan.actualLoss} kg na vida real! Você desbloqueou a Moldura Ouro Royal!`,
      loot: '+600 XP • +450 Ouro • Moldura Ouro Royal'
    });
  } else {
    if (logEl) {
      logEl.classList.remove('hidden');
      logEl.textContent = plan.bossBarrierPct > 35
        ? `${dmg} de dano (barreira de ${plan.bossBarrierPct}% reduziu o golpe).`
        : `Golpe poderoso! ${dmg} de dano no Dragão!`;
    }
  }
  renderRankTab();
}

function bindEvents() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
      $('main-content').scrollTop = 0;
    });
  });
  document.querySelectorAll('.subtab-btn').forEach((btn) => { btn.addEventListener('click', () => { activeHeroPanel = btn.dataset.heropanel; renderHeroTab(); }); });
  $('btn-edit-name').addEventListener('click', () => { const next = prompt('Qual o nome do seu Herói?', state.name); if (next && next.trim()) { state.name = next.trim().slice(0, 18); saveState(state); renderAll(); } });
  $('duration-slider').addEventListener('input', (e) => { selectedDuration = Number(e.target.value); renderWorkoutsTab(); });
  document.querySelectorAll('#duration-presets .preset-btn').forEach((btn) => { btn.addEventListener('click', () => { selectedDuration = Number(btn.dataset.min); renderWorkoutsTab(); }); });
  $('btn-complete-workout').addEventListener('click', completeWorkout);
  $('weekly-goal-select').addEventListener('change', (e) => { state.weeklyGoal = Number(e.target.value); saveState(state); renderAll(); showToast(`Meta semanal definida para ${state.weeklyGoal} treinos/semana!`); });
  $('btn-cal-prev').addEventListener('click', () => { calViewMonth -= 1; if (calViewMonth < 0) { calViewMonth = 11; calViewYear -= 1; } renderMonthlyCalendar(); });
  $('btn-cal-next').addEventListener('click', () => { calViewMonth += 1; if (calViewMonth > 11) { calViewMonth = 0; calViewYear += 1; } renderMonthlyCalendar(); });
  $('btn-start-persona').addEventListener('click', startPersonaSeason);
  $('btn-log-weighin').addEventListener('click', logWeeklyWeighIn);
  $('btn-persona-attack').addEventListener('click', attackPersonaBoss);
  $('btn-persona-extend').addEventListener('click', () => {
    if (!state.persona?.deadlineDate) return;
    const d = new Date(`${state.persona.deadlineDate}T12:00:00`); d.setDate(d.getDate() + 14);
    state.persona.deadlineDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    saveState(state); autoSyncCloud(); renderRankTab(); showToast('Prazo estendido em +14 dias!');
  });
  $('btn-persona-newseason').addEventListener('click', () => {
    if (confirm('Iniciar uma Nova Temporada / Capítulo de Peso? (Seu Herói e equipamentos continuam intactos!)')) {
      state.persona.active = false; state.persona.season = (state.persona.season || 1) + 1;
      saveState(state); autoSyncCloud(); renderRankTab();
    }
  });
  $('btn-cloud-save').addEventListener('click', () => cloudSave(false));
  $('btn-cloud-load').addEventListener('click', cloudLoad);

  $('hero-canvas').addEventListener('click', () => {
    playJump();
    const cv = $('hero-canvas');
    const mood = getHeroMoodState(state);
    const jumpCls = (mood.id === 'dehydrated' || mood.id === 'sluggish')
      ? 'hero-jump-weak'
      : mood.id === 'supercharged'
        ? 'hero-jump-super'
        : 'hero-jump';
    cv.classList.remove('hero-jump', 'hero-jump-weak', 'hero-jump-super');
    void cv.offsetWidth;
    cv.classList.add(jumpCls);
    setTimeout(() => cv.classList.remove(jumpCls), 520);
  });
  $('btn-add-to-session')?.addEventListener('click', () => {
    if (hasTrainedToday()) { showToast('Sessão de hoje já registrada!', true); return; }
    if (sessionEntries.length >= 6) { showToast('Máximo de 6 treinos na mesma sessão!', true); return; }
    sessionEntries.push({ typeId: selectedWorkoutType, minutes: selectedDuration });
    const wObj = WORKOUT_TYPES.find((w) => w.id === selectedWorkoutType);
    showToast(`+ ${wObj?.name || 'Treino'} (${selectedDuration}m) adicionado ao Treino Híbrido!`);
    renderWorkoutsTab();
  });
  $('btn-close-victory')?.addEventListener('click', () => {
    $('victory-modal').classList.add('hidden');
    if ((lastVictoryKind === 'mob' || lastVictoryKind === 'boss') && battle.viewMode === 'dungeon') {
      const nextStage = battle.dungeonId === 'infinita' ? battle.stage + 1 : Math.min(20, battle.stage + 1);
      if (nextStage !== battle.stage) loadDungeonStage(battle.dungeonId, nextStage);
    }
    lastVictoryKind = null;
  });
  $('btn-open-onboarding')?.addEventListener('click', () => openOnboarding(0));
  $('btn-ob-prev')?.addEventListener('click', () => { if (onboardingStep > 0) { onboardingStep -= 1; renderOnboardingStep(); } });
  $('btn-ob-next')?.addEventListener('click', () => { if (onboardingStep < ONBOARDING_STEPS.length - 1) { onboardingStep += 1; renderOnboardingStep(); } else closeOnboarding(); });
  $('btn-ob-skip')?.addEventListener('click', closeOnboarding);

  $('btn-goto-royal').addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'rank'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-rank'));
    $('main-content').scrollTop = 0;
  });
  $('btn-back-map').addEventListener('click', () => { battle.viewMode = 'map'; battle.inCombat = false; setBgmMode('explore'); renderBattleTab(); });
  $('btn-start-stage').addEventListener('click', startDungeonFight);
  $('btn-attack').addEventListener('click', () => performPlayerAttack(false));
  $('btn-special').addEventListener('click', () => performPlayerAttack(true));
  $('btn-heal').addEventListener('click', useHealPotion);
  $('btn-prev-stage')?.addEventListener('click', () => { if (battle.stage > 1) loadDungeonStage(battle.dungeonId, battle.stage - 1); });
  $('btn-next-stage').addEventListener('click', () => { const nextStage = battle.dungeonId === 'infinita' ? battle.stage + 1 : Math.min(20, battle.stage + 1); loadDungeonStage(battle.dungeonId, nextStage); });
  document.querySelectorAll('#shop-filters .chip').forEach((chip) => { chip.addEventListener('click', () => { selectedShopCat = chip.dataset.shopcat; document.querySelectorAll('#shop-filters .chip').forEach((c) => c.classList.toggle('active', c === chip)); renderShop(); }); });
  document.querySelectorAll('#water-presets-grid [data-water-add]').forEach((btn) => { btn.addEventListener('click', () => addWater(Number(btn.dataset.waterAdd))); });
  $('btn-custom-water-add').addEventListener('click', () => addWater(Math.max(10, Math.min(3000, Number($('custom-water-input').value) || 250))));
  $('btn-custom-water-sub').addEventListener('click', () => addWater(-Math.max(10, Math.min(3000, Number($('custom-water-input').value) || 250))));
  $('water-goal-select').addEventListener('change', (e) => { state.waterGoalMl = Number(e.target.value); saveState(state); renderAll(); });
  $('btn-generate-recipe').addEventListener('click', () => { generatedRecipe = generateBrazilianRecipe($('recipe-protein-select')?.value || 'any'); renderHealthTab(); showToast('Nova receita brasileira fit montada!'); });
  document.querySelectorAll('#recipe-filters .chip').forEach((chip) => { chip.addEventListener('click', () => { selectedRecipeCat = chip.dataset.cat; document.querySelectorAll('#recipe-filters .chip').forEach((c) => c.classList.toggle('active', c === chip)); renderHealthTab(); }); });
  $('btn-enable-notifs').addEventListener('click', async () => { const res = await requestNotifPermission(); state.notifications.enabled = res === 'granted'; saveState(state); setupReminderTimers(() => state, saveState, getTodayKey, showToast); renderRankTab(); showToast(res === 'granted' ? 'Notificações ativadas!' : 'Use o botão .ICS abaixo para alarmes nativos no Android!', res !== 'granted'); });
  $('notif-water-interval').addEventListener('change', (e) => { state.notifications.waterIntervalMin = Number(e.target.value); saveState(state); setupReminderTimers(() => state, saveState, getTodayKey, showToast); });
  $('notif-workout-time').addEventListener('change', (e) => { state.notifications.workoutTime = e.target.value; saveState(state); setupReminderTimers(() => state, saveState, getTodayKey, showToast); });
  $('btn-download-ics').addEventListener('click', () => { downloadAndroidCalendarAlarms(state.notifications.workoutTime || '18:00'); showToast('Arquivo .ics baixado!'); });
  $('btn-test-notif').addEventListener('click', () => { const n = buildTestNotification(state); sendNotification(n.title, n.body, showToast); });
  $('btn-export-save').addEventListener('click', () => { const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `healthy-quest-rpg-${getTodayKey()}.json`; a.click(); URL.revokeObjectURL(url); showToast('Backup exportado!'); });
  $('input-import-save').addEventListener('change', (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { try { const parsed = JSON.parse(String(reader.result)); if (!parsed || typeof parsed.level !== 'number') throw new Error('Inválido'); state = { ...resetState(), ...parsed }; saveState(state); loadDungeonStage(state.selectedDungeonId || 'floresta', state.dungeonProgress[state.selectedDungeonId || 'floresta'] || 1); renderAll(); showToast('Backup restaurado!'); } catch { showToast('Arquivo de backup inválido.', true); } };
    reader.readAsText(file);
  });
  $('btn-reset-save').addEventListener('click', () => { if (confirm('Zerar todo o progresso do seu Herói 32-Bit?')) { state = resetState(); loadDungeonStage('floresta', 1); renderAll(); showToast('Progresso zerado!', true); } });
  $('btn-close-levelup').addEventListener('click', () => $('levelup-modal').classList.add('hidden'));
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstallPrompt = e; $('btn-install-pwa').classList.remove('hidden'); });
  $('btn-install-pwa').addEventListener('click', async () => { if (!deferredInstallPrompt) return; deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice; deferredInstallPrompt = null; $('btn-install-pwa').classList.add('hidden'); });
}

function updateMorningClock() {
  const now = new Date();
  const bar = $('morning-clock-bar'); if (!bar) return;
  if (isBefore1230(now)) {
    bar.classList.remove('hidden', 'ended');
    if ($('live-clock-status')) $('live-clock-status').innerHTML = `${pxIcon('sun')} Bônus Matinal`;
  } else {
    bar.classList.add('hidden', 'ended');
  }
}

function openOnboarding(step = 0) { onboardingStep = step; renderOnboardingStep(); $('onboarding-modal')?.classList.remove('hidden'); }
function renderOnboardingStep() {
  const s = ONBOARDING_STEPS[onboardingStep] || ONBOARDING_STEPS[0];
  $('ob-step-tag').textContent = `PASSO ${onboardingStep + 1} DE ${ONBOARDING_STEPS.length}`;
  $('ob-icon').innerHTML = pxIcon(s.icon); $('ob-title').textContent = s.title; $('ob-desc').textContent = s.desc;
  $('btn-ob-prev').disabled = onboardingStep === 0;
  $('btn-ob-next').textContent = onboardingStep === ONBOARDING_STEPS.length - 1 ? 'COMEÇAR!' : 'PRÓXIMO >';
}
function closeOnboarding() { state.onboardingDone = true; saveState(state); $('onboarding-modal')?.classList.add('hidden'); }

function init() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  hydratePixelIcons(document);
  initGroupRoyal({
    getState: () => state,
    saveState,
    getHeroCombatStats,
    grantXpAndGold,
    addEnergy,
    showToast,
    renderAll,
    autoSyncCloud
  });
  bindEvents();
  updateMorningClock();
  setInterval(updateMorningClock, 15000);
  // Real multi-frame pixel sprite animation loop (4 frames herói/mobs, 12 frames Dragão do Sedentarismo!)
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion) {
    let dragonFrame = 0;
    setInterval(() => {
      if (document.hidden) return;
      dragonFrame = (dragonFrame + 1) % 12;
      if (dragonFrame % 2 === 0) spriteAnimFrame = (spriteAnimFrame + 1) % 4;
      const heroTabActive = $('tab-hero')?.classList.contains('active');
      const battleTabActive = $('tab-battle')?.classList.contains('active') && battle.viewMode !== 'map';
      const rankTabActive = $('tab-rank')?.classList.contains('active');
      if (heroTabActive && dragonFrame % 2 === 0) drawHeroSprite($('hero-canvas'), getHeroSpriteOptions(spriteAnimFrame));
      if (battleTabActive && battle.enemy) {
        if (dragonFrame % 2 === 0) drawHeroSprite($('battle-hero-canvas'), getHeroSpriteOptions(spriteAnimFrame));
        const mobFrame = battle.enemy.sprite === 'hydra3' ? dragonFrame : spriteAnimFrame;
        if (battle.enemy.sprite === 'hydra3' || dragonFrame % 2 === 0) {
          drawMobSprite($('enemy-canvas'), battle.enemy.sprite, battle.enemy.color, battle.enemy.isBoss, mobFrame);
        }
      }
      if (rankTabActive && state.persona?.active) {
        const plan = calcPersonaPlan(state.persona);
        if (plan) drawMobSprite($('persona-boss-canvas'), 'hydra3', plan.bossBarrierPct <= 25 ? '#c084fc' : '#b91c1c', true, dragonFrame);
      }
    }, 200);
  }
  const switchToTab = (tabName) => {
    if (!tabName || !document.getElementById(`tab-${tabName}`)) return;
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
    if (tabName === 'workouts') renderWorkoutsTab();
    else if (tabName === 'health') renderHealthTab();
    else if (tabName === 'battle') renderBattleTab();
    else if (tabName === 'rank') renderRankTab();
    else if (tabName === 'hero') renderHeroTab();
  };
  window.hqSwitchTab = switchToTab;
  const startTab = new URLSearchParams(window.location.search).get('tab');
  if (startTab) switchToTab(startTab);
  const startDungeon = state.selectedDungeonId || 'floresta';
  const startStage = state.dungeonProgress[startDungeon] || 1;
  loadDungeonStage(startDungeon, startDungeon === 'infinita' ? startStage : Math.min(20, startStage));
  setupReminderTimers(() => state, saveState, getTodayKey, showToast);
  renderAll();
  const syncAudioUi = () => {
    const ap = getAudioPrefs();
    if ($('btn-toggle-music')) $('btn-toggle-music').innerHTML = `${pxIcon(ap.music ? 'music' : 'soundOff')} MÚSICA: ${ap.music ? 'LIGADA' : 'DESLIGADA'}`;
    if ($('btn-toggle-sfx')) $('btn-toggle-sfx').innerHTML = `${pxIcon(ap.sfx ? 'soundOn' : 'soundOff')} SONS: ${ap.sfx ? 'LIGADOS' : 'DESLIGADOS'}`;
    if ($('btn-quick-mute')) $('btn-quick-mute').innerHTML = pxIcon((ap.music || ap.sfx) ? 'soundOn' : 'soundOff');
  };
  document.addEventListener('pointerdown', unlockAudio, { once: true });
  $('btn-toggle-music')?.addEventListener('click', () => { unlockAudio(); setAudioPrefs({ music: !getAudioPrefs().music }); syncAudioUi(); });
  $('btn-toggle-sfx')?.addEventListener('click', () => { unlockAudio(); setAudioPrefs({ sfx: !getAudioPrefs().sfx }); syncAudioUi(); });
  $('btn-quick-mute')?.addEventListener('click', () => {
    unlockAudio();
    const ap = getAudioPrefs();
    const turnOn = !(ap.music || ap.sfx);
    setAudioPrefs({ music: turnOn, sfx: turnOn });
    syncAudioUi();
  });
  syncAudioUi();
  if (!state.onboardingDone) openOnboarding(0);
}

init();
