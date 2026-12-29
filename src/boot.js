// Healthy Quest RPG — boot: código pessoal obrigatório, auto-save na nuvem, prévia de cosméticos,
// contagem regressiva diária do Dragão do Sedentarismo e renome do chefe.
import { loadState, getTodayKey } from './storage.js';
import { calcPersonaPlan, HERO_TERRAINS, HERO_FRAMES, ACHIEVEMENTS, getHeroTier, SHOP_ITEMS } from './data.js';
import { drawHeroSprite, drawTerrainScene, drawMobSprite } from './sprites.js';
import { playCountdownSlam, playMobSound } from './audio.js';
import { pxIcon } from './icons.js';

const KEY = 'fitquest_32bit_save_v2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sanitize = (c) => String(c || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 36);
const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const writeLocal = (o) => localStorage.setItem(KEY, JSON.stringify(o));
const hasProgress = (s) => Boolean(s && (s.level > 1 || s.xp > 0 || s.waterTodayMl > 0 || s.persona?.active || (s.waterGoalDays || []).length > 0 || (s.ownedItems || []).length > 0 || (s.workouts || []).length > 0));
let pendingPush = false;
let dirty = false;

async function cloudGet(code, ms = 5000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(`/api/cloud-save?code=${encodeURIComponent(code)}`, { signal: ctl.signal, cache: 'no-store' });
    if (r.status === 404) return { status: 'none' };
    if (!r.ok) return { status: 'error' };
    const d = await r.json();
    return d.state ? { status: 'ok', state: d.state } : { status: 'none' };
  } catch { return { status: 'error' }; } finally { clearTimeout(t); }
}

/* ---------- Código pessoal obrigatório ---------- */
function askCode(local) {
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'modal-overlay hq-gate';
    ov.innerHTML = `<div class="pixel-card modal-box onboarding-box hq-gate-box">
      <div class="modal-sparkle">${pxIcon('cloud')} SALVAMENTO NA NUVEM</div>
      <div class="ob-icon-big" style="margin:6px 0;">${pxIcon('key')}</div>
      <h2 class="pixel-heading" style="margin-bottom:8px;">Escolha seu código pessoal</h2>
      <p class="helper-text" style="color:#f4f1ff;font-size:19px;">Salva seu progresso automaticamente na nuvem. Anote seu código!</p>
      <input id="hq-code" class="pixel-input" maxlength="32" placeholder="ex: gabriel-2026" autocomplete="off" autocapitalize="off" />
      <div id="hq-msg" class="history-sub" style="min-height:22px;color:#fde047;margin-bottom:8px;"></div>
      <div id="hq-choice" class="hidden"></div>
      <button id="hq-go" type="button" class="pixel-btn btn-primary full-width">${pxIcon('sword')} ENTRAR NO JOGO</button>
      <button id="hq-skip" type="button" class="mini-btn" style="margin-top:10px;width:100%;">Continuar sem nuvem agora (não recomendado)</button>
    </div>`;
    document.body.appendChild(ov);
    const q = (s) => ov.querySelector(s);
    const msg = (t) => { q('#hq-msg').textContent = t; };
    const finish = (chosen, code) => {
      writeLocal({ ...(chosen || {}), cloudCode: code, _savedAt: Date.now() });
      pendingPush = true;
      ov.remove();
      resolve();
    };
    q('#hq-skip').addEventListener('click', () => { ov.remove(); resolve(); });
    q('#hq-go').addEventListener('click', async () => {
      const code = sanitize(q('#hq-code').value);
      if (code.length < 4) { msg('Use pelo menos 4 letras ou números (sem espaços).'); return; }
      q('#hq-go').disabled = true;
      msg('Conectando à nuvem…');
      const res = await cloudGet(code, 7000);
      if (res.status === 'error') { msg('Sem conexão com a nuvem. Tente de novo.'); q('#hq-go').disabled = false; return; }
      let chosen = local;
      if (res.status === 'ok') {
        const cloudHas = hasProgress(res.state), localHas = hasProgress(local);
        if (cloudHas && localHas) {
          q('#hq-go').classList.add('hidden');
          q('#hq-skip').classList.add('hidden');
          const box = q('#hq-choice');
          box.classList.remove('hidden');
          box.innerHTML = `<div class="history-sub" style="margin-bottom:6px;">Achamos um save nesse código. Qual manter?</div>
            <div class="battle-controls">
              <button type="button" class="pixel-btn btn-water" data-pick="cloud">${pxIcon('cloud')} NUVEM<br>Nv ${res.state.level || 1}</button>
              <button type="button" class="pixel-btn btn-warning" data-pick="local">${pxIcon('phone')} ESTE APARELHO<br>Nv ${local.level || 1}</button>
            </div>`;
          box.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => finish(b.dataset.pick === 'cloud' ? res.state : local, code)));
          msg('');
          return;
        }
        if (cloudHas) chosen = res.state;
      }
      finish(chosen, code);
    });
  });
}

