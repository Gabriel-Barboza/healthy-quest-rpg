// Cloud sync helper for widgets (?code=SEU-CODIGO) with conflict-safe merge!
import { loadState, saveState, mergeStates } from './storage.js';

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
        state = mergeStates({ ...state, cloudCode: code }, { ...data.state, cloudCode: code });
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
    let toSend = { ...state, cloudCode: code };
    try {
      const getRes = await fetch(`/api/cloud-save?code=${encodeURIComponent(code)}`, { cache: 'no-store' });
      if (getRes.ok) {
        const d = await getRes.json();
        if (d?.state) {
          toSend = mergeStates(toSend, { ...d.state, cloudCode: code });
          saveState(toSend);
        }
      }
    } catch {}
    await fetch('/api/cloud-save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, state: toSend }),
      keepalive: true
    });
  } catch {}
}
