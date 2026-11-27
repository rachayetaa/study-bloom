'use strict';

// Study Bloom — timer state, persistence and accessible controls.
const DEFAULTS = { focus: 25, short: 5, long: 15, goal: 4, sound: true };
const MESSAGES = [
  'Little by little, a little becomes a lot.',
  'You do not have to do it all. Just begin.',
  'Small steps still move you forward.',
  'Give this moment your gentle attention.',
  'Progress grows quietly, one session at a time.',
  'Take your time. Good things take tending.'
];
const MODE_COPY = {
  focus: { kicker: 'TIME TO FOCUS', caption: 'one thing at a time' },
  short: { kicker: 'A MOMENT TO REST', caption: 'breathe, stretch, reset' },
  long: { kicker: 'A LONGER PAUSE', caption: 'you have earned this' }
};
const CIRCUMFERENCE = 2 * Math.PI * 145;
const $ = (selector) => document.querySelector(selector);

const elements = {
  display: $('#timeDisplay'), kicker: $('#timerKicker'), caption: $('#timerCaption'),
  ring: $('#progressRing'), start: $('#startPause'), startLabel: $('#startPauseLabel'),
  reset: $('#resetTimer'), tabs: [...document.querySelectorAll('.session-tab')],
  count: $('#sessionCount'), track: $('#sessionTrack'), note: $('#progressNote'),
  goalProgress: $('#goalProgress'), goalTarget: $('#goalTarget'), goalFill: $('#goalBarFill'),
  goalRemaining: $('#goalRemaining'), message: $('#dailyMessage'), dialog: $('#settingsDialog'),
  toast: $('#toast')
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem('studyBloomState') || '{}');
    return {
      settings: { ...DEFAULTS, ...(saved.settings || {}) },
      completed: Number.isInteger(saved.completed) && saved.completed >= 0 ? saved.completed : 0,
      day: saved.day || localDateKey(),
      mode: ['focus', 'short', 'long'].includes(saved.mode) ? saved.mode : 'focus'
    };
  } catch (error) {
    console.warn('Study Bloom could not read saved preferences.', error);
    return { settings: { ...DEFAULTS }, completed: 0, day: localDateKey(), mode: 'focus' };
  }
}
function localDateKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
const state = loadState();
let remainingMs = state.settings[state.mode] * 60_000;
let deadline = null;
let running = false;
let tickHandle = null;
let toastHandle = null;
let transitionHandle = null;
let audioContext = null;

