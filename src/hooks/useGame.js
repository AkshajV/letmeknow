import { useState, useEffect, useCallback, useMemo } from 'react';
import blocksData from '../data/blocks.json';

// --- Helper: Levenshtein Distance ---
function getDistance(a, b) {
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const matrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(null));
  for (let i = 0; i <= a.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= b.length; j++) matrix[j][0] = j;
  for (let j = 1; j <= b.length; j++) {
    for (let i = 1; i <= a.length; i++) {
      const indicator = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(matrix[j][i - 1] + 1, matrix[j - 1][i] + 1, matrix[j - 1][i - 1] + indicator);
    }
  }
  return matrix[b.length][a.length];
}

// --- Helper: Advanced Word Matching ---
function checkMatch(input, target) {
  if (input === target) return { match: true };
  if (input.length === target.length + 1) {
    for (let i = 0; i < input.length; i++) {
      if (input.slice(0, i) + input.slice(i + 1) === target) return { match: true };
    }
  }
  if (input.length === target.length - 1) {
    for (let i = 0; i < target.length; i++) {
      if (target.slice(0, i) + target.slice(i + 1) === input) return { match: true };
    }
  }
  if (input.length === target.length) {
    for (let i = 0; i < input.length - 1; i++) {
      if (input[i] !== input[i + 1]) {
        const swapped = input.slice(0, i) + input[i + 1] + input[i] + input.slice(i + 2);
        if (swapped === target) return { match: true };
      }
    }
    const qwerty = {
      q: 'w', w: 'qe', e: 'wr', r: 'et', t: 'ry', y: 'tu', u: 'yi', i: 'uo', o: 'ip', p: 'o',
      a: 'sq', s: 'awd', d: 'sef', f: 'dgr', g: 'fht', h: 'gjy', j: 'hku', k: 'jli', l: 'ko',
      z: 'x', x: 'zs', c: 'xd', v: 'cf', b: 'vg', n: 'bh', m: 'nj'
    };
    for (let i = 0; i < input.length; i++) {
      if (input[i] !== target[i] && qwerty[input[i]]?.includes(target[i])) {
        if (input.slice(0, i) + target[i] + input.slice(i + 1) === target) return { match: true };
      }
    }
    if (target.length >= 6 && getDistance(input, target) === 1) return { match: true };
  }
  return { match: false };
}

// --- Helper: Answer Checking ---
function checkAnswer(input, answers) {
  const cleanInput = input.toLowerCase().trim();
  if (!cleanInput) return { isCorrect: false, correctedSpelling: null, isExact: true };

  // 1. Exact match (handles alternatives like "10" or "wolf")
  for (const ans of answers) {
    if (cleanInput === ans.toLowerCase()) return { isCorrect: true, correctedSpelling: null, isExact: true };
  }

  // 2. Strict numeric matching
  if (/^\d+$/.test(cleanInput)) return { isCorrect: false, correctedSpelling: null, isExact: true };

  // 3. Fuzzy matching
  let bestMatch = null;
  let matchCount = 0;

  for (const ans of answers) {
    const cleanAns = ans.toLowerCase();
    if (checkMatch(cleanInput, cleanAns).match) {
      matchCount++;
      bestMatch = ans;
    }
  }

  if (matchCount === 1) {
    return { isCorrect: true, correctedSpelling: bestMatch, isExact: false };
  }

  return { isCorrect: false, correctedSpelling: null, isExact: true };
}

// --- Helper: Hint & Clue Matching ---
function normalizeHint(text) {
  return text.toLowerCase().trim().replace(/\s+/g, ' ').replace(/^(a|an|the)\s+/, '').replace(/s$/, '');
}

function getSpecificHint(input, hints) {
  const cleanInput = normalizeHint(input);
  let bestKey = null;
  let matchCount = 0;

  for (const key of Object.keys(hints)) {
    if (key === 'general') continue;
    const cleanKey = normalizeHint(key);
    if (checkMatch(cleanInput, cleanKey).match) {
      matchCount++;
      bestKey = key;
    }
  }

  if (matchCount === 1) return hints[bestKey];
  return null;
}

// --- Helper: Route Generation ---
function generateRoute(level, blocks) {
  const targetLength = level === 1 ? 5 : 7;
  const levelBlocks = Object.values(blocks).filter(b => b.level === level);
  
  // Try to find a path of the target length
  const findPath = (startId, visited, path) => {
    if (path.length === targetLength) return path;
    const current = blocks[startId];
    const links = current?.links || [];
    const available = links.filter(id => blocks[id] && blocks[id].level === level && !visited.has(id));
    
    // Shuffle available links for randomness
    available.sort(() => Math.random() - 0.5);

    for (const nextId of available) {
      visited.add(nextId);
      path.push(nextId);
      const result = findPath(nextId, visited, path);
      if (result) return result;
      path.pop();
      visited.delete(nextId);
    }
    return null;
  };

  // Try starting from unseen blocks first
  const starts = levelBlocks.map(b => b.id).sort(() => Math.random() - 0.5);
  for (const startId of starts) {
    const path = findPath(startId, new Set([startId]), [startId]);
    if (path) return path;
  }

  // Fallback: just return the first N blocks of this level if graph is too sparse
  return levelBlocks.slice(0, targetLength).map(b => b.id);
}

// --- Constants ---
const LS_KEY_HISTORY = 'lmk_history';
const LS_KEY_META = 'lmk_meta';

