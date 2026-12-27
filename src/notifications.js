let autoCheckTimerId = null;

const WATER_MESSAGES = [
  'Você está há um tempo sem beber água! +500ml dá Poção 🧪 e +1 ⚡ Energia!',
  'Ei, aventureiro! Beba um copo de água agora para manter o buff Hidratado!',
  'Seu herói 32-bit está com sede! Marque água no Healthy Quest RPG!'
];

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

/**
 * Automatic smart inactivity monitor:
 * - Checks every 2 minutes if you've gone > waterIntervalMin without logging water (08:00-21:00) and haven't hit your water goal.
 * - Checks if you've gone > 48 hours without a workout (or hit your scheduled workout time) and sends a motivational nudge!
 */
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

    // 1. Automatic Water Inactivity Check (during 08:00 - 21:30)
    const intervalMin = Number(cur.notifications.waterIntervalMin) || 0;
    if (intervalMin > 0 && hour >= 8 && hour <= 21 && cur.waterTodayMl < cur.waterGoalMl) {
      const lastWater = Math.max(cur.lastWaterTs || 0, lastAutoWaterNotif);
      if (Date.now() - lastWater >= intervalMin * 60 * 1000) {
        lastAutoWaterNotif = Date.now();
        const msg = WATER_MESSAGES[Math.floor(Math.random() * WATER_MESSAGES.length)];
        sendNotification('💧 Healthy Quest RPG — Hora da Água!', msg, showToast);
      }
    }

    // 2. Scheduled Workout Time OR > 48h Workout Inactivity Nudge
    const targetTime = cur.notifications.workoutTime;
    const hhmm = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    if (targetTime && hhmm === targetTime && !cur.dailyQuests.workout && cur.notifications.lastWorkoutNotifDate !== today) {
      cur.notifications.lastWorkoutNotifDate = today;
      saveState(cur);
      sendNotification(
        '⚔️ Healthy Quest RPG — Hora do Treino!',
        'Nem que sejam 15 minutos! Treine agora para ganhar XP e recarregar sua Energia ⚡!',
        showToast
      );
    } else if (cur.lastWorkoutTs && hour >= 10 && hour <= 20 && !cur.dailyQuests.workout && lastAutoWorkoutNotifDay !== today) {
      const hoursSinceWorkout = (Date.now() - cur.lastWorkoutTs) / (1000 * 60 * 60);
      if (hoursSinceWorkout >= 48) {
        lastAutoWorkoutNotifDay = today;
        sendNotification(
          '🔥 Healthy Quest RPG — Sentimos sua falta!',
          'Você está há mais de 2 dias sem treinar! Faça 15 min hoje para manter seu Herói evoluindo!',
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
    { uid: 'hq-workout@local', summary: '⚔️ Healthy Quest RPG: Hora do Treino!', desc: 'Faça seu treino e recarregue Energia para as masmorras!', hh: wh, mm: wm },
    { uid: 'hq-water-10@local', summary: '💧 Healthy Quest RPG: Beber Água (Manhã)', desc: 'Beba 50% da água antes das 12:30 para Bônus Matinal!', hh: '10', mm: '00' },
    { uid: 'hq-water-14@local', summary: '💧 Healthy Quest RPG: Beber Água (Tarde)', desc: 'Mantenha o buff Hidratado (+15% ATK)!', hh: '14', mm: '30' },
    { uid: 'hq-water-19@local', summary: '💧 Healthy Quest RPG: Beber Água (Noite)', desc: 'Feche sua meta diária de água!', hh: '19', mm: '30' }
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
