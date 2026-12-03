// Blendsmith's UI: renders the game state into the DOM and wires up
// mouse + keyboard input. All rules live in game.js; this file only shows
// state and forwards player actions.

import {
  ROUNDS_PER_GAME,
  SECONDS_PER_ROUND,
  createGame,
  startRound,
  placeTile,
  placeLetter,
  removeLast,
  clearSlots,
  submitGuess,
  useHint,
  markGuess,
  tick,
  nextRound,
} from './game.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const screens = ['screen-start', 'screen-play', 'screen-roundend', 'screen-over'];

const BEST_KEY = 'blendsmith-best';
let game = createGame();
let timerId = null;

function showScreen(id) {
  for (const s of screens) $(s).hidden = s !== id;
}

function bestScore() {
  return Number(localStorage.getItem(BEST_KEY) ?? 0);
}

function saveBest() {
  if (game.score > bestScore()) localStorage.setItem(BEST_KEY, String(game.score));
}

/* ---------- start screen ---------- */

function renderStart() {
  showScreen('screen-start');
  const best = bestScore();
  $('best-line').hidden = best <= 0;
  $('best-score').textContent = best;
}

/* ---------- play screen ---------- */

function renderHud() {
  const cur = game.current;
  $('hud-round').textContent = `${game.roundIndex + 1}/${ROUNDS_PER_GAME}`;
  $('hud-score').textContent = game.score;
  $('hud-streak').textContent = `×${game.streak}`;
  const sparks = $('hud-sparks');
  sparks.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('span');
    dot.textContent = '●';
    dot.className = i < (cur ? cur.sparks : 0) ? 'lit' : 'out';
    sparks.appendChild(dot);
  }
  renderTimer();
}

function renderTimer() {
  const cur = game.current;
  if (!cur) return;
  const pct = Math.max(0, (cur.timeLeft / SECONDS_PER_ROUND) * 100);
  $('timer-fill').style.width = `${pct}%`;
  $('timer-text').textContent = `${Math.ceil(cur.timeLeft)}s`;
  document.querySelector('.timer').classList.toggle('low', cur.timeLeft <= 10);
}

function renderRound() {
  const cur = game.current;
  $('clue').textContent = cur.word.clue;
  const ing = $('ingredients');
  ing.innerHTML = '';
  const a = document.createElement('span');
  a.className = 'ingredient';
  a.textContent = cur.word.a;
  const plus = document.createElement('span');
  plus.className = 'plus';
  plus.textContent = '+';
  const b = document.createElement('span');
  b.className = 'ingredient';
  b.textContent = cur.word.b;
  const arrow = document.createElement('span');
  arrow.className = 'arrow';
  arrow.textContent = '→';
  const q = document.createElement('span');
  q.className = 'ingredient';
  q.textContent = '???';
  ing.append(a, plus, b, arrow, q);
  renderSlots();
  renderFeedback();
  renderRack();
  $('round-msg').textContent = '';
  $('forge-btn').disabled = false;
  $('hint-btn').disabled = cur.hintsLeft <= 0;
  $('hint-btn').textContent = `HINT (−25) ×${cur.hintsLeft}`;
  renderHud();
}

function renderSlots() {
  const cur = game.current;
  const box = $('slots');
  box.innerHTML = '';
  cur.slots.forEach((letter, i) => {
    const slot = document.createElement('div');
    slot.className = 'slot' + (letter ? ' filled' : '') + (cur.revealed[i] ? ' revealed' : '');
    slot.textContent = letter;
    box.appendChild(slot);
  });
}

function renderFeedback() {
  const cur = game.current;
  const box = $('feedback');
  box.innerHTML = '';
  for (const guess of cur.guesses) {
    const row = document.createElement('div');
    row.className = 'guess-row';
    guess.letters.forEach((letter, i) => {
      const cell = document.createElement('div');
      cell.className = `guess-cell ${guess.marks[i]}`;
      cell.textContent = letter;
      row.appendChild(cell);
    });
    box.appendChild(row);
  }
}

