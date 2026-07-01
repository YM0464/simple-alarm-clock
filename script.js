const clockEl = document.getElementById('clock');
const form = document.getElementById('alarm-form');
const timeInput = document.getElementById('alarm-time');
const listEl = document.getElementById('alarm-list');
const ringingEl = document.getElementById('ringing');
const stopBtn = document.getElementById('stop-btn');

const STORAGE_KEY = 'alarms';
let alarms = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let firedToday = new Set();
let audioCtx = null;
let beepInterval = null;

function saveAlarms() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(alarms));
}

function renderAlarms() {
  listEl.innerHTML = '';
  alarms.forEach((alarm, index) => {
    const li = document.createElement('li');
    if (!alarm.enabled) li.classList.add('disabled');

    const label = document.createElement('span');
    label.textContent = alarm.time;

    const actions = document.createElement('div');
    actions.className = 'actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.textContent = alarm.enabled ? '🔔' : '🔕';
    toggleBtn.title = 'オン/オフ切り替え';
    toggleBtn.addEventListener('click', () => {
      alarms[index].enabled = !alarms[index].enabled;
      saveAlarms();
      renderAlarms();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = '🗑️';
    deleteBtn.title = '削除';
    deleteBtn.addEventListener('click', () => {
      alarms.splice(index, 1);
      saveAlarms();
      renderAlarms();
    });

    actions.appendChild(toggleBtn);
    actions.appendChild(deleteBtn);
    li.appendChild(label);
    li.appendChild(actions);
    listEl.appendChild(li);
  });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const time = timeInput.value;
  if (!time) return;
  alarms.push({ time, enabled: true });
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  saveAlarms();
  renderAlarms();
  form.reset();
});

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  clockEl.textContent = `${h}:${m}:${s}`;

  const current = `${h}:${m}`;
  if (s === '00') firedToday.delete(current);

  alarms.forEach((alarm) => {
    if (alarm.enabled && alarm.time === current && !firedToday.has(current)) {
      firedToday.add(current);
      ring();
    }
  });
}

function ring() {
  ringingEl.classList.remove('hidden');
  startBeep();
}

function startBeep() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const beepOnce = () => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
  };
  beepOnce();
  beepInterval = setInterval(beepOnce, 600);
}

function stopBeep() {
  if (beepInterval) clearInterval(beepInterval);
  if (audioCtx) audioCtx.close();
  beepInterval = null;
  audioCtx = null;
}

stopBtn.addEventListener('click', () => {
  ringingEl.classList.add('hidden');
  stopBeep();
});

renderAlarms();
setInterval(updateClock, 1000);
updateClock();
