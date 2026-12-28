import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load blocks data
const blocksPath = path.join(__dirname, 'data', 'blocks.json');
const blocksData = JSON.parse(fs.readFileSync(blocksPath, 'utf8'));

// --- Replicated Logic from useGame.js ---
function chooseNextBlock(currentBlock, currentGameBlocks, globalSeenIds) {
  const targetLength = currentBlock.level === 1 ? 5 : 7;
  if (currentGameBlocks.length >= targetLength) return null;

  const candidates = Object.values(blocksData).filter(b => 
    b.level === currentBlock.level && 
    b.theme === currentBlock.theme && 
    !currentGameBlocks.find(cb => cb.id === b.id)
  );

  if (candidates.length === 0) return null;

  let bestCandidates = [];
  let maxScore = -1;

  candidates.forEach(b => {
    let score = 0;
    if (!globalSeenIds.has(b.id)) score += 100;
    const sharedTags = b.tags.filter(t => currentBlock.tags.includes(t)).length;
    score += sharedTags * 10;
    score += Math.random(); 

    if (score > maxScore) {
      maxScore = score;
      bestCandidates = [b];
    } else if (score === maxScore) {
      bestCandidates.push(b);
    }
  });

  return bestCandidates[Math.floor(Math.random() * bestCandidates.length)];
}

function simulateGame(level) {
  const themes = ['space', 'rome'];
  const randomTheme = themes[Math.floor(Math.random() * themes.length)];
  
  const availableBlocks = Object.values(blocksData).filter(b => b.level === level && b.theme === randomTheme);
  if (availableBlocks.length === 0) return null;
  
  const startBlock = availableBlocks[Math.floor(Math.random() * availableBlocks.length)];
  const route = [startBlock];
  
  // Use an empty set for globalSeenIds to force the algorithm to rely on tags/randomness for variety
  const globalSeenIds = new Set(); 

  while (route.length < (level === 1 ? 5 : 7)) {
    const currentBlock = route[route.length - 1];
    const nextBlock = chooseNextBlock(currentBlock, route, globalSeenIds);
    
    if (!nextBlock) {
      // Route generation failed to reach target length
      return null; 
    }
    route.push(nextBlock);
  }
  
  return {
    theme: randomTheme,
    route: route.map(b => b.id)
  };
}

// --- Test Execution ---
console.log('Starting route generation tests...\n');

const results = {
  1: { games: [], themes: new Set(), uniqueRoutes: new Set(), allBlocksReached: new Set() },
  2: { games: [], themes: new Set(), uniqueRoutes: new Set(), allBlocksReached: new Set() }
};

let allPassed = true;

for (const level of [1, 2]) {
  const targetLength = level === 1 ? 5 : 7;
  console.log(`--- Testing Level ${level} (Target length: ${targetLength}) ---`);
  
  for (let i = 0; i < 200; i++) {
    const game = simulateGame(level);
    if (!game) {
      console.error(`FAIL: Game ${i + 1} failed to generate a full route.`);
      allPassed = false;
      continue;
    }
    
    results[level].games.push(game);
    results[level].themes.add(game.theme);
    results[level].uniqueRoutes.add(game.route.join('-'));
    game.route.forEach(id => results[level].allBlocksReached.add(id));
  }
}

// --- Assertions ---

// 1. Correct Lengths
console.log('\n1. Route Lengths:');
for (const level of [1, 2]) {
  const target = level === 1 ? 5 : 7;
  const allCorrectLength = results[level].games.every(g => g.route.length === target);
  if (allCorrectLength) {
    console.log(`   [PASS] All 200 Level ${level} games have exactly ${target} blocks.`);
  } else {
    console.log(`   [FAIL] Some Level ${level} games did not reach ${target} blocks.`);
    allPassed = false;
  }
}

// 2. Both Themes
console.log('\n2. Theme Variety:');
for (const level of [1, 2]) {
  const hasBothThemes = results[level].themes.has('space') && results[level].themes.has('rome');
  if (hasBothThemes) {
    console.log(`   [PASS] Level ${level} generated both 'space' and 'rome' themes.`);
  } else {
    console.log(`   [FAIL] Level ${level} only generated themes: ${Array.from(results[level].themes).join(', ')}`);
    allPassed = false;
  }
}

// 3. At least 50 different routes
console.log('\n3. Route Variety (Min 50 unique routes):');
for (const level of [1, 2]) {
  const count = results[level].uniqueRoutes.size;
  if (count >= 50) {
    console.log(`   [PASS] Level ${level} generated ${count} unique routes.`);
  } else {
    console.log(`   [FAIL] Level ${level} only generated ${count} unique routes.`);
    allPassed = false;
  }
}

// 4. Every block is reachable
console.log('\n4. Block Reachability:');
for (const level of [1, 2]) {
  const levelBlockIds = Object.values(blocksData).filter(b => b.level === level).map(b => b.id);
  const missingBlocks = levelBlockIds.filter(id => !results[level].allBlocksReached.has(id));
  
  if (missingBlocks.length === 0) {
    console.log(`   [PASS] All ${levelBlockIds.length} Level ${level} blocks were reached.`);
  } else {
    console.log(`   [FAIL] Level ${level} missed blocks: ${missingBlocks.join(', ')}`);
    allPassed = false;
  }
}

console.log('\n========================================');
if (allPassed) {
  console.log('ALL TESTS PASSED! Route generation is robust.');
} else {
  console.log('SOME TESTS FAILED. Please review the output above.');
}
console.log('========================================\n');