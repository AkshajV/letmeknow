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
  
  // Extra letter
  if (input.length === target.length + 1) {
    for (let i = 0; i < input.length; i++) {
      if (input.slice(0, i) + input.slice(i + 1) === target) return { match: true };
    }
  }
  // Missing letter
  if (input.length === target.length - 1) {
    for (let i = 0; i < target.length; i++) {
      if (target.slice(0, i) + target.slice(i + 1) === input) return { match: true };
    }
  }
  // Same length checks
  if (input.length === target.length) {
    // Swapped neighbours
    for (let i = 0; i < input.length - 1; i++) {
      if (input[i] !== input[i + 1]) {
        const swapped = input.slice(0, i) + input[i + 1] + input[i] + input.slice(i + 2);
        if (swapped === target) return { match: true };
      }
    }
    // QWERTY neighbour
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
    // Length >= 6 any one-letter mistake
    if (target.length >= 6 && getDistance(input, target) === 1) return { match: true };
  }
  return { match: false };
}

// --- Helper: Answer Checking ---
function checkAnswer(input, answers) {
  const cleanInput = input.toLowerCase().trim();
  if (!cleanInput) return { isCorrect: false, correctedSpelling: null, isExact: true };

  // 1. Exact match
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

  // Only accept if exactly one answer matches (prevents ambiguous corrections)
  if (matchCount === 1) {
    return { isCorrect: true, correctedSpelling: bestMatch, isExact: false };
  }

  return { isCorrect: false, correctedSpelling: null, isExact: true };
}

// --- Helper: Hint Matching ---
function normalizeHint(text) {
  return text.toLowerCase().trim().replace(/\s+/g, ' ').replace(/^(a|an|the)\s+/, '').replace(/s$/, '');
}

function getHint(input, hints) {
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
  return hints.general || "Think about the clues in the taps.";
}

// --- Helper: Calculate longest path ---
function getLongestPath(startId, blocks) {
  let maxLen = 0;
  const dfs = (id, visited) => {
    if (visited.size > maxLen) maxLen = visited.size;
    const links = blocks[id]?.links || [];
    for (const nextId of links) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        dfs(nextId, visited);
        visited.delete(nextId);
      }
    }
  };
  dfs(startId, new Set([startId]));
  return maxLen;
}

// --- Constants ---
const LS_KEY_SEEN = 'lmk_seen_blocks';
const LS_KEY_MISSED = 'lmk_missed_blocks';

