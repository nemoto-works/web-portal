import { Countdown, formatDuration, MAX_SECONDS } from './timer.mjs';
const $ = id => document.getElementById(id);
const timer = new Countdown();
let audio, alarmInterval, alarmTimeout, wakeLock, wakeWanted = false;
const status = message => { $('status').textContent = message; };
const pad = n => String(n).padStart(2, '0');
const svgNS = 'http://www.w3.org/2000/svg';
for (let hour = 0; hour < 12; hour++) {
  if (hour % 3 === 0) continue;
  const tick = document.createElementNS(svgNS, 'line');
  tick.setAttribute('x1', '200'); tick.setAttribute('y1', '29');
  tick.setAttribute('x2', '200'); tick.setAttribute('y2', '42');
  tick.setAttribute('transform', `rotate(${hour * 30} 200 200)`);
  tick.classList.add('tick'); $('ticks').append(tick);
}
function renderClock() {
  const now = new Date();
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const date = `${now.getMonth() + 1}月${now.getDate()}日 ${['日','月','火','水','木','金','土'][now.getDay()]}曜日`;
  $('solo-time').textContent = time; $('solo-time').dateTime = time;
  $('inset-time').textContent = time;
  $('solo-date').textContent = date; $('split-date').textContent = date;
  $('analog').setAttribute('aria-label', `現在時刻 ${time}`);
  const minutes = now.getMinutes() + now.getSeconds() / 60;
  $('hour-hand').setAttribute('transform', `rotate(${(now.getHours() % 12) * 30 + minutes / 2} 200 200)`);
  $('minute-hand').setAttribute('transform', `rotate(${minutes * 6} 200 200)`);
}
function renderTimer() {
  $('remaining').textContent = formatDuration(timer.seconds);
  $('remaining').classList.toggle('long', timer.seconds >= 6000);
  $('remaining').setAttribute('aria-label', `残り${Math.floor(timer.seconds / 60)}分${timer.seconds % 60}秒。時間を設定`);
  $('ring').style.strokeDashoffset = String(1 - timer.ratio);
  $('ring').style.opacity = timer.ratio === 0 ? '0' : '1';
  $('toggle').textContent = timer.running ? 'Ⅱ' : '▶';
  $('toggle').setAttribute('aria-label', timer.running ? 'タイマーを一時停止' : timer.remainingMs === 0 ? 'タイマーをもう一度開始' : 'タイマーを開始・再開');
  $('timer-caption').textContent = timer.remainingMs === 0 ? '時間です' : timer.running ? '残り時間' : timer.remainingMs < timer.total * 1000 ? '一時停止中' : '残り時間';
  $('app').classList.toggle('finished', timer.remainingMs === 0);
}
function stopAlarm() { clearInterval(alarmInterval); clearTimeout(alarmTimeout); }
async function unlockAudio() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); await audio.resume(); }
  catch { /* The visual completion message remains available. */ }
}
function beep() {
  if (!audio || audio.state !== 'running') return;
  try {
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.frequency.value = 880; gain.gain.setValueAtTime(.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .22);
    oscillator.connect(gain).connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + .23);
  } catch { /* No sound support: keep the visible completion state. */ }
}
function complete() {
  stopAlarm(); showView(true); status('時間です。タイマーが終了しました。');
  beep(); alarmInterval = setInterval(beep, 700); alarmTimeout = setTimeout(stopAlarm, 6000);
}
function update() { renderClock(); if (timer.tick()) complete(); renderTimer(); }
function showView(split) {
  $('solo').hidden = split; $('split').hidden = !split;
  $('clock-view').setAttribute('aria-pressed', String(!split));
  $('timer-view').setAttribute('aria-pressed', String(split));
}
$('clock-view').onclick = () => showView(false);
$('timer-view').onclick = () => showView(true);
$('toggle').onclick = () => {
  stopAlarm(); unlockAudio();
  if (timer.running) { if (timer.pause()) complete(); else status('一時停止しました。'); }
  else { timer.start(); status('計測中。時計表示に戻しても計測を続けます。'); }
  renderTimer();
};
$('reset').onclick = () => { stopAlarm(); timer.reset(); renderTimer(); status('リセットしました。'); };
function openSettings() {
  $('minutes').value = Math.floor(timer.total / 60); $('seconds').value = timer.total % 60;
  $('form-error').textContent = ''; $('settings-dialog').showModal();
}
$('remaining').onclick = openSettings; $('settings').onclick = openSettings;
$('cancel').onclick = () => $('settings-dialog').close();
document.querySelectorAll('[data-minutes]').forEach(button => button.onclick = () => {
  $('minutes').value = button.dataset.minutes; $('seconds').value = '0'; $('form-error').textContent = '';
});
$('settings-form').onsubmit = event => {
  event.preventDefault();
  const minutes = Number($('minutes').value), seconds = Number($('seconds').value), total = minutes * 60 + seconds;
  if (!Number.isInteger(minutes) || !Number.isInteger(seconds) || minutes < 0 || seconds < 0 || seconds > 59 || total < 1 || total > MAX_SECONDS) {
    $('form-error').textContent = '1秒〜500分で設定してください。'; return;
  }
  stopAlarm(); timer.set(total); renderTimer(); $('settings-dialog').close(); status('時間を設定しました。▶で開始します。');
};
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else status('このブラウザでは全画面表示に対応していません。横向きにしてお使いください。');
  } catch { status('全画面表示を開始できませんでした。'); }
};
document.addEventListener('fullscreenchange', () => $('fullscreen').setAttribute('aria-label', document.fullscreenElement ? '全画面表示を終了' : '全画面表示'));
async function acquireWake() {
  try {
    if (!navigator.wakeLock) throw new Error('unsupported');
    const lock = await navigator.wakeLock.request('screen');
    if (!wakeWanted) { await lock.release(); return; }
    wakeLock = lock; $('wake').setAttribute('aria-pressed', 'true');
    lock.addEventListener('release', () => { if (wakeLock === lock) { wakeLock = null; $('wake').setAttribute('aria-pressed', 'false'); } });
    status('画面維持中。☀を押すと解除します。');
  } catch { wakeWanted = false; status('画面維持は利用できません。端末の自動消灯設定をご確認ください。'); }
}
$('wake').onclick = async () => {
  wakeWanted = !wakeWanted;
  if (wakeWanted) await acquireWake();
  else { await wakeLock?.release(); status('画面維持を解除しました。'); }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) { update(); if (wakeWanted && !wakeLock) acquireWake(); } });
window.addEventListener('pagehide', stopAlarm);
setInterval(update, 200); update();