function renderRack() {
  const cur = game.current;
  const box = $('rack');
  box.innerHTML = '';
  for (const tile of cur.tiles) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile' + (tile.used ? ' used' : '');
    btn.textContent = tile.letter;
    btn.disabled = tile.used || game.phase !== 'playing';
    btn.addEventListener('click', () => {
      if (placeTile(game, tile.id)) {
        sfx.tile();
        renderSlots();
        renderRack();
      }
    });
    box.appendChild(btn);
  }
}

function shakeSlots() {
  for (const slot of document.querySelectorAll('#slots .slot')) {
    slot.classList.remove('shake');
    void slot.offsetWidth; // restart the animation
    slot.classList.add('shake');
  }
}

function announce(text) {
  $('status').textContent = text;
}

/* ---------- round end / game over ---------- */

function renderRoundEnd() {
  const cur = game.current;
  const verdict = game.lastVerdict;
  const v = $('verdict');
  const sub = $('verdict-sub');
  if (verdict === 'forged') {
    v.textContent = 'FORGED!';
    sub.textContent = `The forge sings. Streak ×${game.streak}.`;
    $('gain-line').textContent = `+${game.lastGain} points`;
  } else if (verdict === 'timeout') {
    v.textContent = "TIME'S UP!";
    sub.textContent = 'The forge cools — the word escapes you.';
    $('gain-line').textContent = '';
  } else {
    v.textContent = 'BURNED OUT!';
    sub.textContent = 'Three sparks spent. The word stays unmade.';
    $('gain-line').textContent = '';
  }
  const card = $('answer-card');
  card.innerHTML = '';
  const blend = document.createElement('div');
  blend.className = 'blend';
  blend.textContent = cur.word.answer;
  const parents = document.createElement('div');
  parents.className = 'parents';
  parents.innerHTML = '';
  const b1 = document.createElement('b');
  b1.textContent = cur.word.a;
  const b2 = document.createElement('b');
  b2.textContent = cur.word.b;
  parents.append(b1, document.createTextNode(' + '), b2, document.createTextNode(` = ${cur.word.answer}`));
  const meaning = document.createElement('div');
  meaning.className = 'meaning';
  meaning.textContent = cur.word.clue;
  card.append(blend, parents, meaning);
  $('next-btn').textContent = game.roundIndex + 1 >= ROUNDS_PER_GAME ? 'SEE RESULTS →' : 'NEXT WORD →';
  showScreen('screen-roundend');
}

function renderOver() {
  saveBest();
  $('final-score').textContent = game.score;
  $('final-stats').textContent =
    `${game.forged} of ${ROUNDS_PER_GAME} words forged · best streak ×${game.bestStreak} · best score ${bestScore()}`;
  const list = $('forged-list');
  list.innerHTML = '';
  for (const entry of game.history) {
    const li = document.createElement('li');
    if (!entry.won) li.className = 'missed';
    const b = document.createElement('b');
    b.textContent = entry.word.answer;
    li.append(b, document.createTextNode(` — ${entry.word.a} + ${entry.word.b}`));
    const pts = document.createElement('span');
    pts.className = 'pts';
    pts.textContent = entry.won ? `+${entry.points}` : 'missed';
    li.appendChild(pts);
    list.appendChild(li);
  }
  showScreen('screen-over');
}

/* ---------- flow ---------- */

function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    const result = tick(game, 0.1);
    renderTimer();
    if (result === 'timeout') {
      stopTimer();
      sfx.burned();
      announce("Time's up!");
      renderRoundEnd();
    }
  }, 100);
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function beginGame() {
  game = createGame();
  startRound(game);
  showScreen('screen-play');
  renderRound();
  startTimer();
  announce('Round 1. Forge the word.');
}

function endRound() {
  stopTimer();
  if (game.phase === 'roundEnd') renderRoundEnd();
}