export default function useGame() {
  const [currentBlockId, setCurrentBlockId] = useState(null);
  const [currentGameVisited, setCurrentGameVisited] = useState(new Set());
  const [currentGameMissed, setCurrentGameMissed] = useState([]);
  
  const [globalSeen, setGlobalSeen] = useState(new Set());
  const [globalMissed, setGlobalMissed] = useState(new Set());
  
  const [strikes, setStrikes] = useState(0);
  const [status, setStatus] = useState('playing'); // 'playing' | 'correct' | 'revealed' | 'gameover'
  const [currentHint, setCurrentHint] = useState(null);
  const [userInput, setUserInput] = useState(null); // Stores what they typed for the "you typed X" message

  const validStartBlocks = useMemo(() => {
    return Object.keys(blocksData).filter(id => getLongestPath(id, blocksData) >= 3);
  }, []);

  useEffect(() => {
    let savedSeen = new Set();
    let savedMissed = new Set();
    try {
      const rawSeen = localStorage.getItem(LS_KEY_SEEN);
      const rawMissed = localStorage.getItem(LS_KEY_MISSED);
      if (rawSeen) savedSeen = new Set(JSON.parse(rawSeen));
      if (rawMissed) savedMissed = new Set(JSON.parse(rawMissed));
    } catch (e) {
      console.warn("Corrupt localStorage data cleared.", e);
      localStorage.removeItem(LS_KEY_SEEN);
      localStorage.removeItem(LS_KEY_MISSED);
    }

    setGlobalSeen(savedSeen);
    setGlobalMissed(savedMissed);

    const unseenStarts = validStartBlocks.filter(id => !savedSeen.has(id));
    const pool = unseenStarts.length > 0 ? unseenStarts : validStartBlocks;
    const startId = pool[Math.floor(Math.random() * pool.length)];

    setCurrentBlockId(startId);
    setCurrentGameVisited(new Set([startId]));
  }, [validStartBlocks]);

  const saveProgress = useCallback((newSeen, newMissed) => {
    try {
      localStorage.setItem(LS_KEY_SEEN, JSON.stringify([...newSeen]));
      localStorage.setItem(LS_KEY_MISSED, JSON.stringify([...newMissed]));
    } catch (e) {
      console.warn("Failed to save to localStorage", e);
    }
  }, []);

  const findNextBlock = useCallback((currentId, visited) => {
    const links = blocksData[currentId]?.links || [];
    const availableLinks = links.filter(id => !visited.has(id));

    if (availableLinks.length === 0) {
      setStatus('gameover');
      return;
    }

    const unseenLinks = availableLinks.filter(id => !globalSeen.has(id));
    const pool = unseenLinks.length > 0 ? unseenLinks : availableLinks;
    const nextId = pool[Math.floor(Math.random() * pool.length)];

    setCurrentBlockId(nextId);
    setCurrentGameVisited(prev => new Set([...prev, nextId]));
    setStrikes(0);
    setCurrentHint(null);
    setUserInput(null);
    setStatus('playing');
  }, [globalSeen]);

  const submitAnswer = (input) => {
    if (status !== 'playing' || !currentBlockId) return;
    const block = blocksData[currentBlockId];
    const result = checkAnswer(input, block.answers);

    if (result.isCorrect) {
      setUserInput(input); // Store what they typed
      setStatus('correct');
      
      // Mark as seen immediately so it doesn't repeat if they refresh
      const newSeen = new Set(globalSeen);
      newSeen.add(currentBlockId);
      setGlobalSeen(newSeen);
      saveProgress(newSeen, globalMissed);
    } else {
      const newStrikes = strikes + 1;
      setStrikes(newStrikes);
      setCurrentHint(getHint(input, block.hints));

      if (newStrikes >= 2) {
        const newMissedGlobal = new Set(globalMissed);
        newMissedGlobal.add(currentBlockId);
        setGlobalMissed(newMissedGlobal);
        
        const newSeen = new Set(globalSeen);
        newSeen.add(currentBlockId);
        setGlobalSeen(newSeen);
        
        setCurrentGameMissed(prev => [...prev, currentBlockId]);
        saveProgress(newSeen, newMissedGlobal);
        setStatus('revealed');
      }
    }
  };

  const teachMe = () => {
    if (status !== 'playing' || !currentBlockId) return;
    
    const newMissedGlobal = new Set(globalMissed);
    newMissedGlobal.add(currentBlockId);
    setGlobalMissed(newMissedGlobal);
    
    const newSeen = new Set(globalSeen);
    newSeen.add(currentBlockId);
    setGlobalSeen(newSeen);
    
    setCurrentGameMissed(prev => [...prev, currentBlockId]);
    saveProgress(newSeen, newMissedGlobal);
    setStatus('revealed');
  };

  const continueGame = () => {
    if (status === 'correct' || status === 'revealed') {
      findNextBlock(currentBlockId, currentGameVisited);
    }
  };

  const playAgain = () => {
    // Keeps globalSeen and globalMissed
    setCurrentGameMissed([]);
    
    const unseenStarts = validStartBlocks.filter(id => !globalSeen.has(id));
    const pool = unseenStarts.length > 0 ? unseenStarts : validStartBlocks;
    const startId = pool[Math.floor(Math.random() * pool.length)];
    
    setCurrentBlockId(startId);
    setCurrentGameVisited(new Set([startId]));
    setStrikes(0);
    setCurrentHint(null);
    setUserInput(null);
    setStatus('playing');
  };

  const resetProgress = () => {
    localStorage.removeItem(LS_KEY_SEEN);
    localStorage.removeItem(LS_KEY_MISSED);
    setGlobalSeen(new Set());
    setGlobalMissed(new Set());
    playAgain(); // Reuses the start logic
  };

  return {
    currentBlockId,
    currentBlock: currentBlockId ? blocksData[currentBlockId] : null,
    currentGameMissed,
    strikes,
    status,
    currentHint,
    userInput,
    submitAnswer,
    teachMe,
    continueGame,
    playAgain,
    resetProgress
  };
}