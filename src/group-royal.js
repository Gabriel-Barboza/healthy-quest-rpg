// Healthy Quest RPG — Modo Royal em Grupo (Co-op até 10 jogadores + Raid em Turnos em Tempo Real)
import {
  WEEKDAYS_PT,
  calcPersonaPlan,
  getHeroTier,
  SHOP_ITEMS,
  getHeroMoodState
} from './data.js';
import { getTodayKey, getWeekKey } from './storage.js';
import { drawHeroSprite, drawMobSprite } from './sprites.js';
import { pxIcon } from './icons.js';
import { playSpecialAttack, playHeroAttack, playHeal, playVictory } from './audio.js';

const MAX_ACTIVE_GROUPS = 3;

let ctx = null;
let activeRoyalSubtab = 'solo'; // 'solo' | 'group'
let addingNewGroup = false;
const cachedGroups = new Map();
let pollTimer = null;
let animFrame = 0;
let raidBusy = false;

const $ = (id) => document.getElementById(id);

function ensureGroupsList(state) {
  if (!Array.isArray(state.royalGroups)) state.royalGroups = [];
  if (state.royalGroups.length === 0 && state.royalGroup?.code) {
    state.royalGroups.push({ ...state.royalGroup });
    state.activeRoyalGroupCode = state.royalGroup.code;
  }
  if (state.royalGroups.length > 0 && !state.royalGroups.some((g) => g.code === state.activeRoyalGroupCode)) {
    state.activeRoyalGroupCode = state.royalGroups[0].code;
  }
  return state.royalGroups;
}

function getActiveSlot(state) {
  const list = ensureGroupsList(state);
  if (list.length === 0) return null;
  return list.find((g) => g.code === state.activeRoyalGroupCode) || list[0];
}

function mirrorActiveSlot(state) {
  const slot = getActiveSlot(state);
  if (slot) {
    state.royalGroup = { ...state.royalGroup, ...slot };
    state.activeRoyalGroupCode = slot.code;
  } else {
    state.royalGroup = { ...state.royalGroup, code: '', groupName: '', groupDeadlineDate: null, cachedMemberCount: 0, cachedBarrierPct: 100 };
    state.activeRoyalGroupCode = '';
  }
}

