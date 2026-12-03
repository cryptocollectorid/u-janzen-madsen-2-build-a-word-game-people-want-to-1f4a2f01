// Blendsmith's rules, as pure logic with no DOM: rounds, sparks, timer,
// streaks and scoring. ui.js renders this state and calls these functions.

import { pickWords, shuffled } from './words.js';

export const ROUNDS_PER_GAME = 10;
export const SECONDS_PER_ROUND = 30;
export const SPARKS_PER_ROUND = 3;
export const HINTS_PER_ROUND = 2;
export const HINT_COST = 25;

/** Two decoy letters for the tile rack: letters not in the answer. */
function decoyLetters(answer, count) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const inAnswer = new Set(answer.split(''));
  const pool = [...alphabet].filter((ch) => !inAnswer.has(ch));
  return shuffled(pool).slice(0, count);
}

export function createGame() {
  const rounds = pickWords(ROUNDS_PER_GAME);
  return {
    rounds,
    roundIndex: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    forged: 0,
    phase: 'start', // 'start' | 'playing' | 'roundEnd' | 'over'
    current: null, // per-round state, set by startRound
    history: [], // { word, won, points } per finished round
    lastGain: 0, // points gained on the last forged round, for the UI
    lastVerdict: '', // 'forged' | 'burned' | 'timeout'
  };
}

/** Build the per-round state: tiles = answer letters + 2 decoys, shuffled. */
export function startRound(game) {
  const word = game.rounds[game.roundIndex];
  const tiles = shuffled([...word.answer.split(''), ...decoyLetters(word.answer, 2)])
    .map((letter, i) => ({ id: i, letter, used: false }));
  game.current = {
    word,
    tiles,
    slots: Array(word.answer.length).fill(''),
    slotTiles: Array(word.answer.length).fill(null), // tile id filling each slot
    guesses: [], // { letters, marks: 'hit'|'near'|'miss'[] } per wrong submit
    sparks: SPARKS_PER_ROUND,
    hintsLeft: HINTS_PER_ROUND,
    timeLeft: SECONDS_PER_ROUND,
    revealed: Array(word.answer.length).fill(false), // hint-revealed slots
  };
  game.phase = 'playing';
  game.lastGain = 0;
  game.lastVerdict = '';
  return game.current;
}

/** Place the next free tile (by id) into the first empty slot. */
export function placeTile(game, tileId) {
  const cur = game.current;
  if (!cur || game.phase !== 'playing') return false;
  const tile = cur.tiles.find((t) => t.id === tileId);
  if (!tile || tile.used) return false;
  const slot = cur.slots.findIndex((s) => s === '');
  if (slot === -1) return false;
  cur.slots[slot] = tile.letter;
  cur.slotTiles[slot] = tile.id;
  tile.used = true;
  return true;
}

/** Place a typed letter: use the first unused tile carrying it. */
export function placeLetter(game, letter) {
  const cur = game.current;
  if (!cur || game.phase !== 'playing') return false;
  const tile = cur.tiles.find((t) => !t.used && t.letter === letter);
  return tile ? placeTile(game, tile.id) : false;
}

/** Remove the last filled, non-revealed slot, freeing its tile. */
export function removeLast(game) {
  const cur = game.current;
  if (!cur || game.phase !== 'playing') return false;
  for (let i = cur.slots.length - 1; i >= 0; i--) {
    if (cur.slots[i] !== '' && !cur.revealed[i]) {
      const tile = cur.tiles.find((t) => t.id === cur.slotTiles[i]);
      cur.slots[i] = '';
      cur.slotTiles[i] = null;
      if (tile) tile.used = false;
      return true;
    }
  }
  return false;
}

/** Clear every unrevealed slot, freeing its tiles. */
export function clearSlots(game) {
  const cur = game.current;
  if (!cur || game.phase !== 'playing') return false;
  let changed = false;
  for (let i = 0; i < cur.slots.length; i++) {
    if (cur.slots[i] !== '' && !cur.revealed[i]) {
      const tile = cur.tiles.find((t) => t.id === cur.slotTiles[i]);
      if (tile) tile.used = false;
      cur.slots[i] = '';
      cur.slotTiles[i] = null;
      changed = true;
    }
  }
  return changed;
}

