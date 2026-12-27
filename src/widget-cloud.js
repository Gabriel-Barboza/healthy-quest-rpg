// Cloud sync helper for widgets (?code=SEU-CODIGO) so external Android Web Widgets / Hermit / browsers stay live-synced!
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
        const cloudAt = data.state._savedAt || 0;
        const localAt = state._savedAt || 0;
        if (cloudAt >= localAt || new URLSearchParams(window.location.search).has('code')) {
          state = { ...state, ...data.state, cloudCode: code };
          saveState(state);
        }
      }
    }
  } catch {}
  return state;
}

export async function pushWidgetToCloud(state) {
  const code = getCodeFromUrlOrState(state);
  if (!code) return;
  try {
    await fetch('/api/cloud-save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, state: { ...state, cloudCode: code } }),
      keepalive: true
    });
  } catch {}
}