function escapeHtml(str) {
  return String(str || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function getOrCreatePlayerId(state) {
  const cleanCloud = String(state.cloudCode || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (cleanCloud.length >= 4) {
    state.royalGroup.playerId = cleanCloud;
    return cleanCloud;
  }
  if (!state.royalGroup.playerId || state.royalGroup.playerId.length < 4) {
    state.royalGroup.playerId = `hero_${Math.random().toString(36).slice(2, 10)}`;
    ctx.saveState(state);
  }
  return state.royalGroup.playerId;
}

function computePrivateGroupPlan(state, effectiveDeadline = null, slotOverride = null) {
  const g = slotOverride || getActiveSlot(state) || state.royalGroup || {};
  const deadline = effectiveDeadline || g.groupDeadlineDate || g.deadlineDate;
  if (!deadline) return null;
  return calcPersonaPlan({
    active: true,
    startDate: g.startDate || getTodayKey(),
    deadlineDate: deadline,
    startWeight: Number(g.startWeight) || 90,
    currentWeight: Number(g.currentWeight) || 90,
    goalLossKg: Math.max(0.5, Number(g.goalLossKg) || 6),
    heightCm: state.persona?.heightCm || 175,
    destinyPoints: g.destinyPoints || 0
  });
}

function buildMemberSnapshot(state, overrideDeadline = null, slotOverride = null) {
  const slot = slotOverride || getActiveSlot(state) || state.royalGroup || {};
  const id = getOrCreatePlayerId(state);
  const tier = getHeroTier(state.level);
  const combat = ctx.getHeroCombatStats();
  const mood = getHeroMoodState(state);
  const armor = SHOP_ITEMS.find((i) => i.id === state.equipped?.armor);
  const weapon = SHOP_ITEMS.find((i) => i.id === state.equipped?.weapon);
  const today = getTodayKey();
  const trainedToday = (state.workouts || []).some((w) => w.date === today);
  const waterPct = Math.min(100, Math.round(((state.waterTodayMl || 0) / Math.max(1, state.waterGoalMl || 2000)) * 100));
  const plan = computePrivateGroupPlan(state, overrideDeadline, slot);
  const lastW = (slot.weighIns || [])[0];
  return {
    id,
    name: state.name || 'Herói',
    level: state.level || 1,
    rank: tier.rank,
    progressPct: plan ? plan.progressPct : 0,
    destinyPoints: slot.destinyPoints || 0,
    weekHitGoal: Boolean(lastW?.hitGoal),
    trainedToday,
    waterPct,
    moodId: mood.id,
    moodIcon: mood.iconKey || 'moodNormal',
    moodLabel: mood.label,
    deadlineDate: overrideDeadline || slot.deadlineDate || null,
    atk: combat.atk,
    def: combat.def,
    maxHp: combat.maxHp,
    potions: state.potions || 0,
    hero: {
      tierIndex: tier.spriteTier,
      gender: state.custom?.gender || 'masc',
      skin: state.custom?.skin || 'clara',
      hair: state.custom?.hair || 'castanho',
      outfit: state.custom?.outfit || 'azul',
      armorColors: armor?.colors || null,
      weaponColors: weapon?.colors || null,
      hasAura: (state.streakWeeks || 0) >= 1
    }
  };
}

async function apiGroupPost(payload) {
  const res = await fetch('/api/royal-group', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Erro ao conectar ao grupo.');
    err.kicked = Boolean(data.kicked);
    throw err;
  }
  return data;
}

async function fetchGroup(silent = true, targetCode = null) {
  const state = ctx.getState();
  const slot = targetCode ? ensureGroupsList(state).find((g) => g.code === targetCode) : getActiveSlot(state);
  const code = slot?.code;
  if (!code) return null;
  try {
    const res = await fetch(`/api/royal-group?code=${encodeURIComponent(code)}`, { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.group) {
      if (!silent) ctx.showToast(data.error || 'Grupo não encontrado.', true);
      return null;
    }
    applyGroupFromServer(data.group);
    return data.group;
  } catch {
    if (!silent) ctx.showToast('Sem conexão com o servidor do grupo.', true);
    return null;
  }
}

function applyGroupFromServer(group, draftPrivate = null) {
  if (!group) return;
  cachedGroups.set(group.code, group);
  const state = ctx.getState();
  const list = ensureGroupsList(state);
  const myId = getOrCreatePlayerId(state);
  const amInGroup = (group.members || []).some((m) => m.id === myId);
  let idx = list.findIndex((g) => g.code === group.code);

  if (!amInGroup && idx >= 0) {
    list.splice(idx, 1);
    cachedGroups.delete(group.code);
    mirrorActiveSlot(state);
    ctx.saveState(state);
    ctx.showToast(`Você foi removido do grupo "${group.name}".`, true);
    renderGroupRoyal();
    return;
  }

  if (idx === -1) {
    const base = draftPrivate || {
      startWeight: state.persona?.currentWeight || 90,
      currentWeight: state.persona?.currentWeight || 90,
      goalLossKg: state.persona?.goalLossKg || 6,
      startDate: getTodayKey(),
      deadlineDate: group.deadlineDate,
      weighInDay: state.persona?.weighInDay ?? 1,
      destinyPoints: 0,
      weighIns: [],
      lastWeighInWeek: null,
      rewardClaimedSeason: 0
    };
    list.push({ ...base, code: group.code });
    idx = list.length - 1;
    state.activeRoyalGroupCode = group.code;
    addingNewGroup = false;
  }

  const slot = list[idx];
  slot.code = group.code;
  slot.groupName = group.name;
  slot.groupDeadlineDate = group.deadlineDate;
  slot.cachedMemberCount = (group.members || []).length;
  slot.cachedBarrierPct = group.barrierPct ?? 100;
  mirrorActiveSlot(state);

  // Vitória Co-op detectada! Recompensa única por temporada de cada grupo
  if (group.boss?.defeated && (slot.rewardClaimedSeason || 0) < (group.season || 1)) {
    slot.rewardClaimedSeason = group.season || 1;
    state.royalGroupBossesDefeated = (state.royalGroupBossesDefeated || 0) + 1;
    ctx.grantXpAndGold(800, 600, false);
    ctx.addEnergy(4);
    mirrorActiveSlot(state);
    ctx.saveState(state);
    ctx.autoSyncCloud();
    playVictory('royal');
    openGroupVictoryModal(group);
  } else {
    ctx.saveState(state);
  }
  renderGroupRoyal();
}

function openGroupVictoryModal(group) {
  document.getElementById('hq-group-victory-ov')?.remove();
  const ov = document.createElement('div');
  ov.id = 'hq-group-victory-ov';
  ov.className = 'modal-overlay';
  ov.innerHTML = `<div class="pixel-card modal-box victory-royal" style="max-width:410px;">
    <div class="modal-sparkle">${pxIcon('royal')} VITÓRIA DA GUILDA! ${pxIcon('royal')}</div>
    <h2 class="pixel-heading" style="margin:6px 0;">DRAGÃO DERROTADO EM GRUPO!</h2>
    <p class="helper-text" style="color:#f4f1ff;">O grupo <strong>${escapeHtml(group.name)}</strong> derrubou o Dragão do Sedentarismo na Temporada ${group.season || 1}!</p>
    <div id="gv-heroes-row" class="gv-heroes-row"></div>
    <div class="xp-preview-box" style="margin:10px 0;">
      <strong>RECOMPENSA CO-OP:</strong>
      <div class="gains-grid" style="margin-top:6px; justify-content:center;">
        <span class="gain-chip is-xp">${pxIcon('xp')} +800 XP</span>
        <span class="gain-chip">${pxIcon('gold')} +600 Ouro</span>
        <span class="gain-chip">${pxIcon('trophy')} Conquista Co-op</span>
        <span class="gain-chip">${pxIcon('frame')} Moldura Guilda Real</span>
      </div>
    </div>
    <button type="button" id="gv-close-btn" class="pixel-btn btn-primary full-width">CELEBRAR VITÓRIA!</button>
  </div>`;
  document.body.appendChild(ov);
  const row = ov.querySelector('#gv-heroes-row');
  (group.members || []).forEach((m) => {
    const wrap = document.createElement('div');
    wrap.className = 'gv-hero-slot';
    const cv = document.createElement('canvas');
    cv.width = 72; cv.height = 72; cv.className = 'pixel-sprite';
    drawHeroSprite(cv, {
      tierIndex: m.hero?.tierIndex || 0,
      custom: m.hero || {},
      armorColors: m.hero?.armorColors || null,
      weaponColors: m.hero?.weaponColors || null,
      hasAura: true,
      mood: 'supercharged'
    });
    const nm = document.createElement('span');
    nm.textContent = m.name;
    wrap.append(cv, nm);
    row.appendChild(wrap);
  });
  ov.querySelector('#gv-close-btn')?.addEventListener('click', () => ov.remove());
}

export async function syncGroupProgressSilent() {
  if (!ctx) return;
  const state = ctx.getState();
  const list = ensureGroupsList(state);
  if (list.length === 0) return;
  await Promise.all(list.map(async (slot) => {
    try {
      const member = buildMemberSnapshot(state, null, slot);
      const data = await apiGroupPost({ action: 'sync', code: slot.code, memberId: member.id, member });
      if (data.group) applyGroupFromServer(data.group);
    } catch (err) {
      if (err?.kicked) {
        const idx = state.royalGroups.findIndex((x) => x.code === slot.code);
        if (idx >= 0) state.royalGroups.splice(idx, 1);
        cachedGroups.delete(slot.code);
        mirrorActiveSlot(state);
        ctx.saveState(state);
        renderGroupRoyal();
      }
    }
  }));
}

/**
 * Chamado quando o usuário registra pesagem no Royal Solo — mantém TODOS os grupos (até 3) sincronizados!
 */
export function syncGroupWeighInFromSolo(newWeight) {
  if (!ctx) return;
  const state = ctx.getState();
  const list = ensureGroupsList(state);
  if (list.length === 0) return;
  const wk = getWeekKey(new Date());
  const today = getTodayKey();
  for (const g of list) {
    g.currentWeight = newWeight;
    g.lastWeighInWeek = wk;
    const plan = computePrivateGroupPlan(state, null, g);
    const hitGoal = plan ? Number((g.startWeight - newWeight).toFixed(2)) >= plan.expectedLossByNow * 0.85 : false;
    g.weighIns = g.weighIns || [];
    g.weighIns.unshift({ date: today, week: plan?.currentWeek || 1, weight: newWeight, hitGoal });
    if (hitGoal) g.destinyPoints = (g.destinyPoints || 0) + 1;
  }
  mirrorActiveSlot(state);
  ctx.saveState(state);
  syncGroupProgressSilent();
}

function getGroupWeighInInfo(g) {
  const targetDay = typeof g?.weighInDay === 'number' ? g.weighInDay : 1;
  const todayDay = new Date().getDay();
  const curWeek = getWeekKey(new Date());
  const alreadyThisWeek = g?.lastWeighInWeek === curWeek;
  const daysUntil = (targetDay - todayDay + 7) % 7;
  return {
    dayName: WEEKDAYS_PT[targetDay] || 'Segunda-feira',
    isTargetDay: todayDay === targetDay,
    alreadyThisWeek,
    daysUntil,
    canLog: !alreadyThisWeek && todayDay === targetDay
  };
}

function buildGroupP5Html(group) {
  const days = group.daysLeft ?? 0;
  const digitsHtml = days === 0
    ? '<span class="p5-digit d0 p5-word">HOJE</span>'
    : String(days).split('').map((ch, idx) => `<span class="p5-digit d${idx % 2}">${ch}</span>`).join('');
  const obj = group.boss?.defeated
    ? 'Dragão derrotado pelo grupo — inicie nova temporada'
    : group.raid?.status === 'fighting'
      ? `RAID AO VIVO — Rodada ${group.raid.round || 1}`
      : group.raid?.status === 'lobby'
        ? 'Sala da Raid aberta — marque ESTOU PRONTO'
        : group.canChallengeBoss
          ? 'Batalha Co-op liberada — reúnam a Guilda'
          : `Prazo maior do grupo: ${group.deadlineDate} • Barreira ${group.barrierPct}%`;
  return `
    <div class="p5-top">
      <div class="p5-label-col">
        <span class="p5-kicker">Raid em Grupo (${(group.members || []).length}/10)</span>
        <span class="p5-event">Batalha Final:</span>
      </div>
      <div class="p5-digits">${digitsHtml}</div>
    </div>
    <div class="p5-ribbon"><span class="p5-objective">${escapeHtml(obj)}</span></div>
  `;
}

function formatAgo(ts) {
  const mins = Math.max(0, Math.floor((Date.now() - (ts || 0)) / 60000));
  if (mins < 1) return 'agora';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function renderRaidPanel(group, state, myId) {
  const panel = $('group-raid-panel');
  if (!panel) return;
  const raid = group.raid || { status: 'idle', readyIds: [], participants: {}, log: [] };
  const isLeader = group.leaderId === myId;
  const members = group.members || [];

  if (group.boss?.defeated && raid.status !== 'victory') {
    panel.innerHTML = `<div class="xp-preview-box" style="border-color:#facc15; text-align:center;">
      ${pxIcon('trophy')} <strong>Dragão derrotado nesta Temporada!</strong>
      ${isLeader ? '<div class="history-sub">Toque em NOVA TEMPORADA abaixo para um novo desafio.</div>' : ''}
    </div>`;
    return;
  }

  if (raid.status === 'idle') {
    const canOpen = Boolean(group.canChallengeBoss);
    panel.innerHTML = `<button type="button" id="btn-raid-open" class="pixel-btn btn-danger full-width" ${canOpen ? '' : 'disabled'}>
      ${pxIcon(canOpen ? 'sword' : 'lock')} ${canOpen ? 'ABRIR SALA DA RAID CO-OP' : `RAID LIBERA NO DIA FINAL OU EM 85% DO GRUPO (${group.avgProgressPct || 0}%)`}
    </button>`;
    $('btn-raid-open')?.addEventListener('click', async () => {
      try {
        const data = await apiGroupPost({ action: 'raid_open', code: group.code, memberId: myId });
        applyGroupFromServer(data.group);
      } catch (e) { ctx.showToast(e.message, true); }
    });
    return;
  }

  if (raid.status === 'lobby') {
    const readyIds = raid.readyIds || [];
    const amReady = readyIds.includes(myId);
    const minNeeded = members.length >= 2 ? 2 : 1;
    const canStart = isLeader && readyIds.length >= minNeeded;
    const chips = members.map((m) => {
      const ok = readyIds.includes(m.id);
      return `<span class="raid-ready-chip ${ok ? 'is-ready' : ''}">${pxIcon(ok ? 'check' : 'clock')} ${escapeHtml(m.name)}</span>`;
    }).join('');
    panel.innerHTML = `<div class="raid-box">
      <div class="card-header" style="margin-bottom:6px;">
        <span class="pixel-subheading" style="color:#fde047;">${pxIcon('sword')} SALA DE ESPERA DA RAID</span>
        <span class="muted-tag">${readyIds.length}/${members.length} prontos</span>
      </div>
      <div class="raid-ready-grid">${chips}</div>
      <div class="battle-controls" style="margin-top:8px;">
        <button type="button" id="btn-raid-ready" class="pixel-btn ${amReady ? 'btn-secondary' : 'btn-primary'} ${isLeader ? '' : 'full-span'}">
          ${pxIcon(amReady ? 'check' : 'sword')} ${amReady ? 'PRONTO (CANCELAR)' : 'ESTOU PRONTO!'}
        </button>
        ${isLeader ? `<button type="button" id="btn-raid-start" class="pixel-btn btn-danger" ${canStart ? '' : 'disabled'}>${pxIcon('special')} INICIAR RAID</button>` : ''}
        ${isLeader ? `<button type="button" id="btn-raid-close" class="pixel-btn btn-secondary full-span">FECHAR SALA</button>` : ''}
      </div>
    </div>`;
    $('btn-raid-ready')?.addEventListener('click', async () => {
      try {
        const data = await apiGroupPost({ action: 'raid_ready', code: group.code, memberId: myId });
        applyGroupFromServer(data.group);
      } catch (e) { ctx.showToast(e.message, true); }
    });
    $('btn-raid-start')?.addEventListener('click', async () => {
      try {
        const data = await apiGroupPost({ action: 'raid_start', code: group.code, memberId: myId });
        applyGroupFromServer(data.group);
      } catch (e) { ctx.showToast(e.message, true); }
    });
    $('btn-raid-close')?.addEventListener('click', async () => {
      try {
        const data = await apiGroupPost({ action: 'raid_close', code: group.code, memberId: myId });
        applyGroupFromServer(data.group);
      } catch (e) { ctx.showToast(e.message, true); }
    });
    return;
  }

  if (raid.status === 'fighting') {
    const parts = Object.values(raid.participants || {});
    const me = raid.participants?.[myId];
    const waitingNames = parts.filter((x) => x.alive && !x.actedThisRound).map((x) => x.name);
    const myTurn = Boolean(me && me.alive && !me.actedThisRound);
    const partyHtml = parts.map((p) => {
      const hpPct = Math.max(0, Math.round((p.hp / Math.max(1, p.maxHp)) * 100));
      const tag = !p.alive ? 'CAIU' : p.actedThisRound ? 'AGIU' : 'SUA VEZ';
      return `<div class="raid-party-card ${!p.alive ? 'is-dead' : p.actedThisRound ? 'is-acted' : 'is-turn'}">
        <canvas width="52" height="52" class="pixel-sprite" data-raid-hero="${p.id}"></canvas>
        <div class="raid-party-name">${escapeHtml(p.name)}</div>
        <div class="pixel-bar hp-bar" style="height:8px;"><div class="pixel-bar-fill" style="width:${hpPct}%"></div></div>
        <div class="raid-party-sub">${p.hp}/${p.maxHp} • ${tag}</div>
      </div>`;
    }).join('');
    const logHtml = (raid.log || []).slice(0, 5).map((l) => `<div>${escapeHtml(l)}</div>`).join('');

    panel.innerHTML = `<div class="raid-box is-fighting">
      <div class="card-header" style="margin-bottom:6px;">
        <span class="pixel-subheading" style="color:#f87171;">${pxIcon('sword')} RAID AO VIVO • RODADA ${raid.round || 1}</span>
        <span class="muted-tag">${myTurn ? 'SUA VEZ!' : `Aguardando: ${waitingNames.length}`}</span>
      </div>
      <div class="raid-party-grid">${partyHtml}</div>
      <div class="battle-log" style="margin:8px 0; text-align:left; font-size:15px;">${logHtml}</div>
      ${me ? `
        <div class="battle-controls">
          <button type="button" id="btn-raid-atk" class="pixel-btn btn-danger" ${myTurn && !raidBusy ? '' : 'disabled'}>${pxIcon('sword')} ATACAR</button>
          <button type="button" id="btn-raid-spc" class="pixel-btn btn-warning" ${myTurn && !raidBusy && (me.specialCharge || 0) >= 3 ? '' : 'disabled'}>${pxIcon('special')} ESPECIAL (${me.specialCharge || 0}/3)</button>
          <button type="button" id="btn-raid-pot" class="pixel-btn btn-water full-span" ${myTurn && !raidBusy && (me.potions || 0) > 0 && me.hp < me.maxHp ? '' : 'disabled'}>${pxIcon('potion')} POÇÃO (${me.potions || 0})</button>
        </div>
      ` : '<div class="history-sub" style="text-align:center;">Você está assistindo a Raid desta rodada.</div>'}
    </div>`;

    panel.querySelectorAll('[data-raid-hero]').forEach((cv) => {
      const m = members.find((x) => x.id === cv.dataset.raidHero);
      const p = raid.participants?.[cv.dataset.raidHero];
      drawHeroSprite(cv, {
        tierIndex: m?.hero?.tierIndex || 0,
        custom: m?.hero || {},
        armorColors: m?.hero?.armorColors || null,
        weaponColors: m?.hero?.weaponColors || null,
        hasAura: Boolean(m?.hero?.hasAura),
        mood: p?.alive ? (m?.moodId || 'normal') : 'dehydrated',
        frame: animFrame
      });
    });

    const sendMove = async (move) => {
      if (raidBusy) return;
      raidBusy = true;
      try {
        if (move === 'special') playSpecialAttack();
        else if (move === 'potion') playHeal();
        else playHeroAttack(false);
        const data = await apiGroupPost({ action: 'raid_action', code: group.code, memberId: myId, move });
        if (move === 'potion' && state.potions > 0) {
          state.potions -= 1;
          ctx.saveState(state);
        }
        applyGroupFromServer(data.group);
      } catch (e) { ctx.showToast(e.message, true); }
      finally { raidBusy = false; }
    };
    $('btn-raid-atk')?.addEventListener('click', () => sendMove('attack'));
    $('btn-raid-spc')?.addEventListener('click', () => sendMove('special'));
    $('btn-raid-pot')?.addEventListener('click', () => sendMove('potion'));
    return;
  }

  if (raid.status === 'defeat') {
    panel.innerHTML = `<div class="raid-box" style="border-color:#ef4444;">
      <div class="pixel-subheading" style="color:#f87171; margin-bottom:6px;">${pxIcon('skull')} TODOS OS HERÓIS CAÍRAM!</div>
      <div class="history-sub" style="margin-bottom:8px;">Treinem, bebam água e reduzam mais a barreira do Dragão para tentar de novo!</div>
      <button type="button" id="btn-raid-retry" class="pixel-btn btn-warning full-width">${pxIcon('refresh')} VOLTAR E TENTAR NOVAMENTE</button>
    </div>`;
    $('btn-raid-retry')?.addEventListener('click', async () => {
      try {
        const data = await apiGroupPost({ action: 'raid_close', code: group.code, memberId: myId });
        applyGroupFromServer(data.group);
      } catch (e) { ctx.showToast(e.message, true); }
    });
    return;
  }

  if (raid.status === 'victory') {
    panel.innerHTML = `<div class="xp-preview-box" style="border-color:#4ade80; text-align:center;">
      ${pxIcon('trophy')} <strong>VITÓRIA CO-OP!</strong> O Dragão do Sedentarismo foi derrotado pelo grupo!
    </div>`;
  }
}

export function renderGroupRoyal() {
  if (!ctx) return;
  const state = ctx.getState();
  const soloWrap = $('royal-solo-container');
  const groupWrap = $('royal-group-container');
  if (soloWrap && groupWrap) {
    soloWrap.classList.toggle('hidden', activeRoyalSubtab !== 'solo');
    groupWrap.classList.toggle('hidden', activeRoyalSubtab !== 'group');
  }
  document.querySelectorAll('[data-royalmode]').forEach((b) => {
    b.classList.toggle('active', b.dataset.royalmode === activeRoyalSubtab);
  });

  if (activeRoyalSubtab !== 'group') return;

  const list = ensureGroupsList(state);
  const slot = getActiveSlot(state);
  const slotsBar = $('group-slots-bar');
  if (slotsBar) {
    if (list.length === 0) {
      slotsBar.classList.add('hidden');
      slotsBar.innerHTML = '';
    } else {
      slotsBar.classList.remove('hidden');
      const chips = list.map((g) => `<button type="button" class="group-slot-chip ${!addingNewGroup && g.code === slot?.code ? 'active' : ''}" data-gslot="${g.code}">${pxIcon('royal')} ${escapeHtml((g.groupName || g.code).slice(0, 14))}</button>`).join('');
      const addBtn = list.length < MAX_ACTIVE_GROUPS
        ? `<button type="button" class="group-slot-chip is-add ${addingNewGroup ? 'active' : ''}" data-gslot-add="1">+ Novo (${list.length}/${MAX_ACTIVE_GROUPS})</button>`
        : `<span class="muted-tag" style="align-self:center;">${list.length}/${MAX_ACTIVE_GROUPS} grupos</span>`;
      slotsBar.innerHTML = chips + addBtn;
      slotsBar.querySelectorAll('[data-gslot]').forEach((b) => {
        b.addEventListener('click', () => {
          addingNewGroup = false;
          state.activeRoyalGroupCode = b.dataset.gslot;
          mirrorActiveSlot(state);
          ctx.saveState(state);
          renderGroupRoyal();
          fetchGroup(true, b.dataset.gslot);
        });
      });
      slotsBar.querySelector('[data-gslot-add]')?.addEventListener('click', () => {
        addingNewGroup = true;
        renderGroupRoyal();
      });
    }
  }

  const setupBox = $('group-setup-panel');
  const activeBox = $('group-active-panel');
  const cancelAddBtn = $('btn-group-cancel-add');
  if (cancelAddBtn) cancelAddBtn.classList.toggle('hidden', list.length === 0);

  if (!slot || addingNewGroup) {
    setupBox?.classList.remove('hidden');
    activeBox?.classList.add('hidden');
    // Pré-preenche com os dados do Solo se disponíveis
    if ($('gp-weight') && !$('gp-weight').dataset.touched) {
      $('gp-weight').value = state.persona?.currentWeight || slot?.currentWeight || 90;
    }
    if ($('gp-loss') && !$('gp-loss').dataset.touched) {
      $('gp-loss').value = state.persona?.goalLossKg || slot?.goalLossKg || 6;
    }
    if ($('gp-deadline') && !$('gp-deadline').value) {
      const defEnd = state.persona?.deadlineDate || (() => {
        const d = new Date(Date.now() + 66 * 86400000);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      })();
      $('gp-deadline').value = defEnd;
    }
    return;
  }

  setupBox?.classList.add('hidden');
  activeBox?.classList.remove('hidden');

  const cachedGroup = cachedGroups.get(slot.code);
  if (!cachedGroup) {
    if ($('group-loading-msg')) $('group-loading-msg').classList.remove('hidden');
    fetchGroup(true, slot.code);
    return;
  }
  if ($('group-loading-msg')) $('group-loading-msg').classList.add('hidden');

  const group = cachedGroup;
  const myId = getOrCreatePlayerId(state);
  const isLeader = group.leaderId === myId;
  const members = group.members || [];

  if ($('group-p5-countdown')) $('group-p5-countdown').innerHTML = buildGroupP5Html(group);
  if ($('group-name-display')) $('group-name-display').textContent = group.name;
  if ($('group-code-display')) $('group-code-display').textContent = group.code;
  if ($('group-count-pill')) $('group-count-pill').textContent = `${members.length}/10 • Temp. ${group.season || 1}`;

  const bossMax = group.boss?.maxHp || 1200;
  const bossHp = group.raid?.status === 'fighting' ? (group.raid.bossHp ?? bossMax) : (group.boss?.hp ?? bossMax);
  const barrier = group.barrierPct ?? 100;
  drawMobSprite($('group-boss-canvas'), 'hydra3', barrier <= 25 ? '#c084fc' : '#dc2626', true, animFrame);
  if ($('group-boss-hp-txt')) $('group-boss-hp-txt').textContent = `${bossHp} / ${bossMax} (${members.length}x)`;
  if ($('group-boss-hp-fill')) $('group-boss-hp-fill').style.width = `${Math.max(0, Math.round((bossHp / Math.max(1, bossMax)) * 100))}%`;
  if ($('group-barrier-txt')) $('group-barrier-txt').textContent = `${barrier}% (Média do grupo: ${group.avgProgressPct || 0}%)`;
  if ($('group-barrier-fill')) $('group-barrier-fill').style.width = `${barrier}%`;

  // Sua meta privada (baseada na MAIOR data do grupo!)
  const myPlan = computePrivateGroupPlan(state, group.deadlineDate, slot);
  if (myPlan) {
    if ($('group-my-start')) $('group-my-start').textContent = `${Number(slot.startWeight).toFixed(1)} kg`;
    if ($('group-my-current')) $('group-my-current').textContent = `${Number(slot.currentWeight).toFixed(1)} kg`;
    if ($('group-my-target')) $('group-my-target').textContent = `${myPlan.targetWeight} kg`;
    if ($('group-my-week-target')) $('group-my-week-target').textContent = `${myPlan.thisWeekTarget} kg`;
    if ($('group-my-prog-txt')) $('group-my-prog-txt').textContent = `${myPlan.progressPct}% (-${myPlan.actualLoss} kg)`;
    if ($('group-my-prog-fill')) $('group-my-prog-fill').style.width = `${myPlan.progressPct}%`;
  }
  const wInfo = getGroupWeighInInfo(slot);
  const schedEl = $('group-weighin-schedule');
  const logBtn = $('btn-group-weighin');
  const logInput = $('gp-weighin-input');
  if (schedEl && logBtn && logInput) {
    if (wInfo.alreadyThisWeek) {
      schedEl.innerHTML = `${pxIcon('check')} Pesagem da semana concluída! Próxima: ${wInfo.dayName}`;
      logBtn.disabled = true; logBtn.innerHTML = `${pxIcon('check')} FEITA`; logInput.disabled = true;
    } else if (!wInfo.isTargetDay) {
      schedEl.innerHTML = `${pxIcon('calendar')} Dia oficial: ${wInfo.dayName} (libera em ${wInfo.daysUntil}d)`;
      logBtn.disabled = true; logBtn.innerHTML = `${pxIcon('lock')} SÓ ${wInfo.dayName.split('-')[0].toUpperCase()}`; logInput.disabled = true;
    } else {
      schedEl.innerHTML = `${pxIcon('check')} Hoje é seu dia oficial de pesagem (${wInfo.dayName})!`;
      logBtn.disabled = false; logBtn.innerHTML = `${pxIcon('scale')} REGISTRAR`; logInput.disabled = false;
    }
  }

  // Painel da Raid em tempo real
  renderRaidPanel(group, state, myId);

  // Lista de integrantes (privacidade total: ZERO kg, só %, humor, treino/água hoje e sprite 32-bit real!)
  const membersEl = $('group-members-list');
  if (membersEl) {
    const todayUtc = new Date().toISOString().slice(0, 10);
    membersEl.innerHTML = members.map((m) => {
      const isMe = m.id === myId;
      const isLdr = m.id === group.leaderId;
      const alreadyEnc = group.encourages?.[`${myId}:${m.id}`] === todayUtc;
      return `<div class="group-member-card ${isMe ? 'is-me' : ''}">
        <canvas width="64" height="64" class="pixel-sprite group-member-sprite" data-gm-sprite="${m.id}"></canvas>
        <div class="group-member-body">
          <div class="group-member-top">
            <strong>${isLdr ? `${pxIcon('royal')} ` : ''}${escapeHtml(m.name)}${isMe ? ' (Você)' : ''}</strong>
            <span class="muted-tag">Nv ${m.level} • ${pxIcon(m.moodIcon || 'moodNormal')} ${escapeHtml(m.moodLabel || 'Pronto')}</span>
          </div>
          <div class="group-member-badges">
            <span class="gm-pill ${m.trainedToday ? 'is-ok' : ''}">${pxIcon('workouts')} ${m.trainedToday ? 'Treinou' : 'Sem treino'}</span>
            <span class="gm-pill ${(m.waterPct || 0) >= 100 ? 'is-ok' : ''}">${pxIcon('health')} Água ${m.waterPct || 0}%</span>
            <span class="gm-pill is-prog">Meta: ${m.progressPct || 0}%</span>
          </div>
          <div class="pixel-bar xp-bar" style="height:10px; margin-top:4px;"><div class="pixel-bar-fill" style="width:${m.progressPct || 0}%"></div></div>
        </div>
        <div class="group-member-actions">
          ${!isMe ? `<button type="button" class="mini-btn" data-enc="${m.id}" ${alreadyEnc ? 'disabled' : ''} title="Incentivar 1x/dia">${pxIcon('streak')} ${alreadyEnc ? 'OK' : 'Força!'}</button>` : ''}
          ${isLeader && !isMe ? `<button type="button" class="mini-btn" data-kick="${m.id}" title="Remover do grupo">${pxIcon('cross')}</button>` : ''}
        </div>
      </div>`;
    }).join('');

    membersEl.querySelectorAll('[data-gm-sprite]').forEach((cv) => {
      const m = members.find((x) => x.id === cv.dataset.gmSprite);
      if (!m) return;
      drawHeroSprite(cv, {
        tierIndex: m.hero?.tierIndex || 0,
        custom: m.hero || {},
        armorColors: m.hero?.armorColors || null,
        weaponColors: m.hero?.weaponColors || null,
        hasAura: Boolean(m.hero?.hasAura),
        mood: m.moodId || 'normal',
        frame: animFrame
      });
    });
    membersEl.querySelectorAll('[data-enc]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const data = await apiGroupPost({ action: 'encourage', code: group.code, memberId: myId, targetId: btn.dataset.enc });
          applyGroupFromServer(data.group);
          ctx.showToast('Incentivo enviado para o grupo!');
        } catch (e) { ctx.showToast(e.message, true); }
      });
    });
    membersEl.querySelectorAll('[data-kick]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Remover este integrante do grupo?')) return;
        try {
          const data = await apiGroupPost({ action: 'kick', code: group.code, memberId: myId, targetId: btn.dataset.kick });
          applyGroupFromServer(data.group);
          ctx.showToast('Integrante removido.');
        } catch (e) { ctx.showToast(e.message, true); }
      });
    });
  }

  // Feed curto de atividades
  const feedEl = $('group-feed-list');
  if (feedEl) {
    const feed = group.feed || [];
    feedEl.innerHTML = feed.length === 0
      ? '<div class="helper-text">Nenhuma atividade ainda.</div>'
      : feed.slice(0, 10).map((f) => `<div class="history-item"><span>${escapeHtml(f.text)}</span><span class="muted-tag">${formatAgo(f.at)}</span></div>`).join('');
  }

  if ($('btn-group-newseason')) $('btn-group-newseason').classList.toggle('hidden', !isLeader);
}

