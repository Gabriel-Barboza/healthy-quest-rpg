// Cloud sync helper for widgets (?code=SEU-CODIGO) — saves isolados por código (sem mesclar).
import { loadState, saveState } from './storage.js';

function getCodeFromUrlOrState(state) {
  const param = new URLSearchParams(window.location.search).get('code');
  const raw = (param || state?.cloudCode || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 36);
  return raw.length >= 4 ? raw : '';
}

export async function syncWidgetFromCloud() {
  let state = loadState();
  const code = getCodeFromUrlOrState(state);
  if (!code) return state;
  try {
    const res = await fetch(`/api/cloud-save?code=${encodeURIComponent(code)}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data?.state) {
        state = { ...data.state, cloudCode: code };
        saveState(state);
      }
    }
  } catch {}
  return state;
}

export async function pushWidgetToCloud(state) {
  const code = getCodeFromUrlOrState(state);
  if (!code) return;
  try {
    const toSend = { ...state, cloudCode: code };
    await fetch('/api/cloud-save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, state: toSend }),
      keepalive: true
    });
  } catch {}
}
