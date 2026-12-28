import { useState, useEffect, useCallback } from 'react';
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
  if (!cleanInput) return { isCorrect: false, isExact: true, matchedAnswer: null };

  // 1. Exact match against ANY listed alternative
  for (const ans of answers) {
    if (cleanInput === ans.toLowerCase()) {
      return { isCorrect: true, isExact: true, matchedAnswer: ans };
    }
  }

  // 2. Strict numeric matching (if input is a number, it must exactly match a numeric answer)
  if (/^\d+$/.test(cleanInput)) {
    return { isCorrect: false, isExact: true, matchedAnswer: null };
  }

  // 3. Fuzzy matching for typos
  let bestMatch = null;
  let matchCount = 0;

  for (const ans of answers) {
    const cleanAns = ans.toLowerCase();
    if (checkMatch(cleanInput, cleanAns).match) {
      matchCount++;
      bestMatch = ans;
    }
  }

  // Only accept if exactly one answer matches (prevents ambiguous corrections)
  if (matchCount === 1) {
    return { isCorrect: true, isExact: false, matchedAnswer: bestMatch };
  }

  return { isCorrect: false, isExact: true, matchedAnswer: null };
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

// --- Helper: Route Generation (Strict Pathfinding) ---
function findPaths(startId, targetLength, blocks, visited = new Set(), currentPath = []) {
  if (currentPath.length === targetLength) return [currentPath];
  const block = blocks[startId];
  if (!block) return [];
  
  const nextPaths = [];
  for (const nextId of block.links) {
    // Must follow links, stay on the same level, and not repeat blocks in this path
    if (!visited.has(nextId) && blocks[nextId] && blocks[nextId].level === block.level) {
      visited.add(nextId);
      nextPaths.push(...findPaths(nextId, targetLength, blocks, visited, [...currentPath, nextId]));
      visited.delete(nextId);
    }
  }
  return nextPaths;
}

function generateRoute(level, blocks, seenIds) {
  const targetLength = level === 1 ? 5 : 7;
  const levelBlocks = Object.values(blocks).filter(b => b.level === level);
  let bestPath = null;
  let bestScore = -1;

  // Find all valid paths of the exact target length
  const allPaths = [];
  for (const startBlock of levelBlocks) {
    const paths = findPaths(startBlock.id, targetLength, blocks, new Set([startBlock.id]), [startBlock.id]);
    allPaths.push(...paths);
  }

  // Score paths: heavily prefer unseen blocks, add randomness for ties
  for (const path of allPaths) {
    const unseenCount = path.filter(id => !seenIds.has(id)).length;
    const score = unseenCount * 10 + Math.random(); 
    if (score > bestScore) {
      bestScore = score;
      bestPath = path;
    }
  }
  
  return bestPath || [];
}

// --- Helper: Data Shape Validation ---
function isValidHistory(data) {
  if (!Array.isArray(data)) return false;
  return data.every(item => 
    item && typeof item === 'object' &&
    typeof item.date === 'string' &&
    (item.level === 1 || item.level === 2) &&
    Array.isArray(item.correct) &&
    Array.isArray(item.missed)
  );
}

// --- Constants ---
const LS_KEY_HISTORY = 'lmk_history';
const LS_KEY_META = 'lmk_meta';

export default function useGame() {
  const [gameState, setGameState] = useState('start');
  const [currentLevel, setCurrentLevel] = useState(1);
  const [route, setRoute] = useState([]);
  const [routeIndex, setRouteIndex] = useState(0);
  
  const [currentGameCorrect, setCurrentGameCorrect] = useState([]);
  const [currentGameMissed, setCurrentGameMissed] = useState([]);
  const [lastPlayedBlockId, setLastPlayedBlockId] = useState(null);
  
  const [gameHistory, setGameHistory] = useState([]);
  const [streak, setStreak] = useState(0);
  
  const [currentHint, setCurrentHint] = useState(null);
  const [clueIndex, setClueIndex] = useState(0);
  const [userInput, setUserInput] = useState(null);
  const [isTypo, setIsTypo] = useState(false);

  // --- Initialization ---
  useEffect(() => {
    let savedHistory = [];
    let savedMeta = { streak: 0, lastPlayed: null };
    
    try {
      const rawHistory = localStorage.getItem(LS_KEY_HISTORY);
      const rawMeta = localStorage.getItem(LS_KEY_META);
      
      const parsedHistory = rawHistory ? JSON.parse(rawHistory) : null;
      const parsedMeta = rawMeta ? JSON.parse(rawMeta) : null;

      // Validate shape, not just JSON syntax
      if (isValidHistory(parsedHistory)) {
        savedHistory = parsedHistory;
      } else {
        console.warn("Invalid history shape, discarding.");
        localStorage.removeItem(LS_KEY_HISTORY);
      }

      if (parsedMeta && typeof parsedMeta.streak === 'number' && typeof parsedMeta.lastPlayed === 'string') {
        savedMeta = parsedMeta;
      } else {
        console.warn("Invalid meta shape, discarding.");
        localStorage.removeItem(LS_KEY_META);
      }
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
    // Collect all seen IDs from history to prefer unseen blocks
    const seenIds = new Set();
    gameHistory.forEach(game => {
      game.correct.forEach(id => seenIds.add(id));
      game.missed.forEach(id => seenIds.add(id));
    });

    const newRoute = generateRoute(level, blocksData, seenIds);
    setCurrentLevel(level);
    setRoute(newRoute);
    setRouteIndex(0);
    setCurrentGameCorrect([]);
    setCurrentGameMissed([]);
    setLastPlayedBlockId(null);
    setCurrentHint(null);
    setClueIndex(0);
    setUserInput(null);
    setIsTypo(false);
    setGameState('playing');
  }, [gameHistory]);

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
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      if (lastPlayed === yesterday) {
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
      setIsTypo(false);
      setGameState('playing');
    }
  }, [routeIndex, route.length, finishGame]);

  const submitAnswer = (input) => {
    if (gameState !== 'playing' || !route[routeIndex]) return;
    const blockId = route[routeIndex];
    const block = blocksData[blockId];
    const result = checkAnswer(input, block.answers);

    setLastPlayedBlockId(blockId);

    if (result.isCorrect) {
      setUserInput(input);
      setIsTypo(!result.isExact); // Only true if it was a fuzzy match
      
      if (!currentGameCorrect.includes(blockId)) {
        setCurrentGameCorrect(prev => [...prev, blockId]);
      }
      
      setGameState('correct');
    } else {
      const specificHint = getSpecificHint(input, block.hints);
      if (specificHint) {
        setCurrentHint(specificHint);
      } else {
        const clues = block.generalClues || [];
        const currentClue = clues[Math.min(clueIndex, clues.length - 1)];
        setCurrentHint(currentClue || block.hints?.general || "Think about the clues in the taps.");
        setClueIndex(prev => prev + 1);
      }
    }
  };

  const teachMe = () => {
    if (gameState !== 'playing' || !route[routeIndex]) return;
    const blockId = route[routeIndex];
    setLastPlayedBlockId(blockId);
    
    if (!currentGameMissed.includes(blockId)) {
      setCurrentGameMissed(prev => [...prev, blockId]);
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
    lastPlayedBlockId,
    gameHistory,
    streak,
    currentHint,
    userInput,
    isTypo,
    startGame,
    submitAnswer,
    teachMe,
    continueGame,
    playAgain,
    resetProgress
  };
}