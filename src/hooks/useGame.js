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

  for (const ans of answers) {
    if (cleanInput === ans.toLowerCase()) {
      return { isCorrect: true, isExact: true, matchedAnswer: ans };
    }
  }

  if (/^\d+$/.test(cleanInput)) {
    return { isCorrect: false, isExact: true, matchedAnswer: null };
  }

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

// --- Helper: Dynamic Route Generation ---
function chooseNextBlock(currentBlock, currentGameBlocks, globalSeenIds, playerGuesses) {
  const targetLength = currentBlock.level === 1 ? 5 : 7;
  if (currentGameBlocks.length >= targetLength) return null;

  // 1. Filter candidates: same level, same theme, not yet used in this game
  const candidates = Object.values(blocksData).filter(b => 
    b.level === currentBlock.level && 
    b.theme === currentBlock.theme && 
    !currentGameBlocks.find(cb => cb.id === b.id)
  );

  if (candidates.length === 0) return null;

  // 2. Score candidates
  let bestCandidates = [];
  let maxScore = -1;

  candidates.forEach(b => {
    let score = 0;
    
    // Strongly prefer unseen blocks from global history
    if (!globalSeenIds.has(b.id)) {
      score += 100;
    }
    
    // Prefer blocks sharing tags with the current block
    const sharedTags = b.tags.filter(t => currentBlock.tags.includes(t)).length;
    score += sharedTags * 10;

    // Random tie-breaker to ensure variety
    score += Math.random(); 

    if (score > maxScore) {
      maxScore = score;
      bestCandidates = [b];
    } else if (score === maxScore) {
      bestCandidates.push(b);
    }
  });

  // 3. Pick a random block from the best candidates
  return bestCandidates[Math.floor(Math.random() * bestCandidates.length)];
}

// --- Helper: Data Shape Validation ---
function isValidHistory(data) {
  if (!Array.isArray(data)) return false;
  return data.every(item => 
    item && typeof item === 'object' &&
    typeof item.date === 'string' &&
    (item.level === 1 || item.level === 2) &&
    Array.isArray(item.results)
  );
}

// --- Constants ---
const LS_KEY_HISTORY = 'lmk_history';
const LS_KEY_META = 'lmk_meta';

export default function useGame() {
  const [gameState, setGameState] = useState('start');
  const [currentLevel, setCurrentLevel] = useState(1);
  const [currentTheme, setCurrentTheme] = useState('space');
  
  const [currentBlock, setCurrentBlock] = useState(null);
  const [currentGameBlocks, setCurrentGameBlocks] = useState([]);
  const [currentGameResults, setCurrentGameResults] = useState([]);
  
  const [gameHistory, setGameHistory] = useState([]);
  const [streak, setStreak] = useState(0);
  
  const [currentHint, setCurrentHint] = useState(null);
  const [clueIndex, setClueIndex] = useState(0);
  const [userInput, setUserInput] = useState(null);
  const [isTypo, setIsTypo] = useState(false);
  const [playerGuesses, setPlayerGuesses] = useState([]);

  // --- Initialization ---
  useEffect(() => {
    let savedHistory = [];
    let savedMeta = { streak: 0, lastPlayed: null };
    
    try {
      const rawHistory = localStorage.getItem(LS_KEY_HISTORY);
      const rawMeta = localStorage.getItem(LS_KEY_META);
      
      const parsedHistory = rawHistory ? JSON.parse(rawHistory) : null;
      const parsedMeta = rawMeta ? JSON.parse(rawMeta) : null;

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
    setCurrentLevel(level);
    
    // Pick a random theme
    const themes = ['space', 'rome'];
    const randomTheme = themes[Math.floor(Math.random() * themes.length)];
    setCurrentTheme(randomTheme);

    // Filter blocks by level and theme
    const availableBlocks = Object.values(blocksData).filter(b => b.level === level && b.theme === randomTheme);
    
    // Pick a random first block
    const startBlock = availableBlocks[Math.floor(Math.random() * availableBlocks.length)];

    setCurrentBlock(startBlock);
    setCurrentGameBlocks([startBlock]);
    setCurrentGameResults([]);
    setCurrentHint(null);
    setClueIndex(0);
    setUserInput(null);
    setIsTypo(false);
    setPlayerGuesses([]);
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
      theme: currentTheme,
      results: currentGameResults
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
  }, [currentLevel, currentTheme, currentGameResults, gameHistory, streak, saveMeta]);

  const moveToNextBlock = useCallback(() => {
    // Collect all seen IDs from history to prefer unseen blocks
    const seenIds = new Set();
    gameHistory.forEach(game => {
      game.results.forEach(r => seenIds.add(r.id));
    });

    // Check if we've reached the target length
    const targetLength = currentLevel === 1 ? 5 : 7;
    if (currentGameBlocks.length >= targetLength) {
      finishGame();
      return;
    }

    // Choose the next block dynamically
    const nextBlock = chooseNextBlock(currentBlock, currentGameBlocks, seenIds, playerGuesses);
    
    if (nextBlock) {
      setCurrentBlock(nextBlock);
      setCurrentGameBlocks(prev => [...prev, nextBlock]);
      setCurrentHint(null);
      setClueIndex(0);
      setUserInput(null);
      setIsTypo(false);
      setPlayerGuesses([]);
      setGameState('playing');
    } else {
      // Fallback if no more blocks match criteria (shouldn't happen with 10 blocks per theme/level)
      finishGame();
    }
  }, [currentBlock, currentGameBlocks, currentLevel, playerGuesses, gameHistory, finishGame]);

  const submitAnswer = (input) => {
    if (gameState !== 'playing' || !currentBlock) return;
    
    // Track guesses for the current block
    setPlayerGuesses(prev => [...prev, input]);

    const result = checkAnswer(input, currentBlock.answers);

    if (result.isCorrect) {
      setUserInput(input);
      setIsTypo(!result.isExact);
      
      const primaryAnswer = currentBlock.answers[0];
      setCurrentGameResults(prev => [...prev, {
        id: currentBlock.id,
        question: currentBlock.question,
        answer: primaryAnswer,
        status: 'correct'
      }]);
      
      setGameState('correct');
    } else {
      const specificHint = getSpecificHint(input, currentBlock.hints);
      if (specificHint) {
        setCurrentHint(specificHint);
      } else {
        const clues = currentBlock.generalClues || [];
        const currentClue = clues[Math.min(clueIndex, clues.length - 1)];
        setCurrentHint(currentClue || currentBlock.hints?.general || "Think about the clues in the taps.");
        setClueIndex(prev => prev + 1);
      }
    }
  };

  const teachMe = () => {
    if (gameState !== 'playing' || !currentBlock) return;
    
    const primaryAnswer = currentBlock.answers[0];
    setCurrentGameResults(prev => [...prev, {
      id: currentBlock.id,
      question: currentBlock.question,
      answer: primaryAnswer,
      status: 'missed'
    }]);
    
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

  return {
    gameState,
    currentLevel,
    currentTheme,
    currentBlock,
    currentGameResults,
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