import { calcPersonaPlan, getWaterStreak } from './data.js';

let autoCheckTimerId = null;

function buildWaterMessage(cur) {
  const name = cur?.name || 'Herói';
  const ml = cur?.waterTodayMl || 0;
  const goal = Math.max(500, cur?.waterGoalMl || 2000);
  const faltam = Math.max(0, goal - ml);
  const pct = Math.min(100, Math.round((ml / goal) * 100));
  const wStreak = getWaterStreak(cur?.waterGoalDays || []);
  const msgs = [
    `🚨 ALERTA DE SEDE, ${name}! Você só bebeu ${ml} ml (${pct}%). Faltam ${faltam} ml para liberar +15% ATK e +1 Poção 🧪!`,
    `💧 HORA DO GOLE! Beba +400 ml agora para proteger seu Streak de Água (${wStreak} dia${wStreak === 1 ? '' : 's'}) e enfraquecer o Dragão do Sedentarismo!`,
    `🧪 POÇÃO ESPERANDO! Faltam só ${faltam} ml para bater sua meta diária (${goal} ml) e recarregar Energia ⚡ das masmorras!`
  ];
  return msgs[Math.floor(Math.random() * msgs.length)];
}

function buildWorkoutMessage(cur) {
  const name = cur?.name || 'Herói';
  const plan = calcPersonaPlan(cur?.persona);
  const streak = cur?.streakWeeks || 0;
  if (plan) {
    return `⚔️ HORA DA BATALHA, ${name}! Faltam ${plan.daysLeft} dia${plan.daysLeft === 1 ? '' : 's'} para o Dragão do Sedentarismo! Faça 20 min hoje para ganhar XP, recarregar ⚡ Energia e manter sua sequência (${streak}s)!`;
  }
  return `🔥 ${name}, SEU HERÓI Nv ${cur?.level || 1} PRECISA DE VOCÊ! Faça 15–30 min de treino agora para evoluir atributos e liberar fases no Mapa!`;
}

export function buildTestNotification(cur) {
  const name = cur?.name || 'Herói';
  const ml = cur?.waterTodayMl || 0;
  const goal = Math.max(500, cur?.waterGoalMl || 2000);
  const faltam = Math.max(0, goal - ml);
  const plan = calcPersonaPlan(cur?.persona);
  const royalPart = plan ? `Faltam ${plan.daysLeft}d pro Dragão do Sedentarismo!` : 'Sua jornada de 66 dias te espera!';
  const waterPart = faltam > 0 ? `Faltam ${faltam} ml de água hoje.` : 'Meta de água 100% batida!';
  return {
    title: `⚔️ ALERTA ROYAL — ${name} (Nv ${cur?.level || 1})!`,
    body: `${royalPart} ${waterPart} Treine ou beba água agora para ganhar XP e Energia ⚡!`
  };
}

export function getNotifPermission() {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

export async function requestNotifPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
}

export async function sendNotification(title, body, fallbackToast) {
  if (getNotifPermission() === 'granted') {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && reg.showNotification) {
          await reg.showNotification(title, {
            body,
            icon: './icon.svg',
            badge: './icon.svg',
            vibrate: [120, 60, 120],
            tag: 'healthyquest-reminder'
          });
          return true;
        }
      }
      new Notification(title, { body, icon: './icon.svg' });
      return true;
    } catch {}
  }
  if (fallbackToast) fallbackToast(`🔔 ${title}: ${body}`);
  return false;
}

export function setupReminderTimers(getState, saveState, getTodayKey, showToast) {
  if (autoCheckTimerId) clearInterval(autoCheckTimerId);

  let lastAutoWaterNotif = Date.now();
  let lastAutoWorkoutNotifDay = null;

  autoCheckTimerId = setInterval(() => {
    const cur = getState();
    const now = new Date();
    const hour = now.getHours();
    const min = now.getMinutes();
    const today = getTodayKey();

    // 1. Automatic Water Inactivity Check (08:00 - 21:30)
    const intervalMin = Number(cur.notifications.waterIntervalMin) || 0;
    if (intervalMin > 0 && hour >= 8 && hour <= 21 && cur.waterTodayMl < cur.waterGoalMl) {
      const lastWater = Math.max(cur.lastWaterTs || 0, lastAutoWaterNotif);
      if (Date.now() - lastWater >= intervalMin * 60 * 1000) {
        lastAutoWaterNotif = Date.now();
        sendNotification('💧 HORA DA ÁGUA — Healthy Quest RPG!', buildWaterMessage(cur), showToast);
      }
    }

    // 2. Scheduled Workout Time OR > 48h Workout Inactivity Nudge
    const targetTime = cur.notifications.workoutTime;
    const hhmm = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    if (targetTime && hhmm === targetTime && !cur.dailyQuests.workout && cur.notifications.lastWorkoutNotifDate !== today) {
      cur.notifications.lastWorkoutNotifDate = today;
      saveState(cur);
      sendNotification('⚔️ HORA DO TREINO — Healthy Quest RPG!', buildWorkoutMessage(cur), showToast);
    } else if (cur.lastWorkoutTs && hour >= 10 && hour <= 20 && !cur.dailyQuests.workout && lastAutoWorkoutNotifDay !== today) {
      const hoursSinceWorkout = (Date.now() - cur.lastWorkoutTs) / (1000 * 60 * 60);
      if (hoursSinceWorkout >= 48) {
        lastAutoWorkoutNotifDay = today;
        sendNotification(
          '⚔️ O DRAGÃO DO SEDENTARISMO ESTÁ CRESCENDO!',
          'Você está há 2 dias sem treinar! 15 min hoje já protegem sua rotina de 66 dias e carregam sua Energia ⚡!',
          showToast
        );
      }
    }
  }, 60 * 1000);
}

export function downloadAndroidCalendarAlarms(workoutTime = '18:00') {
  const [wh, wm] = (workoutTime || '18:00').split(':').map((n) => String(n).padStart(2, '0'));
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const events = [
    { uid: 'hq-workout@local', summary: '⚔️ HORA DA BATALHA! Treino Healthy Quest RPG', desc: 'O Dragão do Sedentarismo não descansa! 20 min hoje já dão XP, recarregam Energia ⚡ e protegem sua sequência!', hh: wh, mm: wm },
    { uid: 'hq-water-10@local', summary: '🌅 BÔNUS MANHÃ (<12:30): Beba 50% da Água!', desc: 'Bata metade da meta de água antes das 12:30 para ganhar +20 XP, +1 Poção 🧪 e +1 ⚡ Energia!', hh: '10', mm: '00' },
    { uid: 'hq-water-14@local', summary: '💧 ALERTA DE SEDE (+15% ATK)! Beba +400 ml', desc: 'Mantenha o buff Hidratado (+15% ATK) nas masmorras e não perca seu Streak de Água!', hh: '14', mm: '30' },
    { uid: 'hq-water-19@local', summary: '🧪 FECHE SUA META DE ÁGUA (100%)!', desc: 'Último gole do dia para garantir +20 XP, +1 Poção 🧪 e +1 dia no seu Streak de Água!', hh: '19', mm: '30' }
  ];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Healthy Quest RPG 32-Bit//PT-BR'];
  for (const ev of events) {
    lines.push('BEGIN:VEVENT', `UID:${ev.uid}`, `DTSTAMP:${datePart}T120000`, `DTSTART:${datePart}T${ev.hh}${ev.mm}00`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY', `SUMMARY:${ev.summary}`, `DESCRIPTION:${ev.desc}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ev.summary}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'healthy-quest-lembretes.ics';
  a.click();
  URL.revokeObjectURL(url);
}