function startPollingLoop() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    if (document.hidden) return;
    const rankActive = $('tab-rank')?.classList.contains('active');
    if (!rankActive || activeRoyalSubtab !== 'group' || addingNewGroup) return;
    const state = ctx.getState();
    const slot = getActiveSlot(state);
    if (!slot?.code) return;
    const cg = cachedGroups.get(slot.code);
    const raidStatus = cg?.raid?.status;
    if (raidStatus === 'lobby' || raidStatus === 'fighting') {
      fetchGroup(true, slot.code);
    } else if (Date.now() - (cg?._lastPoll || 0) >= 10000) {
      if (cg) cg._lastPoll = Date.now();
      fetchGroup(true, slot.code);
    }
  }, 2000);
}

export function initGroupRoyal(deps) {
  ctx = deps;

  document.querySelectorAll('[data-royalmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRoyalSubtab = btn.dataset.royalmode;
      renderGroupRoyal();
      if (activeRoyalSubtab === 'group') fetchGroup(true);
    });
  });

  ['gp-weight', 'gp-loss'].forEach((id) => {
    $(id)?.addEventListener('input', () => { $(id).dataset.touched = '1'; });
  });

  $('btn-group-cancel-add')?.addEventListener('click', () => {
    addingNewGroup = false;
    renderGroupRoyal();
  });

  const buildDraftPrivateGoal = () => {
    const startW = Number($('gp-weight')?.value) || 90;
    const lossKg = Math.max(0.5, Number($('gp-loss')?.value) || 6);
    const deadline = $('gp-deadline')?.value;
    const weighDay = Number($('gp-weighin-day')?.value ?? 1);
    if (!deadline) { ctx.showToast('Escolha sua data limite!', true); return null; }
    return {
      startWeight: startW,
      currentWeight: startW,
      goalLossKg: lossKg,
      startDate: getTodayKey(),
      deadlineDate: deadline,
      weighInDay: weighDay,
      destinyPoints: 0,
      weighIns: [],
      lastWeighInWeek: null,
      rewardClaimedSeason: 0
    };
  };

  $('btn-group-create')?.addEventListener('click', async () => {
    const state = ctx.getState();
    if (ensureGroupsList(state).length >= MAX_ACTIVE_GROUPS) {
      ctx.showToast(`Limite de ${MAX_ACTIVE_GROUPS} grupos ativos atingido!`, true);
      return;
    }
    const gName = ($('gp-create-name')?.value || '').trim() || 'Guilda Royal';
    const draft = buildDraftPrivateGoal();
    if (!draft) return;
    try {
      const member = buildMemberSnapshot(state, draft.deadlineDate, draft);
      const data = await apiGroupPost({ action: 'create', groupName: gName, member });
      applyGroupFromServer(data.group, draft);
      if ($('gp-create-name')) $('gp-create-name').value = '';
      ctx.autoSyncCloud();
      ctx.showToast(`Grupo criado! Código de convite: ${data.group.code}`);
    } catch (e) { ctx.showToast(e.message, true); }
  });

  $('btn-group-join')?.addEventListener('click', async () => {
    const state = ctx.getState();
    const list = ensureGroupsList(state);
    const code = ($('gp-join-code')?.value || '').trim().toUpperCase();
    if (code.length < 4) { ctx.showToast('Digite o código do grupo!', true); return; }
    if (!list.some((g) => g.code === code) && list.length >= MAX_ACTIVE_GROUPS) {
      ctx.showToast(`Limite de ${MAX_ACTIVE_GROUPS} grupos ativos atingido!`, true);
      return;
    }
    const draft = buildDraftPrivateGoal();
    if (!draft) return;
    try {
      const member = buildMemberSnapshot(state, draft.deadlineDate, draft);
      const data = await apiGroupPost({ action: 'join', code, memberId: member.id, member });
      applyGroupFromServer(data.group, draft);
      if ($('gp-join-code')) $('gp-join-code').value = '';
      ctx.autoSyncCloud();
      ctx.showToast(`Você entrou no grupo "${data.group.name}"!`);
    } catch (e) { ctx.showToast(e.message, true); }
  });

  $('btn-group-copy')?.addEventListener('click', () => {
    const code = getActiveSlot(ctx.getState())?.code;
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    ctx.showToast(`Código ${code} copiado! Envie para seus amigos.`);
  });

  $('btn-group-refresh')?.addEventListener('click', async () => {
    await syncGroupProgressSilent();
    await fetchGroup(false);
    ctx.showToast('Grupo sincronizado!');
  });

  $('btn-group-weighin')?.addEventListener('click', async () => {
    const state = ctx.getState();
    const list = ensureGroupsList(state);
    const slot = getActiveSlot(state);
    if (!slot) return;
    const wInfo = getGroupWeighInInfo(slot);
    if (!wInfo.canLog) {
      ctx.showToast(wInfo.alreadyThisWeek ? `Pesagem da semana já feita! Próxima: ${wInfo.dayName}.` : `Pesagem liberada toda ${wInfo.dayName}!`, true);
      return;
    }
    const val = Number($('gp-weighin-input')?.value);
    if (!val || val < 30 || val > 300) { ctx.showToast('Digite um peso válido em kg!', true); return; }
    const wk = getWeekKey(new Date());
    const today = getTodayKey();
    let anyHit = false;
    for (const g of list) {
      g.currentWeight = val;
      g.lastWeighInWeek = wk;
      const cg = cachedGroups.get(g.code);
      const plan = computePrivateGroupPlan(state, cg?.deadlineDate, g);
      const hitGoal = plan ? Number((g.startWeight - val).toFixed(2)) >= plan.expectedLossByNow * 0.85 : false;
      g.weighIns = g.weighIns || [];
      g.weighIns.unshift({ date: today, week: plan?.currentWeek || 1, weight: val, hitGoal });
      if (hitGoal) {
        g.destinyPoints = (g.destinyPoints || 0) + 1;
        anyHit = true;
      }
    }
    if (anyHit) {
      ctx.grantXpAndGold(80, 50);
      ctx.addEnergy(2);
      ctx.showToast('Pesagem dentro da meta! Barreira dos seus grupos enfraquecida (+80 XP)!');
    } else {
      ctx.showToast('Peso registrado e progresso dos seus grupos atualizado!');
    }
    if (state.persona?.active) {
      state.persona.currentWeight = val;
      state.persona.lastWeighInWeek = wk;
    }
    if ($('gp-weighin-input')) $('gp-weighin-input').value = '';
    mirrorActiveSlot(state);
    ctx.saveState(state);
    ctx.autoSyncCloud();
    await syncGroupProgressSilent();
    ctx.renderAll();
  });

  $('btn-group-newseason')?.addEventListener('click', async () => {
    const state = ctx.getState();
    const slot = getActiveSlot(state);
    if (!slot) return;
    if (!confirm('Iniciar uma Nova Temporada do Grupo? (Os integrantes continuam no grupo!)')) return;
    const d = new Date(Date.now() + 66 * 86400000);
    const nextDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    try {
      const data = await apiGroupPost({ action: 'new_season', code: slot.code, memberId: getOrCreatePlayerId(state), deadlineDate: nextDate });
      slot.startWeight = slot.currentWeight;
      slot.startDate = getTodayKey();
      slot.deadlineDate = nextDate;
      slot.destinyPoints = 0;
      slot.weighIns = [];
      applyGroupFromServer(data.group);
      ctx.showToast('Nova Temporada do Grupo iniciada!');
    } catch (e) { ctx.showToast(e.message, true); }
  });

  $('btn-group-leave')?.addEventListener('click', async () => {
    const state = ctx.getState();
    const list = ensureGroupsList(state);
    const slot = getActiveSlot(state);
    if (!slot) return;
    if (!confirm(`Sair do grupo "${slot.groupName || slot.code}"? A barreira e o HP do Dragão serão recalculados.`)) return;
    try {
      await apiGroupPost({ action: 'leave', code: slot.code, memberId: getOrCreatePlayerId(state) });
    } catch {}
    const idx = list.findIndex((g) => g.code === slot.code);
    if (idx >= 0) list.splice(idx, 1);
    cachedGroups.delete(slot.code);
    mirrorActiveSlot(state);
    ctx.saveState(state);
    ctx.autoSyncCloud();
    renderGroupRoyal();
    ctx.showToast('Você saiu do grupo.');
  });

  // Animação multi-frame do Dragão Co-op + sprites do grupo
  if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    setInterval(() => {
      if (document.hidden) return;
      const rankActive = $('tab-rank')?.classList.contains('active');
      const slot = getActiveSlot(ctx.getState());
      const cg = slot ? cachedGroups.get(slot.code) : null;
      if (!rankActive || activeRoyalSubtab !== 'group' || !cg) return;
      animFrame = (animFrame + 1) % 4;
      const cv = $('group-boss-canvas');
      if (cv) drawMobSprite(cv, 'hydra3', (cg.barrierPct ?? 100) <= 25 ? '#c084fc' : '#dc2626', true, animFrame);
    }, 380);
  }

  startPollingLoop();
}
