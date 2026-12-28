import useGame from './hooks/useGame';
import GameScreen from './components/GameScreen';
import ClosingCard from './components/ClosingCard';

function App() {
  const {
    currentBlock,
    currentGameMissed,
    strikes,
    status,
    currentHint,
    correctedSpelling,
    submitAnswer,
    teachMe,
    continueGame,
    resetProgress
  } = useGame();

  // If the game is over (no more unseen/available blocks to visit), show the closing card
  if (status === 'gameover') {
    return (
      <ClosingCard 
        lastBlock={currentBlock}
        currentGameMissed={currentGameMissed}
        onReset={resetProgress}
      />
    );
  }

  // Otherwise, show the game screen
  return (
    <GameScreen
      currentBlock={currentBlock}
      strikes={strikes}
      status={status}
      currentHint={currentHint}
      correctedSpelling={correctedSpelling}
      onSubmit={submitAnswer}
      onTeachMe={teachMe}
      onContinue={continueGame}
    />
  );
}

export default App;