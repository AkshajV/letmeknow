import useGame from './hooks/useGame';
import blocksData from './data/blocks.json';
import StartScreen from './components/StartScreen';
import GameScreen from './components/GameScreen';
import ClosingCard from './components/ClosingCard';

function App() {
  const {
    gameState,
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
  } = useGame();

  // 1. Start Screen
  if (gameState === 'start') {
    return (
      <StartScreen 
        onStartGame={startGame} 
        streak={streak} 
      />
    );
  }

  // 2. Closing Card (Game Over)
  if (gameState === 'gameover') {
    // Find the last block played to display its story
    const allVisited = [...currentGameCorrect, ...currentGameMissed];
    const lastBlockId = allVisited[allVisited.length - 1];
    const lastBlock = lastBlockId ? blocksData[lastBlockId] : null;

    return (
      <ClosingCard 
        lastBlock={lastBlock}
        currentGameCorrect={currentGameCorrect}
        currentGameMissed={currentGameMissed}
        gameHistory={gameHistory}
        streak={streak}
        onPlayAgain={playAgain}
        onReset={resetProgress}
      />
    );
  }

  // 3. Game Screen (Playing, Correct, or Revealed)
  // The key prop forces a complete remount for every new block to prevent flashes.
  return (
    <GameScreen
      key={currentBlock?.id}
      currentBlock={currentBlock}
      gameState={gameState}
      currentHint={currentHint}
      userInput={userInput}
      onSubmit={submitAnswer}
      onTeachMe={teachMe}
      onContinue={continueGame}
    />
  );
}

export default App;