/** Wordle-style marks for a guess against the answer, duplicates handled. */
export function markGuess(guess, answer) {
  const marks = Array(guess.length).fill('miss');
  const remaining = {};
  for (let i = 0; i < answer.length; i++) {
    if (guess[i] !== answer[i]) remaining[answer[i]] = (remaining[answer[i]] ?? 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === answer[i]) marks[i] = 'hit';
  }
  for (let i = 0; i < guess.length; i++) {
    if (marks[i] === 'hit') continue;
    if ((remaining[guess[i]] ?? 0) > 0) {
      marks[i] = 'near';
      remaining[guess[i]]--;
    }
  }
  return marks;
}

/** Score for forging a word: base + time bonus, streak multiplier. */
export function pointsFor(game, timeLeft) {
  const base = 100 + Math.round(timeLeft) * 2;
  const mult = game.streak >= 5 ? 2 : game.streak >= 3 ? 1.5 : 1;
  return Math.round(base * mult);
}

/** Submit the filled slots. Returns 'forged' | 'wrong' | 'burned' | 'ignored'. */
export function submitGuess(game) {
  const cur = game.current;
  if (!cur || game.phase !== 'playing') return 'ignored';
  if (cur.slots.some((s) => s === '')) return 'ignored';
  const guess = cur.slots.join('');
  const answer = cur.word.answer;
  if (guess === answer) {
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    game.forged += 1;
    const points = pointsFor(game, cur.timeLeft);
    game.score += points;
    game.lastGain = points;
    game.lastVerdict = 'forged';
    game.history.push({ word: cur.word, won: true, points });
    game.phase = 'roundEnd';
    return 'forged';
  }
  cur.guesses.push({ letters: guess.split(''), marks: markGuess(guess, answer) });
  cur.sparks -= 1;
  game.streak = 0;
  if (cur.sparks <= 0) {
    game.lastVerdict = 'burned';
    game.history.push({ word: cur.word, won: false, points: 0 });
    game.phase = 'roundEnd';
    return 'burned';
  }
  // Wrong guess clears the slots so the player forges again from the rack.
  clearSlots(game);
  return 'wrong';
}

/** Spend a hint: reveal the next unrevealed slot's letter. Returns the slot index or -1. */
export function useHint(game) {
  const cur = game.current;
  if (!cur || game.phase !== 'playing' || cur.hintsLeft <= 0) return -1;
  const idx = cur.slots.findIndex((s, i) => s === '' && !cur.revealed[i]);
  if (idx === -1) return -1;
  cur.hintsLeft -= 1;
  game.score = Math.max(0, game.score - HINT_COST);
  cur.slots[idx] = cur.word.answer[idx];
  cur.revealed[idx] = true;
  // The revealed letter's tile is spent too, so the rack stays honest.
  const tile = cur.tiles.find((t) => !t.used && t.letter === cur.word.answer[idx]);
  if (tile) {
    tile.used = true;
    cur.slotTiles[idx] = tile.id;
  }
  return idx;
}

/** One timer tick (seconds). Returns 'timeout' when the round runs out. */
export function tick(game, dt) {
  const cur = game.current;
  if (!cur || game.phase !== 'playing') return null;
  cur.timeLeft = Math.max(0, cur.timeLeft - dt);
  if (cur.timeLeft <= 0) {
    game.streak = 0;
    game.lastVerdict = 'timeout';
    game.history.push({ word: cur.word, won: false, points: 0 });
    game.phase = 'roundEnd';
    return 'timeout';
  }
  return null;
}

/** Move to the next round, or end the game. Returns 'playing' | 'over'. */
export function nextRound(game) {
  game.roundIndex += 1;
  if (game.roundIndex >= game.rounds.length) {
    game.phase = 'over';
    game.current = null;
    return 'over';
  }
  startRound(game);
  return 'playing';
}