function onForge() {
  if (game.phase !== 'playing' || !game.current) return;
  if (game.current.slots.some((s) => s === '')) {
    $('round-msg').textContent = 'Fill every slot first!';
    return;
  }
  const result = submitGuess(game);
  if (result === 'forged') {
    sfx.forged();
    announce(`Forged! ${game.current.word.answer}.`);
    renderSlots();
    endRound();
  } else if (result === 'wrong') {
    sfx.wrong();
    $('round-msg').textContent = `Not quite — a spark is spent (${game.current.sparks} left).`;
    shakeSlots();
    renderFeedback();
    renderSlots();
    renderRack();
    renderHud();
  } else if (result === 'burned') {
    sfx.burned();
    announce('Burned out!');
    renderFeedback();
    endRound();
  }
}

function onHint() {
  const idx = useHint(game);
  if (idx === -1) return;
  sfx.hint();
  $('round-msg').textContent = `The forge reveals a letter (−25).`;
  renderSlots();
  renderRack();
  renderHud();
}

/* ---------- wiring ---------- */

$('start-btn').addEventListener('click', () => { sfx.tile(); beginGame(); });
$('again-btn').addEventListener('click', () => { sfx.tile(); beginGame(); });
$('forge-btn').addEventListener('click', onForge);
$('clear-btn').addEventListener('click', () => {
  if (clearSlots(game)) { sfx.untile(); renderSlots(); renderRack(); }
});
$('hint-btn').addEventListener('click', onHint);
$('next-btn').addEventListener('click', () => {
  sfx.tile();
  if (nextRound(game) === 'over') {
    sfx.fanfare();
    renderOver();
  } else {
    showScreen('screen-play');
    renderRound();
    startTimer();
  }
});
$('mute-btn').addEventListener('click', () => {
  setMuted(!isMuted());
  $('mute-btn').textContent = isMuted() ? 'SOUND: OFF' : 'SOUND: ON';
});

document.addEventListener('keydown', (event) => {
  if (game.phase !== 'playing' || $('screen-play').hidden) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    onForge();
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    if (removeLast(game)) { sfx.untile(); renderSlots(); renderRack(); }
  } else if (/^[a-zA-Z]$/.test(event.key)) {
    if (placeLetter(game, event.key.toUpperCase())) {
      sfx.tile();
      renderSlots();
      renderRack();
    }
  } else if (event.key === 'h' || event.key === 'H') {
    onHint();
  }
});

/* ---------- entry point: normal play, or a fixed scene for screenshots ---------- */

export function boot(shot) {
  if (shot === 'play') {
    // A mid-round scene for the screenshot: round 3, two letters already
    // placed, one wrong guess showing green/amber feedback, timer at 18s.
    game = createGame();
    game.roundIndex = 2;
    startRound(game);
    game.streak = 2;
    game.score = 340;
    const cur = game.current;
    cur.timeLeft = 18;
    // Simulate one wrong guess with real feedback marks.
    const wrong = cur.word.answer.split('');
    const swap = wrong.length > 2 ? 1 : 0;
    [wrong[0], wrong[swap]] = [wrong[swap], wrong[0]];
    cur.guesses.push({ letters: wrong, marks: markGuess(wrong.join(''), cur.word.answer) });
    cur.sparks = 2;
    // Place the first two correct letters in the slots.
    for (let i = 0; i < 2; i++) {
      const tile = cur.tiles.find((t) => !t.used && t.letter === cur.word.answer[i]);
      if (tile) placeTile(game, tile.id);
    }
    showScreen('screen-play');
    renderRound();
    return;
  }
  if (shot === 'end') {
    // A finished game for the screenshot: 8 of 10 forged, score 1240.
    game = createGame();
    game.score = 1240;
    game.forged = 8;
    game.bestStreak = 5;
    game.streak = 3;
    game.history = game.rounds.map((word, i) => ({
      word,
      won: i !== 3 && i !== 7,
      points: i !== 3 && i !== 7 ? 120 + i * 10 : 0,
    }));
    game.phase = 'over';
    renderOver();
    return;
  }
  renderStart();
}
