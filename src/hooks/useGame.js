import { useState, useEffect, useCallback } from 'react';
import blocksData from '../data/blocks.json';

// --- Helper: Levenshtein Distance for "Small Typos" ---
// Calculates how many edits (insertions, deletions, substitutions) 
// are needed to change word A into word B.
function getDistance(a, b) {
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  
  const matrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(null));
  for (let i = 0; i <= a.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= b.length; j++) matrix[j][0] = j;

  for (let j = 1; j <= b.length; j++) {
    for (let i = 1; i <= a.length; i++) {
      const indicator = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,     // deletion
        matrix[j - 1][i] + 1,     // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }
  return matrix[b.length][a.length];
}

// --- Helper: Check if input matches any accepted answer ---
function checkAnswer(input, answers) {
  const cleanInput = input.toLowerCase().trim();
  
  for (const ans of answers) {
    const cleanAns = ans.toLowerCase();
    // 1. Exact match
    if (cleanInput === cleanAns) return true;
    
    // 2. Fuzzy match (allow small typos)
    // We allow a distance of up to 2 for longer words, 1 for short words
    const maxDistance = cleanAns.length > 5 ? 2 : 1;
    if (getDistance(cleanInput, cleanAns) <= maxDistance) return true;
  }
  return false;
}

// --- Helper: Get specific hint or general fallback ---
function getHint(input, hints) {
  const cleanInput = input.toLowerCase().trim();
  if (hints[cleanInput]) {
    return hints[cleanInput];
  }
  return hints.general || "Think about the clues in the taps.";
}

// --- Constants ---
const START_BLOCK_ID = 'A';
const LS_KEY_SEEN = 'tap_game_seen_blocks';
const LS_KEY_MISSED = 'tap_game_missed_blocks';

export default function useGame() {
  // --- State ---
  const [currentBlockId, setCurrentBlockId] = useState(START_BLOCK_ID);
  const [history, setHistory] = useState([START_BLOCK_ID]); // Path taken in this session
  const [seenBlocks, setSeenBlocks] = useState(new Set());   // Persistent global seen
  const [missedBlocks, setMissedBlocks] = useState(new Set()); // Persistent global missed
  
  const [strikes, setStrikes] = useState(0);
  const [status, setStatus] = useState('playing'); // 'playing' | 'revealed' | 'gameover'
  const [currentHint, setCurrentHint] = useState(null);

  // --- Initialization: Load from localStorage ---
  useEffect(() => {
    const savedSeen = localStorage.getItem(LS_KEY_SEEN);
    const savedMissed = localStorage.getItem(LS_KEY_MISSED);
    
    if (savedSeen) setSeenBlocks(new Set(JSON.parse(savedSeen)));
    if (savedMissed) setMissedBlocks(new Set(JSON.parse(savedMissed)));
  }, []);

  // --- Derived Data ---
  const currentBlock = blocksData[currentBlockId];
  const theme = currentBlock ? currentBlock.theme : 'space';

  // --- Actions ---

  const saveProgress = useCallback((newSeen, newMissed) => {
    localStorage.setItem(LS_KEY_SEEN, JSON.stringify([...newSeen]));
    localStorage.setItem(LS_KEY_MISSED, JSON.stringify([...newMissed]));
  }, []);

  const moveToNextBlock = useCallback(() => {
    // 1. Find valid links (unseen)
    const links = currentBlock.links || [];
    const unseenLinks = links.filter(id => !seenBlocks.has(id));

    if (unseenLinks.length === 0) {
      setStatus('gameover');
      return;
    }

    // 2. Pick random link
    const nextId = unseenLinks[Math.floor(Math.random() * unseenLinks.length)];
    
    // 3. Update state
    setCurrentBlockId(nextId);
    setHistory(prev => [...prev, nextId]);
    setStrikes(0);
    setCurrentHint(null);
    setStatus('playing');
  }, [currentBlock, seenBlocks]);

  const submitAnswer = (input) => {
    if (status !== 'playing') return;

    if (checkAnswer(input, currentBlock.answers)) {
      // Correct!
      const newSeen = new Set(seenBlocks);
      newSeen.add(currentBlockId);
      setSeenBlocks(newSeen);
      saveProgress(newSeen, missedBlocks);
      
      moveToNextBlock();
    } else {
      // Wrong
      const newStrikes = strikes + 1;
      setStrikes(newStrikes);
      
      // Get hint
      const hint = getHint(input, currentBlock.hints);
      setCurrentHint(hint);

      // Check if game over for this block (2 strikes)
      if (newStrikes >= 2) {
        const newMissed = new Set(missedBlocks);
        newMissed.add(currentBlockId);
        setMissedBlocks(newMissed);
        
        // We don't mark as 'seen' if they missed it? 
        // Actually, usually you don't see it again immediately, 
        // but let's mark it seen so we don't loop.
        const newSeen = new Set(seenBlocks);
        newSeen.add(currentBlockId);
        setSeenBlocks(newSeen);
        
        saveProgress(newSeen, newMissed);
        setStatus('revealed'); // Show answer and wait for user to continue
      }
    }
  };

  const teachMe = () => {
    if (status !== 'playing') return;
    
    const newMissed = new Set(missedBlocks);
    newMissed.add(currentBlockId);
    setMissedBlocks(newMissed);
    
    const newSeen = new Set(seenBlocks);
    newSeen.add(currentBlockId);
    setSeenBlocks(newSeen);
    
    saveProgress(newSeen, newMissed);
    setStatus('revealed');
  };

  const continueGame = () => {
    if (status === 'revealed') {
      moveToNextBlock();
    }
  };

  const resetProgress = () => {
    localStorage.removeItem(LS_KEY_SEEN);
    localStorage.removeItem(LS_KEY_MISSED);
    setSeenBlocks(new Set());
    setMissedBlocks(new Set());
    setCurrentBlockId(START_BLOCK_ID);
    setHistory([START_BLOCK_ID]);
    setStrikes(0);
    setCurrentHint(null);
    setStatus('playing');
  };

  return {
    currentBlock,
    theme,
    history,
    strikes,
    status,
    currentHint,
    seenBlocks,
    missedBlocks,
    submitAnswer,
    teachMe,
    continueGame,
    resetProgress
  };
}