async function bootGate() {
  const local = readLocal();
  const code = sanitize(local?.cloudCode);
  if (code.length >= 4) {
    const res = await cloudGet(code);
    if (res.status === 'ok') {
      const cloudAt = res.state._savedAt || 0, localAt = local._savedAt || 0;
      if (cloudAt > localAt) writeLocal({ ...res.state, cloudCode: code });
      else if (localAt > cloudAt) pendingPush = true;
    } else if (res.status === 'none') pendingPush = true;
    return;
  }
  await askCode(local);
}

/* ---------- Auto-save na nuvem ---------- */
function setPill() {
  const t = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const a = document.getElementById('cloud-sync-status');
  const b = document.getElementById('royal-cloud-pill');
  if (a) a.textContent = `Nuvem ${t} OK`;
  if (b) b.textContent = `Nuvem ${t} OK`;
}

async function pushCloud(useBeacon = false) {
  const s = readLocal();
  const code = sanitize(s?.cloudCode);
  if (!s || code.length < 4) return;
  const body = JSON.stringify({ code, state: s });
  dirty = false;
  if (useBeacon && body.length < 60000 && navigator.sendBeacon) {
    if (navigator.sendBeacon('/api/cloud-save', new Blob([body], { type: 'application/json' }))) return;
  }
  try {
    const r = await fetch('/api/cloud-save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 60000 });
    if (r.ok) setPill(); else dirty = true;
  } catch { dirty = true; }
}

function setupAutoSave() {
  let timer = null;
  window.addEventListener('hq-saved', () => {
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(() => pushCloud(), 4000);
  });
  const flush = () => { if (dirty || pendingPush) { clearTimeout(timer); pendingPush = false; pushCloud(true); } };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);
  window.addEventListener('online', () => pushCloud());
  if (pendingPush) { pendingPush = false; pushCloud(); }
}

/* ---------- Renome do chefe ---------- */
const RENAMES = [
  [/DRAG[ÃA]O TRIC[ÉE]FALO ROYAL/g, 'DRAGÃO DO SEDENTARISMO'],
  [/Drag[ãa]o Tric[ée]falo Royal/g, 'Dragão do Sedentarismo'],
  [/Drag[ãa]o Royal/g, 'Dragão do Sedentarismo']
];
function fixNode(node) {
  if (node.nodeType === 3) {
    const before = node.nodeValue;
    let after = before;
    for (const [re, v] of RENAMES) after = after.replace(re, v);
    if (after !== before) node.nodeValue = after;
  } else if (node.nodeType === 1) {
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) fixNode(n);
  }
}
function setupBossRename() {
  fixNode(document.body);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'characterData') fixNode(m.target);
      else m.addedNodes.forEach(fixNode);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
}

