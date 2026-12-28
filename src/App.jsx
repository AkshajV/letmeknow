import useGame from './hooks/useGame';
import GameScreen from './components/GameScreen';
import ClosingCard from './components/ClosingCard';

function App() {
  const {
    currentBlockId,
    currentBlock,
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
  } = useGame();

  // If the game is over (no more available blocks to visit), show the closing card
  if (status === 'gameover') {
    return (
      <ClosingCard 
        lastBlock={currentBlock}
        currentGameMissed={currentGameMissed}
        onPlayAgain={playAgain}
        onReset={resetProgress}
      />
    );
  }

  // Otherwise, show the game screen. 
  // The key prop forces a complete remount for every new block.
  return (
    <GameScreen
      key={currentBlockId}
      currentBlock={currentBlock}
      strikes={strikes}
      status={status}
      currentHint={currentHint}
      userInput={userInput}
      onSubmit={submitAnswer}
      onTeachMe={teachMe}
      onContinue={continueGame}
    />
  );
}

export default App;