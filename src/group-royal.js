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

let ctx = null;
let activeRoyalSubtab = 'solo'; // 'solo' | 'group'
let cachedGroup = null;
let pollTimer = null;
let animFrame = 0;
let raidBusy = false;

const $ = (id) => document.getElementById(id);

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

function computePrivateGroupPlan(state, effectiveDeadline = null) {
  const g = state.royalGroup || {};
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

function buildMemberSnapshot(state, overrideDeadline = null) {
  const id = getOrCreatePlayerId(state);
  const tier = getHeroTier(state.level);
  const combat = ctx.getHeroCombatStats();
  const mood = getHeroMoodState(state);
  const armor = SHOP_ITEMS.find((i) => i.id === state.equipped?.armor);
  const weapon = SHOP_ITEMS.find((i) => i.id === state.equipped?.weapon);
  const today = getTodayKey();
  const trainedToday = (state.workouts || []).some((w) => w.date === today);
  const waterPct = Math.min(100, Math.round(((state.waterTodayMl || 0) / Math.max(1, state.waterGoalMl || 2000)) * 100));
  const plan = computePrivateGroupPlan(state, overrideDeadline);
  const lastW = (state.royalGroup?.weighIns || [])[0];
  return {
    id,
    name: state.name || 'Herói',
    level: state.level || 1,
    rank: tier.rank,
    progressPct: plan ? plan.progressPct : 0,
    destinyPoints: state.royalGroup?.destinyPoints || 0,
    weekHitGoal: Boolean(lastW?.hitGoal),
    trainedToday,
    waterPct,
    moodId: mood.id,
    moodIcon: mood.iconKey || 'moodNormal',
    moodLabel: mood.label,
    deadlineDate: overrideDeadline || state.royalGroup?.deadlineDate || null,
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

async function fetchGroup(silent = true) {
  const state = ctx.getState();
  const code = state.royalGroup?.code;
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

function applyGroupFromServer(group) {
  if (!group) return;
  cachedGroup = group;
  const state = ctx.getState();
  const myId = getOrCreatePlayerId(state);
  const amInGroup = (group.members || []).some((m) => m.id === myId);
  if (!amInGroup && state.royalGroup?.code === group.code) {
    state.royalGroup.code = '';
    state.royalGroup.groupName = '';
    state.royalGroup.groupDeadlineDate = null;
    cachedGroup = null;
    ctx.saveState(state);
    ctx.showToast('Você foi removido do grupo pelo Líder.', true);
    renderGroupRoyal();
    return;
  }
  state.royalGroup.code = group.code;
  state.royalGroup.groupName = group.name;
  state.royalGroup.groupDeadlineDate = group.deadlineDate;
  state.royalGroup.cachedMemberCount = (group.members || []).length;
  state.royalGroup.cachedBarrierPct = group.barrierPct ?? 100;

  // Vitória Co-op detectada! Recompensa única por temporada (+800 XP, +600 Ouro, Conquista + Moldura Guilda Real)
  if (group.boss?.defeated && (state.royalGroup.rewardClaimedSeason || 0) < (group.season || 1)) {
    state.royalGroup.rewardClaimedSeason = group.season || 1;
    state.royalGroupBossesDefeated = (state.royalGroupBossesDefeated || 0) + 1;
    ctx.grantXpAndGold(800, 600, false);
    ctx.addEnergy(4);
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
  const code = state.royalGroup?.code;
  if (!code) return;
  try {
    const member = buildMemberSnapshot(state);
    const data = await apiGroupPost({ action: 'sync', code, memberId: member.id, member });
    if (data.group) applyGroupFromServer(data.group);
  } catch (err) {
    if (err?.kicked) {
      state.royalGroup.code = '';
      cachedGroup = null;
      ctx.saveState(state);
      renderGroupRoyal();
    }
  }
}

/**
 * Chamado quando o usuário registra pesagem no Royal Solo — mantém o Grupo sincronizado!
 */
export function syncGroupWeighInFromSolo(newWeight) {
  if (!ctx) return;
  const state = ctx.getState();
  const g = state.royalGroup;
  if (!g?.code) return;
  g.currentWeight = newWeight;
  g.lastWeighInWeek = getWeekKey(new Date());
  const plan = computePrivateGroupPlan(state);
  const hitGoal = plan ? Number((g.startWeight - newWeight).toFixed(2)) >= plan.expectedLossByNow * 0.85 : false;
  g.weighIns = g.weighIns || [];
  g.weighIns.unshift({ date: getTodayKey(), week: plan?.currentWeek || 1, weight: newWeight, hitGoal });
  if (hitGoal) g.destinyPoints = (g.destinyPoints || 0) + 1;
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

  const setupBox = $('group-setup-panel');
  const activeBox = $('group-active-panel');
  const code = state.royalGroup?.code;

  if (!code) {
    setupBox?.classList.remove('hidden');
    activeBox?.classList.add('hidden');
    // Pré-preenche com os dados do Solo se disponíveis
    if ($('gp-weight') && !$('gp-weight').dataset.touched) {
      $('gp-weight').value = state.persona?.currentWeight || state.royalGroup?.startWeight || 90;
    }
    if ($('gp-loss') && !$('gp-loss').dataset.touched) {
      $('gp-loss').value = state.persona?.goalLossKg || state.royalGroup?.goalLossKg || 6;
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

  if (!cachedGroup) {
    if ($('group-loading-msg')) $('group-loading-msg').classList.remove('hidden');
    fetchGroup(true);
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
  const myPlan = computePrivateGroupPlan(state, group.deadlineDate);
  if (myPlan) {
    if ($('group-my-start')) $('group-my-start').textContent = `${Number(state.royalGroup.startWeight).toFixed(1)} kg`;
    if ($('group-my-current')) $('group-my-current').textContent = `${Number(state.royalGroup.currentWeight).toFixed(1)} kg`;
    if ($('group-my-target')) $('group-my-target').textContent = `${myPlan.targetWeight} kg`;
    if ($('group-my-week-target')) $('group-my-week-target').textContent = `${myPlan.thisWeekTarget} kg`;
    if ($('group-my-prog-txt')) $('group-my-prog-txt').textContent = `${myPlan.progressPct}% (-${myPlan.actualLoss} kg)`;
    if ($('group-my-prog-fill')) $('group-my-prog-fill').style.width = `${myPlan.progressPct}%`;
  }
  const wInfo = getGroupWeighInInfo(state.royalGroup);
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
    if (!rankActive || activeRoyalSubtab !== 'group') return;
    const state = ctx.getState();
    if (!state.royalGroup?.code) return;
    const raidStatus = cachedGroup?.raid?.status;
    // Durante Lobby ou Raid ao vivo, atualiza a cada 2s; fora da Raid, a cada 10s
    if (raidStatus === 'lobby' || raidStatus === 'fighting') {
      fetchGroup(true);
    } else if (Date.now() - (cachedGroup?._lastPoll || 0) >= 10000) {
      if (cachedGroup) cachedGroup._lastPoll = Date.now();
      fetchGroup(true);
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

  const savePrivateGoal = (state) => {
    const startW = Number($('gp-weight')?.value) || 90;
    const lossKg = Math.max(0.5, Number($('gp-loss')?.value) || 6);
    const deadline = $('gp-deadline')?.value;
    const weighDay = Number($('gp-weighin-day')?.value ?? 1);
    if (!deadline) { ctx.showToast('Escolha sua data limite!', true); return false; }
    state.royalGroup.startWeight = startW;
    state.royalGroup.currentWeight = startW;
    state.royalGroup.goalLossKg = lossKg;
    state.royalGroup.startDate = getTodayKey();
    state.royalGroup.deadlineDate = deadline;
    state.royalGroup.weighInDay = weighDay;
    state.royalGroup.destinyPoints = 0;
    state.royalGroup.weighIns = [];
    state.royalGroup.lastWeighInWeek = null;
    return true;
  };

  $('btn-group-create')?.addEventListener('click', async () => {
    const state = ctx.getState();
    const gName = ($('gp-create-name')?.value || '').trim() || 'Guilda Royal';
    if (!savePrivateGoal(state)) return;
    try {
      const member = buildMemberSnapshot(state);
      const data = await apiGroupPost({ action: 'create', groupName: gName, member });
      applyGroupFromServer(data.group);
      ctx.autoSyncCloud();
      ctx.showToast(`Grupo criado! Código de convite: ${data.group.code}`);
    } catch (e) { ctx.showToast(e.message, true); }
  });

  $('btn-group-join')?.addEventListener('click', async () => {
    const state = ctx.getState();
    const code = ($('gp-join-code')?.value || '').trim().toUpperCase();
    if (code.length < 4) { ctx.showToast('Digite o código do grupo!', true); return; }
    if (!savePrivateGoal(state)) return;
    try {
      const member = buildMemberSnapshot(state);
      const data = await apiGroupPost({ action: 'join', code, memberId: member.id, member });
      applyGroupFromServer(data.group);
      ctx.autoSyncCloud();
      ctx.showToast(`Você entrou no grupo "${data.group.name}"!`);
    } catch (e) { ctx.showToast(e.message, true); }
  });

  $('btn-group-copy')?.addEventListener('click', () => {
    const code = cachedGroup?.code || ctx.getState().royalGroup?.code;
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
    const g = state.royalGroup;
    const wInfo = getGroupWeighInInfo(g);
    if (!wInfo.canLog) {
      ctx.showToast(wInfo.alreadyThisWeek ? `Pesagem da semana já feita! Próxima: ${wInfo.dayName}.` : `Pesagem liberada toda ${wInfo.dayName}!`, true);
      return;
    }
    const val = Number($('gp-weighin-input')?.value);
    if (!val || val < 30 || val > 300) { ctx.showToast('Digite um peso válido em kg!', true); return; }
    g.currentWeight = val;
    g.lastWeighInWeek = getWeekKey(new Date());
    const plan = computePrivateGroupPlan(state, cachedGroup?.deadlineDate);
    const hitGoal = plan ? Number((g.startWeight - val).toFixed(2)) >= plan.expectedLossByNow * 0.85 : false;
    g.weighIns = g.weighIns || [];
    g.weighIns.unshift({ date: getTodayKey(), week: plan?.currentWeek || 1, weight: val, hitGoal });
    if (hitGoal) {
      g.destinyPoints = (g.destinyPoints || 0) + 1;
      ctx.grantXpAndGold(80, 50);
      ctx.addEnergy(2);
      ctx.showToast('Pesagem dentro da meta! Barreira do Dragão enfraquecida (+80 XP)!');
    } else {
      ctx.showToast('Peso registrado e progresso do grupo atualizado!');
    }
    // Sincroniza também com o Royal Solo se estiver ativo!
    if (state.persona?.active) {
      state.persona.currentWeight = val;
      state.persona.lastWeighInWeek = g.lastWeighInWeek;
    }
    if ($('gp-weighin-input')) $('gp-weighin-input').value = '';
    ctx.saveState(state);
    ctx.autoSyncCloud();
    await syncGroupProgressSilent();
    ctx.renderAll();
  });

  $('btn-group-newseason')?.addEventListener('click', async () => {
    const state = ctx.getState();
    if (!cachedGroup) return;
    if (!confirm('Iniciar uma Nova Temporada do Grupo? (Os integrantes continuam no grupo!)')) return;
    const d = new Date(Date.now() + 66 * 86400000);
    const nextDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    try {
      const data = await apiGroupPost({ action: 'new_season', code: cachedGroup.code, memberId: getOrCreatePlayerId(state), deadlineDate: nextDate });
      state.royalGroup.startWeight = state.royalGroup.currentWeight;
      state.royalGroup.startDate = getTodayKey();
      state.royalGroup.deadlineDate = nextDate;
      state.royalGroup.destinyPoints = 0;
      state.royalGroup.weighIns = [];
      applyGroupFromServer(data.group);
      ctx.showToast('Nova Temporada do Grupo iniciada!');
    } catch (e) { ctx.showToast(e.message, true); }
  });

  $('btn-group-leave')?.addEventListener('click', async () => {
    const state = ctx.getState();
    const code = state.royalGroup?.code;
    if (!code) return;
    if (!confirm('Sair do Grupo Royal? A barreira e o HP do Dragão serão recalculados.')) return;
    try {
      await apiGroupPost({ action: 'leave', code, memberId: getOrCreatePlayerId(state) });
    } catch {}
    state.royalGroup.code = '';
    state.royalGroup.groupName = '';
    state.royalGroup.groupDeadlineDate = null;
    cachedGroup = null;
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
      if (!rankActive || activeRoyalSubtab !== 'group' || !cachedGroup) return;
      animFrame = (animFrame + 1) % 4;
      const cv = $('group-boss-canvas');
      if (cv) drawMobSprite(cv, 'hydra3', (cachedGroup.barrierPct ?? 100) <= 25 ? '#c084fc' : '#dc2626', true, animFrame);
    }, 380);
  }

  startPollingLoop();
}