export default function useGame() {
  const [gameState, setGameState] = useState('start'); // 'start', 'playing', 'correct', 'revealed', 'gameover'
  const [currentLevel, setCurrentLevel] = useState(1);
  const [route, setRoute] = useState([]);
  const [routeIndex, setRouteIndex] = useState(0);
  
  const [currentGameCorrect, setCurrentGameCorrect] = useState([]);
  const [currentGameMissed, setCurrentGameMissed] = useState([]);
  
  const [gameHistory, setGameHistory] = useState([]);
  const [streak, setStreak] = useState(0);
  
  const [currentHint, setCurrentHint] = useState(null);
  const [clueIndex, setClueIndex] = useState(0);
  const [userInput, setUserInput] = useState(null);

  // --- Initialization ---
  useEffect(() => {
    let savedHistory = [];
    let savedMeta = { streak: 0, lastPlayed: null };
    
    try {
      const rawHistory = localStorage.getItem(LS_KEY_HISTORY);
      const rawMeta = localStorage.getItem(LS_KEY_META);
      if (rawHistory) savedHistory = JSON.parse(rawHistory);
      if (rawMeta) savedMeta = JSON.parse(rawMeta);
    } catch (e) {
      console.warn("Corrupt localStorage data cleared.", e);
      localStorage.removeItem(LS_KEY_HISTORY);
      localStorage.removeItem(LS_KEY_META);
    }

    setGameHistory(savedHistory);
    setStreak(savedMeta.streak || 0);
  }, []);

  // --- Actions ---
  const startGame = useCallback((level) => {
    const newRoute = generateRoute(level, blocksData);
    setCurrentLevel(level);
    setRoute(newRoute);
    setRouteIndex(0);
    setCurrentGameCorrect([]);
    setCurrentGameMissed([]);
    setCurrentHint(null);
    setClueIndex(0);
    setUserInput(null);
    setGameState('playing');
  }, []);

  const saveMeta = useCallback((newStreak) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      localStorage.setItem(LS_KEY_META, JSON.stringify({ streak: newStreak, lastPlayed: today }));
    } catch (e) {
      console.warn("Failed to save meta", e);
    }
  }, []);

  const finishGame = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    const lastPlayed = gameHistory.length > 0 ? gameHistory[gameHistory.length - 1].date : null;
    
    let newStreak = streak;
    if (lastPlayed !== today) {
      if (lastPlayed === new Date(Date.now() - 86400000).toISOString().split('T')[0]) {
        newStreak += 1;
      } else {
        newStreak = 1;
      }
    }

    const newHistoryEntry = {
      date: today,
      level: currentLevel,
      correct: currentGameCorrect,
      missed: currentGameMissed
    };

    const newHistory = [...gameHistory, newHistoryEntry];
    setGameHistory(newHistory);
    setStreak(newStreak);
    
    try {
      localStorage.setItem(LS_KEY_HISTORY, JSON.stringify(newHistory));
      saveMeta(newStreak);
    } catch (e) {
      console.warn("Failed to save history", e);
    }

    setGameState('gameover');
  }, [currentLevel, currentGameCorrect, currentGameMissed, gameHistory, streak, saveMeta]);

  const moveToNextBlock = useCallback(() => {
    if (routeIndex + 1 >= route.length) {
      finishGame();
    } else {
      setRouteIndex(prev => prev + 1);
      setCurrentHint(null);
      setClueIndex(0);
      setUserInput(null);
      setGameState('playing');
    }
  }, [routeIndex, route.length, finishGame]);

  const submitAnswer = (input) => {
    if (gameState !== 'playing' || !route[routeIndex]) return;
    const block = blocksData[route[routeIndex]];
    const result = checkAnswer(input, block.answers);

    if (result.isCorrect) {
      setUserInput(input);
      
      if (!currentGameCorrect.includes(block.id)) {
        setCurrentGameCorrect(prev => [...prev, block.id]);
      }
      
      setGameState('correct');
    } else {
      const specificHint = getSpecificHint(input, block.hints);
      if (specificHint) {
        setCurrentHint(specificHint);
      } else {
        // Use progressive general clues
        const clues = block.generalClues || [];
        const currentClue = clues[Math.min(clueIndex, clues.length - 1)];
        setCurrentHint(currentClue || block.hints?.general || "Think about the clues in the taps.");
        setClueIndex(prev => prev + 1);
      }
    }
  };

  const teachMe = () => {
    if (gameState !== 'playing' || !route[routeIndex]) return;
    const block = blocksData[route[routeIndex]];
    
    if (!currentGameMissed.includes(block.id)) {
      setCurrentGameMissed(prev => [...prev, block.id]);
    }
    
    setGameState('revealed');
  };

  const continueGame = () => {
    if (gameState === 'correct' || gameState === 'revealed') {
      moveToNextBlock();
    }
  };

  const playAgain = () => {
    setGameState('start');
  };

  const resetProgress = () => {
    localStorage.removeItem(LS_KEY_HISTORY);
    localStorage.removeItem(LS_KEY_META);
    setGameHistory([]);
    setStreak(0);
    setGameState('start');
  };

  const currentBlockId = route[routeIndex] || null;
  const currentBlock = currentBlockId ? blocksData[currentBlockId] : null;

  return {
    gameState,
    currentLevel,
    currentBlock,
    currentGameCorrect,
    currentGameMissed,
    gameHistory,
    streak,
    currentHint,
    userInput,
    startGame,
    submitAnswer,
    teachMe,
    continueGame,
    playAgain,
    resetProgress
  };
}