/* ---------- Prévia de terrenos e molduras (inclusive bloqueados) ---------- */
function openPreview() {
  const s = loadState();
  const tier = getHeroTier(s.level);
  const armor = SHOP_ITEMS.find((i) => i.id === s.equipped?.armor);
  const weapon = SHOP_ITEMS.find((i) => i.id === s.equipped?.weapon);
  const heroOpts = { tierIndex: tier.spriteTier, custom: s.custom, armorColors: armor?.colors || null, weaponColors: weapon?.colors || null, hasAura: (s.streakWeeks || 0) >= 1 };
  const ov = document.createElement('div');
  ov.className = 'modal-overlay';
  ov.innerHTML = `<div class="pixel-card modal-box hq-prev-box">
    <div class="card-header"><span class="pixel-subheading">${pxIcon('eye')} PRÉVIA DE COSMÉTICOS</span><button type="button" class="mini-btn" id="hq-prev-x">${pxIcon('cross')}</button></div>
    <p class="helper-text">Prévia de todos os cenários e molduras (inclusive bloqueados).</p>
    <div class="pixel-label" style="margin:6px 0;">${pxIcon('terrain')} TERRENOS</div><div class="hq-prev-grid" id="hq-pt"></div>
    <div class="pixel-label" style="margin:12px 0 6px;">${pxIcon('frame')} MOLDURAS</div><div class="hq-prev-grid" id="hq-pf"></div>
  </div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.querySelector('#hq-prev-x').addEventListener('click', close);
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });

  const makeCard = (kind, item) => {
    const ach = ACHIEVEMENTS.find((a) => a.id === item.unlockAch);
    const unlocked = !ach || ach.getVal(s) >= ach.target;
    const card = document.createElement('div');
    card.className = 'hq-prev-card';
    const stage = document.createElement('div');
    stage.className = `hq-prev-stage${kind === 'frame' ? ` frame-${item.id}` : ''}`;
    const bg = document.createElement('canvas');
    bg.width = 320; bg.height = 200; bg.className = 'hq-prev-bg pixel-sprite';
    drawTerrainScene(bg, kind === 'terrain' ? item.id : (s.custom?.terrain || 'academia'));
    const hero = document.createElement('canvas');
    hero.width = 96; hero.height = 96; hero.className = 'hq-prev-hero pixel-sprite';
    drawHeroSprite(hero, heroOpts);
    stage.append(bg, hero);
    if (kind === 'frame') {
      const em = document.createElement('span');
      em.className = 'hq-prev-emblem'; em.innerHTML = pxIcon(item.emblem || 'hero');
      stage.appendChild(em);
    }
    const info = document.createElement('div');
    const cur = ach ? Math.min(ach.target, ach.getVal(s)) : 0;
    info.innerHTML = `<strong>${pxIcon(unlocked ? 'check' : 'lock')} ${item.label}</strong>
      <div class="history-sub" style="font-size:14px;">${unlocked ? `Desbloqueado! Use em ${pxIcon('palette')} Visual` : `${pxIcon(ach.icon)} ${ach.title} (${cur}/${ach.target})`}</div>`;
    card.append(stage, info);
    return card;
  };
  const gt = ov.querySelector('#hq-pt'), gf = ov.querySelector('#hq-pf');
  HERO_TERRAINS.forEach((t) => gt.appendChild(makeCard('terrain', t)));
  HERO_FRAMES.forEach((f) => gf.appendChild(makeCard('frame', f)));
}

function setupPreviewButton() {
  const box = document.querySelector('#heropanel-customize .custom-box');
  if (!box || document.getElementById('hq-open-preview')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'hq-open-preview';
  btn.className = 'pixel-btn btn-water full-width';
  btn.style.marginBottom = '10px';
  btn.innerHTML = `${pxIcon('eye')} PRÉVIA DE TODOS OS TERRENOS E MOLDURAS`;
  btn.addEventListener('click', openPreview);
  box.prepend(btn);
}

/* ---------- Animação diária da contagem regressiva ---------- */
function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

async function showCountdown(prev, plan) {
  const urgent = plan.daysLeft <= 7;
  const ov = document.createElement('div');
  ov.className = `hq-cd${urgent ? ' urgent' : ''}`;
  ov.innerHTML = `<div class="hq-cd-flash"></div>
    <canvas class="hq-cd-dragon pixel-sprite" width="192" height="192"></canvas>
    <div class="hq-cd-label">O DRAGÃO DO SEDENTARISMO CHEGA EM</div>
    <div class="hq-cd-num">${prev}</div>
    <div class="hq-cd-unit">DIAS</div>
    <div class="hq-cd-msg"></div>
    <div class="hq-cd-tap">toque para continuar</div>`;
  document.body.appendChild(ov);
  drawMobSprite(ov.querySelector('canvas'), 'hydra3', urgent ? '#dc2626' : '#b91c1c', true);
  const num = ov.querySelector('.hq-cd-num'), unit = ov.querySelector('.hq-cd-unit'), msg = ov.querySelector('.hq-cd-msg'), tap = ov.querySelector('.hq-cd-tap'), flash = ov.querySelector('.hq-cd-flash');
  let closed = false, canClose = false;
  const close = () => { if (closed || !canClose) return; closed = true; ov.classList.add('out'); setTimeout(() => ov.remove(), 450); };
  ov.addEventListener('click', close);

  await sleep(1200);
  const steps = prev - plan.daysLeft;
  const gap = steps > 6 ? 150 : 620;
  for (let d = prev - 1; d >= plan.daysLeft; d--) {
    num.textContent = d;
    unit.textContent = d === 1 ? 'DIA' : 'DIAS';
    restart(num, 'slam'); restart(ov, 'shake'); restart(flash, 'go');
    playCountdownSlam();
    if (d === plan.daysLeft) playMobSound('hydra3', true);
    if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(urgent ? [70, 40, 140] : 70);
    await sleep(gap);
  }
  const n = plan.daysLeft;
  if (n === 0) { num.textContent = '0'; msg.textContent = 'É HOJE! O Dragão do Sedentarismo chegou. Prepare-se para a batalha final!'; }
  else if (n <= 3) msg.textContent = `Restam só ${n} dia(s)! Ele já ruge na sua porta. Treine e beba água hoje!`;
  else if (n <= 7) msg.textContent = 'Última semana! Cada treino e cada gole d\'água enfraquecem a barreira dele.';
  else msg.textContent = `Barreira do dragão: ${plan.bossBarrierPct}% • Sua meta: ${plan.progressPct}%.`;
  msg.classList.add('show');
  await sleep(1300);
  canClose = true;
  tap.classList.add('show');
  await sleep(5000);
  close();
}

function maybeCountdown() {
  const s = loadState();
  if (!s.onboardingDone) return;
  const plan = calcPersonaPlan(s.persona);
  if (!plan) return;
  const today = getTodayKey();
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem('hq_countdown') || 'null'); } catch { seen = null; }
  if (seen?.date === today) return;
  const prev = seen && typeof seen.daysLeft === 'number' && seen.daysLeft > plan.daysLeft ? seen.daysLeft : plan.daysLeft + 1;
  localStorage.setItem('hq_countdown', JSON.stringify({ date: today, daysLeft: plan.daysLeft }));
  showCountdown(prev, plan);
}

const APK_DOWNLOAD_URL = 'https://github.com/Gabriel-Barboza/healthy-quest-rpg/releases/latest/download/HealthyQuestRPG.apk';
const LATEST_APK_VERSION = '1.34.0';

function isOlderVersion(cur, latest) {
  const a = String(cur || '').split('.').map((n) => parseInt(n, 10) || 0);
  const b = String(latest || '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] || 0, y = b[i] || 0;
    if (x < y) return true;
    if (x > y) return false;
  }
  return false;
}

function syncAndroidBridge() {
  const s = readLocal();
  if (!s || !window.AndroidBridge) return;
  try {
    if (typeof window.AndroidBridge.syncStateJson === 'function') {
      window.AndroidBridge.syncStateJson(JSON.stringify(s));
    }
    const code = sanitize(s?.cloudCode);
    if (code.length >= 4 && typeof window.AndroidBridge.setCloudCode === 'function') {
      window.AndroidBridge.setCloudCode(code);
    }
  } catch {}
}

function setupInstallBanner() {
  const ua = navigator.userAgent || '';
  const isApk = ua.includes('HealthyQuestAPK') || Boolean(window.AndroidBridge);
  const isStandalone = window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;
  if (isApk) return;

  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  if (!isAndroid && !(isIOS && !isStandalone)) return;

  const dismissedAt = Number(localStorage.getItem('hq_install_dismissed') || 0);
  if (Date.now() - dismissedAt < 3 * 86400000) return;

  const bar = document.createElement('div');
  bar.id = 'hq-install-banner';
  bar.className = 'hq-install-banner';
  if (isAndroid) {
    bar.innerHTML = `<div class="hq-ib-text"><strong>${pxIcon('phone')} App Android (.APK)</strong><span>Widgets vivos na tela inicial + notificações nativas!</span></div>
      <div class="hq-ib-actions"><a href="${APK_DOWNLOAD_URL}" class="pixel-btn btn-primary" style="text-decoration:none;">BAIXAR APK</a><button type="button" class="mini-btn" id="hq-ib-close">${pxIcon('cross')}</button></div>`;
  } else {
    bar.innerHTML = `<div class="hq-ib-text"><strong>${pxIcon('phone')} Instale no iPhone</strong><span>Toque em <strong>Compartilhar</strong> → <strong>Adicionar à Tela de Início</strong>!</span></div>
      <div class="hq-ib-actions"><button type="button" class="mini-btn" id="hq-ib-close">OK</button></div>`;
  }
  const clockBar = document.getElementById('morning-clock-bar');
  if (clockBar && clockBar.parentNode) clockBar.parentNode.insertBefore(bar, clockBar.nextSibling);
  bar.querySelector('#hq-ib-close')?.addEventListener('click', () => {
    localStorage.setItem('hq_install_dismissed', String(Date.now()));
    bar.remove();
  });
}

function updateWidgetLinks() {
  const s = readLocal();
  const code = sanitize(s?.cloudCode);
  syncAndroidBridge();
  if (code.length < 4) return;
  document.querySelectorAll('#tab-config a[href^="./widget-"]').forEach((a) => {
    const base = a.getAttribute('href').split('?')[0];
    a.setAttribute('href', `${base}?code=${encodeURIComponent(code)}`);
  });
}

function ensureApkPanel() {
  let panel = document.getElementById('apk-panel');
  if (panel) return panel;
  const cfg = document.getElementById('tab-config');
  if (!cfg) return null;
  panel = document.createElement('div');
  panel.id = 'apk-panel';
  panel.className = 'pixel-card hidden';
  panel.innerHTML = `<div class="card-header"><h2 class="pixel-subheading">${pxIcon('phone')} APP ANDROID</h2><span id="apk-version" class="muted-tag">v?</span></div>
    <div class="battle-controls">
      <button type="button" id="btn-apk-update" class="pixel-btn btn-primary full-span">${pxIcon('refresh')} ATUALIZAR APP</button>
      <button type="button" id="btn-apk-notif-test" class="pixel-btn btn-warning">${pxIcon('bell')} TESTAR AVISO</button>
      <button type="button" id="btn-apk-notif-settings" class="pixel-btn btn-secondary">${pxIcon('config')} PERMISSÕES</button>
      <button type="button" id="btn-apk-battery" class="pixel-btn btn-water full-span">${pxIcon('battery')} LIBERAR BATERIA (AVISOS EM 2º PLANO)</button>
    </div>
    <div id="apk-status" class="history-sub" style="margin-top:8px;min-height:22px;"></div>`;
  cfg.insertBefore(panel, cfg.children[2] || null);
  return panel;
}

function setupApkPanel() {
  const br = window.AndroidBridge;
  if (!br) return;
  const panel = ensureApkPanel();
  if (!panel) return;
  panel.classList.remove('hidden');
  const status = document.getElementById('apk-status');
  window.hqApkStatus = (m) => { if (status) status.textContent = m; };
  window.hqNotifyApkUpdate = (remoteVer) => {
    const cleanVer = String(remoteVer || '').replace(/[^0-9.]/g, '');
    if (!cleanVer) return;
    const triggerUpdate = () => {
      if (typeof br.checkUpdate === 'function') {
        window.hqApkStatus('Baixando atualização…');
        br.checkUpdate();
      } else {
        window.open(APK_DOWNLOAD_URL, '_blank');
      }
      document.getElementById('hq-apk-update-banner')?.remove();
    };
    if (!document.getElementById('hq-apk-update-banner')) {
      const bar = document.createElement('div');
      bar.id = 'hq-apk-update-banner';
      bar.className = 'hq-install-banner';
      bar.style.borderColor = '#4ade80';
      bar.innerHTML = `<div class="hq-ib-text"><strong>${pxIcon('refresh')} Nova versão v${cleanVer}</strong><span>Atualização do APK disponível!</span></div>
        <div class="hq-ib-actions"><button type="button" class="pixel-btn btn-primary" id="hq-upd-now">ATUALIZAR</button><button type="button" class="mini-btn" id="hq-upd-close">${pxIcon('cross')}</button></div>`;
      const clockBar = document.getElementById('morning-clock-bar');
      if (clockBar && clockBar.parentNode) clockBar.parentNode.insertBefore(bar, clockBar.nextSibling);
      else document.body.prepend(bar);
      bar.querySelector('#hq-upd-now')?.addEventListener('click', triggerUpdate);
      bar.querySelector('#hq-upd-close')?.addEventListener('click', () => bar.remove());
    }
    // Toast clicável flutuante (pointer-events:auto!) — tocar já começa a baixar na hora!
    const tc = document.getElementById('toast-container');
    if (tc && !document.getElementById('hq-apk-update-toast')) {
      const t = document.createElement('div');
      t.id = 'hq-apk-update-toast';
      t.className = 'toast is-clickable';
      t.style.borderColor = '#4ade80';
      t.style.pointerEvents = 'auto';
      t.style.cursor = 'pointer';
      t.textContent = `Nova versão do APK (v${cleanVer}) disponível! Toque aqui para baixar agora.`;
      t.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        t.textContent = `Iniciando download da v${cleanVer}...`;
        triggerUpdate();
        setTimeout(() => t.remove(), 3500);
      });
      tc.appendChild(t);
      setTimeout(() => { if (t.parentNode && !t.textContent.startsWith('Iniciando')) t.remove(); }, 9000);
    }
  };
  const ver = document.getElementById('apk-version');
  let installedVer = '';
  try {
    if (br.appVersion) {
      installedVer = String(br.appVersion() || '').trim();
      if (ver) ver.textContent = `v${installedVer}`;
    }
  } catch {}

  // Funciona em qualquer versão já instalada do APK (sem depender do nativo!)
  if (installedVer && isOlderVersion(installedVer, LATEST_APK_VERSION)) {
    window.hqNotifyApkUpdate(LATEST_APK_VERSION);
  } else if (installedVer) {
    fetch('https://api.github.com/repos/Gabriel-Barboza/healthy-quest-rpg/releases/tags/latest-apk', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const m = String(d?.body || '').match(/VERSION=([0-9.]+)/);
        if (m && isOlderVersion(installedVer, m[1])) window.hqNotifyApkUpdate(m[1]);
      })
      .catch(() => {});
  }

  const pushPrefs = () => {
    try {
      const w = Number(document.getElementById('notif-water-interval')?.value || 60);
      const t = document.getElementById('notif-workout-time')?.value || '18:00';
      br.setReminderPrefs && br.setReminderPrefs(w, t);
    } catch {}
  };
  pushPrefs();
  document.getElementById('notif-water-interval')?.addEventListener('change', pushPrefs);
  document.getElementById('notif-workout-time')?.addEventListener('change', pushPrefs);

  const on = (id, fn) => document.getElementById(id)?.addEventListener('click', () => { try { fn(); } catch (e) { window.hqApkStatus(String(e)); } });
  on('btn-apk-update', () => {
    if (typeof br.checkUpdate === 'function') {
      window.hqApkStatus('Verificando atualização…');
      br.checkUpdate();
    } else {
      window.hqApkStatus('Sua versão do APK é antiga. Abrindo download direto da nova versão…');
      window.open(APK_DOWNLOAD_URL, '_blank');
    }
  });
  on('btn-apk-notif-test', () => { pushPrefs(); br.testNotification(); });
  on('btn-apk-notif-settings', () => br.openNotificationSettings());
  on('btn-apk-battery', () => br.openBatterySettings());

  // No APK, "Ativar notificações" do navegador não serve: usa o canal nativo.
  const en = document.getElementById('btn-enable-notifs');
  if (en) {
    en.addEventListener('click', (e) => { e.stopImmediatePropagation(); pushPrefs(); br.testNotification(); }, true);
    en.innerHTML = `${pxIcon('bell')} ATIVAR AVISOS NATIVOS (TESTE)`;
  }
  const tn = document.getElementById('btn-test-notif');
  if (tn) tn.addEventListener('click', (e) => { e.stopImmediatePropagation(); br.testNotification(); }, true);
}

function setupDeepLinkHelper() {
  const apply = (tabName) => {
    if (!tabName || !document.getElementById(`tab-${tabName}`)) return;
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
    document.querySelector(`.nav-btn[data-tab="${tabName}"]`)?.click();
  };
  if (typeof window.hqSwitchTab !== 'function') window.hqSwitchTab = apply;
  const t = new URLSearchParams(window.location.search).get('tab');
  if (t) apply(t);
}

const HELP_TOPICS = {
  evo: { title: 'Evolução do Herói', body: '12 estágios visuais do Nível 1 ao 60. Conforme você treina e sobe de nível, seu personagem ganha ombreiras, capa, coroa, asas e halo.' },
  shop: { title: 'Loja & Forja ∞', body: '28 equipamentos (armaduras, armas e amuletos) liberados por nível para manter o equilíbrio. Na Forja ∞ você pode evoluir cada slot sem limite.' },
  workout: { title: 'Treino Híbrido & Atributos', body: 'Atributos: FOR = Força, RES = Resistência, VIT = Vitalidade, AGI = Agilidade. Registre 1 sessão por dia. Para somar 2 ou mais treinos (ex: Musculação + HIIT), escolha cada um e toque em + ADICIONAR no Treino Híbrido antes de concluir.' },
  map: { title: 'Arquipélago Royal', body: '7 ilhas temáticas com 20 fases cada (140 no total). Limite de 2 fases por dia para acompanhar seu hábito real. Treinar e beber água recarregam Energia.' },
  ach: { title: 'Conquistas & Cosméticos', body: '20 conquistas ligadas à rotina de 66 dias, água, receitas, combos e chefes. Cada uma desbloqueia cenários e molduras novas para o Herói.' },
  water: { title: 'Checklist de Água', body: 'Recompensas ao bater 25%, 50% (+1 poção), 75% (+1 Energia) e 100% (+1 poção +1 Energia) da sua meta diária. Beber 50% antes das 12:30 dá bônus matinal.' },
  royal: { title: 'Modo Royal', body: 'Meta real de peso com prazo final contra o Dragão do Sedentarismo. Treinos e água fortalecem seu Herói, mas perder peso nas pesagens semanais (1x/semana) é o que quebra a Barreira do Dragão.' },
  cloud: { title: 'Salvamento na Nuvem', body: 'Seu código pessoal salva o progresso automaticamente na nuvem. Anote-o para restaurar tudo em outro aparelho.' },
  notifs: { title: 'Notificações', body: 'No APK os avisos são nativos (Config -> App Android). No navegador, você também pode baixar os alarmes .ics para o Google Agenda.' },
  widgets: { title: 'APK & Widgets', body: 'No Android, baixe o APK para usar os 4 widgets vivos na tela inicial (Missões, Treino, Água e Royal). No iPhone, use Compartilhar -> Tela de Início.' }
};

function setupHelpButtons() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.help-dot');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const topic = HELP_TOPICS[btn.dataset.help];
    if (!topic) return;
    document.getElementById('hq-help-overlay')?.remove();
    const ov = document.createElement('div');
    ov.id = 'hq-help-overlay';
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="pixel-card modal-box hq-help-box">
      <div class="card-header"><span class="pixel-subheading">? ${topic.title}</span><button type="button" class="mini-btn" id="hq-help-x">${pxIcon('cross')}</button></div>
      <p class="hq-help-body">${topic.body}</p>
      <button type="button" class="pixel-btn btn-primary full-width" id="hq-help-ok">ENTENDI</button>
    </div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.querySelector('#hq-help-x')?.addEventListener('click', close);
    ov.querySelector('#hq-help-ok')?.addEventListener('click', close);
    ov.addEventListener('click', (ev) => { if (ev.target === ov) close(); });
  });
}

/* ---------- Início ---------- */
await bootGate();
await import('./app.js');
setupAutoSave();
setupBossRename();
setupPreviewButton();
setupInstallBanner();
setupApkPanel();
setupDeepLinkHelper();
setupHelpButtons();
updateWidgetLinks();
window.addEventListener('hq-saved', updateWidgetLinks);
maybeCountdown();