function saveState() {
  try {
    localStorage.setItem('studyBloomState', JSON.stringify({
      settings: state.settings, completed: state.completed, day: state.day, mode: state.mode
    }));
  } catch (error) { console.warn('Study Bloom could not save preferences.', error); }
}
function refreshDay() {
  const today = localDateKey();
  if (state.day !== today) { state.day = today; state.completed = 0; saveState(); }
}
function durationMs(mode = state.mode) { return state.settings[mode] * 60_000; }
function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`;
}
function currentRemaining() { return running ? Math.max(0, deadline - Date.now()) : remainingMs; }

function render() {
  refreshDay();
  const total = durationMs();
  const left = currentRemaining();
  const fraction = total ? Math.min(1, Math.max(0, left / total)) : 0;
  const time = formatTime(left);
  elements.display.textContent = time;
  elements.kicker.textContent = MODE_COPY[state.mode].kicker;
  elements.caption.textContent = MODE_COPY[state.mode].caption;
  elements.ring.style.strokeDasharray = String(CIRCUMFERENCE);
  elements.ring.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - fraction));
  elements.ring.style.stroke = state.mode === 'focus' ? 'var(--matcha)' : state.mode === 'short' ? 'var(--sakura)' : 'var(--earth)';
  elements.startLabel.textContent = running ? 'Pause session' : remainingMs < total ? 'Continue session' : 'Start focusing';
  elements.start.querySelector('.play-icon').textContent = running ? 'Ⅱ' : '▶';
  elements.tabs.forEach((tab) => {
    const active = tab.dataset.mode === state.mode;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-pressed', String(active));
  });
  const count = state.completed;
  elements.count.innerHTML = `${count} <small>/ ${state.settings.goal}</small>`;
  elements.goalProgress.textContent = count;
  elements.goalTarget.textContent = state.settings.goal;
  elements.goalFill.style.width = `${Math.min(100, count / state.settings.goal * 100)}%`;
  const remaining = Math.max(0, state.settings.goal - count);
  elements.goalRemaining.textContent = remaining === 0 ? 'Daily intention reached' : `${remaining} session${remaining === 1 ? '' : 's'} to go`;
  const seeds = [...elements.track.querySelectorAll('.session-seed')];
  seeds.forEach((seed, index) => seed.classList.toggle('done', index < Math.min(count, 4)));
  elements.track.setAttribute('aria-label', `${count} of ${state.settings.goal} focus sessions completed`);
  elements.note.textContent = count === 0 ? 'Every small step counts. Start with one.' : count >= state.settings.goal ? 'You showed up for yourself today. Well done.' : 'A little more progress, a little more growth.';
  document.title = running ? `${time} · ${state.mode === 'focus' ? 'Focus' : 'Break'} — Study Bloom` : 'STUDY BLOOM — Find your rhythm';
}

function startTimer() {
  if (running) return;
  clearTimeout(transitionHandle);
  if (remainingMs <= 0) remainingMs = durationMs();
  deadline = Date.now() + remainingMs;
  running = true;
  clearInterval(tickHandle);
  tickHandle = setInterval(updateTimer, 200);
  render();
}
function pauseTimer() {
  if (!running) return;
  remainingMs = currentRemaining();
  running = false;
  deadline = null;
  clearInterval(tickHandle);
  render();
  saveState();
}
function resetTimer() {
  clearTimeout(transitionHandle);
  running = false;
  deadline = null;
  clearInterval(tickHandle);
  remainingMs = durationMs();
  render();
  saveState();
}
function updateTimer() {
  remainingMs = currentRemaining();
  if (remainingMs <= 0) completeSession();
  else render();
}
function switchMode(mode, announce = true) {
  if (!['focus', 'short', 'long'].includes(mode)) return;
  clearTimeout(transitionHandle);
  running = false;
  deadline = null;
  clearInterval(tickHandle);
  state.mode = mode;
  remainingMs = durationMs(mode);
  saveState();
  render();
  if (announce) showToast(`${mode === 'focus' ? 'Focus' : mode === 'short' ? 'Short break' : 'Long break'} selected`);
}
function nextModeAfterCompletion() {
  if (state.mode !== 'focus') return 'focus';
  // A long break follows each fourth completed focus session.
  return state.completed % 4 === 0 ? 'long' : 'short';
}
function completeSession() {
  running = false;
  deadline = null;
  clearInterval(tickHandle);
  remainingMs = 0;
  if (state.mode === 'focus') state.completed += 1;
  saveState();
  playChime();
  render();
  const finished = state.mode;
  showToast(finished === 'focus' ? 'Focus session complete. Time for a pause.' : 'Break complete. Ready when you are.');
  // Leave the completed time visible briefly, then prepare the next session.
  transitionHandle = window.setTimeout(() => switchMode(nextModeAfterCompletion(), false), 1700);
}

function playChime() {
  if (!state.settings.sound) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    if (audioContext.state === 'suspended') audioContext.resume();
    [660, 880].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const startAt = audioContext.currentTime + index * 0.18;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.12, startAt + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.45);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.48);
    });
  } catch (error) { console.warn('Audio notification was unavailable.', error); }
}
function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  clearTimeout(toastHandle);
  toastHandle = setTimeout(() => elements.toast.classList.remove('show'), 2400);
}

// Settings dialog
function openSettings() {
  $('#focusMinutes').value = state.settings.focus;
  $('#shortMinutes').value = state.settings.short;
  $('#longMinutes').value = state.settings.long;
  $('#goalInput').value = state.settings.goal;
  $('#soundToggle').checked = state.settings.sound;
  elements.dialog.showModal();
}
$('#openSettings').addEventListener('click', openSettings);
$('#cancelSettings').addEventListener('click', () => elements.dialog.close());
$('#settingsForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  state.settings = {
    focus: Number($('#focusMinutes').value), short: Number($('#shortMinutes').value),
    long: Number($('#longMinutes').value), goal: Number($('#goalInput').value),
    sound: $('#soundToggle').checked
  };
  resetTimer();
  saveState();
  elements.dialog.close();
  showToast('Your study settings have been saved');
});

// Main controls and session selection
elements.start.addEventListener('click', () => running ? pauseTimer() : startTimer());
elements.reset.addEventListener('click', resetTimer);
elements.tabs.forEach((tab) => tab.addEventListener('click', () => switchMode(tab.dataset.mode)));
$('#editGoal').addEventListener('click', openSettings);

document.addEventListener('keydown', (event) => {
  if (event.code !== 'Space' && event.key.toLowerCase() !== 'r') return;
  const target = event.target;
  const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target.isContentEditable;
  if (typing || elements.dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === 'Space') { event.preventDefault(); running ? pauseTimer() : startTimer(); }
  if (event.key.toLowerCase() === 'r') resetTimer();
});

// The deadline-based clock remains accurate when a tab is backgrounded.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && running) updateTimer();
});
window.addEventListener('pageshow', () => { if (running) updateTimer(); });
window.addEventListener('pagehide', saveState);

function setDailyMessage() {
  const dayNumber = Math.floor(new Date(new Date().getFullYear(), 0, 0).getTime() / 86_400_000);
  elements.message.textContent = MESSAGES[dayNumber % MESSAGES.length];
}
function createPetal() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const field = $('#petalField');
  const petal = document.createElement('span');
  petal.className = 'petal';
  petal.style.left = `${Math.random() * 100}%`;
  petal.style.setProperty('--drift', `${Math.round(Math.random() * 150 - 75)}px`);
  petal.style.animationDuration = `${12 + Math.random() * 9}s`;
  petal.style.opacity = `${0.25 + Math.random() * 0.35}`;
  field.appendChild(petal);
  setTimeout(() => petal.remove(), 22_000);
}

refreshDay();
remainingMs = durationMs();
setDailyMessage();
render();
setInterval(createPetal, 2300);
