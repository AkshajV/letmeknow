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

// --- Helper: Calculate longest path from a node (for start block validation) ---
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

// --- Helper: Answer Checking ---
function checkAnswer(input, answers) {
  const cleanInput = input.toLowerCase().trim().replace(/\s+/g, ' ');
  if (!cleanInput) return { isCorrect: false, correctedSpelling: null };

  // 1. Exact match
  for (const ans of answers) {
    if (cleanInput === ans.toLowerCase()) return { isCorrect: true, correctedSpelling: null };
  }

  // 2. Strict numeric matching
  if (/^\d+$/.test(cleanInput)) {
    return { isCorrect: false, correctedSpelling: null };
  }

  // 3. Fuzzy matching for words
  for (const ans of answers) {
    const cleanAns = ans.toLowerCase();

    // Forgive one accidentally repeated letter (e.g., "marss" -> "mars")
    if (cleanInput.length === cleanAns.length + 1) {
      for (let i = 0; i < cleanInput.length - 1; i++) {
        if (cleanInput[i] === cleanInput[i + 1]) {
          const reduced = cleanInput.slice(0, i) + cleanInput.slice(i + 1);
          if (reduced === cleanAns) {
            return { isCorrect: true, correctedSpelling: ans };
          }
        }
      }
    }

    // Allow 1 typo ONLY for answers longer than 4 letters
    if (cleanAns.length > 4 && getDistance(cleanInput, cleanAns) <= 1) {
      return { isCorrect: true, correctedSpelling: ans };
    }
  }

  return { isCorrect: false, correctedSpelling: null };
}

// --- Helper: Hint Matching (handles plurals and articles) ---
function normalizeHint(text) {
  return text.toLowerCase().trim().replace(/\s+/g, ' ')
    .replace(/^(a|an|the)\s+/, '')
    .replace(/s$/, ''); 
}

function getHint(input, hints) {
  const cleanInput = normalizeHint(input);
  for (const [key, value] of Object.entries(hints)) {
    if (key === 'general') continue;
    if (normalizeHint(key) === cleanInput) return value;
  }
  return hints.general || "Think about the clues in the taps.";
}

// --- Constants ---
const LS_KEY_SEEN = 'lmk_seen_blocks';
const LS_KEY_MISSED = 'lmk_missed_blocks';

export default function useGame() {
  // --- State ---
  const [currentBlockId, setCurrentBlockId] = useState(null);
  const [currentGameVisited, setCurrentGameVisited] = useState(new Set());
  const [currentGameMissed, setCurrentGameMissed] = useState([]);
  
  const [globalSeen, setGlobalSeen] = useState(new Set());
  const [globalMissed, setGlobalMissed] = useState(new Set());
  
  const [strikes, setStrikes] = useState(0);
  const [status, setStatus] = useState('playing'); // 'playing' | 'revealed' | 'gameover'
  const [currentHint, setCurrentHint] = useState(null);
  const [correctedSpelling, setCorrectedSpelling] = useState(null);

  // --- Initialization ---
  const validStartBlocks = useMemo(() => {
    return Object.keys(blocksData).filter(id => getLongestPath(id, blocksData) >= 3);
  }, []);

  useEffect(() => {
    // Safe localStorage loading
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

    // Pick a random start block, preferring unseen ones
    const unseenStarts = validStartBlocks.filter(id => !savedSeen.has(id));
    const pool = unseenStarts.length > 0 ? unseenStarts : validStartBlocks;
    const startId = pool[Math.floor(Math.random() * pool.length)];

    setCurrentBlockId(startId);
    setCurrentGameVisited(new Set([startId]));
  }, [validStartBlocks]);

  // --- Actions ---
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
    // Never repeat a block in the current game
    const availableLinks = links.filter(id => !visited.has(id));

    if (availableLinks.length === 0) {
      setStatus('gameover');
      return;
    }

    // Prefer unseen linked blocks, reuse seen ones if needed
    const unseenLinks = availableLinks.filter(id => !globalSeen.has(id));
    const pool = unseenLinks.length > 0 ? unseenLinks : availableLinks;
    const nextId = pool[Math.floor(Math.random() * pool.length)];

    setCurrentBlockId(nextId);
    setCurrentGameVisited(prev => new Set([...prev, nextId]));
    setStrikes(0);
    setCurrentHint(null);
    setCorrectedSpelling(null);
    setStatus('playing');
  }, [globalSeen]);

  const submitAnswer = (input) => {
    if (status !== 'playing' || !currentBlockId) return;
    const block = blocksData[currentBlockId];

    const result = checkAnswer(input, block.answers);

    if (result.isCorrect) {
      const newSeen = new Set(globalSeen);
      newSeen.add(currentBlockId);
      setGlobalSeen(newSeen);
      saveProgress(newSeen, globalMissed);
      
      findNextBlock(currentBlockId, currentGameVisited);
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
    if (status === 'revealed') {
      findNextBlock(currentBlockId, currentGameVisited);
    }
  };

  const resetProgress = () => {
    localStorage.removeItem(LS_KEY_SEEN);
    localStorage.removeItem(LS_KEY_MISSED);
    setGlobalSeen(new Set());
    setGlobalMissed(new Set());
    setCurrentGameMissed([]);
    
    const startId = validStartBlocks[Math.floor(Math.random() * validStartBlocks.length)];
    setCurrentBlockId(startId);
    setCurrentGameVisited(new Set([startId]));
    setStrikes(0);
    setCurrentHint(null);
    setCorrectedSpelling(null);
    setStatus('playing');
  };

  return {
    currentBlock: currentBlockId ? blocksData[currentBlockId] : null,
    currentGameMissed,
    strikes,
    status,
    currentHint,
    correctedSpelling,
    submitAnswer,
    teachMe,
    continueGame,
    resetProgress
  };
}