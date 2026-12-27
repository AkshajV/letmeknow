import useGame from './hooks/useGame';
import GameScreen from './components/GameScreen';
import ClosingCard from './components/ClosingCard';

function App() {
  // Get all game state and actions from our custom hook
  const {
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
  } = useGame();

  // If the game is over (no more unseen blocks to visit), show the closing card
  if (status === 'gameover') {
    return (
      <ClosingCard 
        history={history}
        missedBlocks={missedBlocks}
        onReset={resetProgress}
      />
    );
  }

  // Otherwise, show the game screen
  return (
    <GameScreen
      currentBlock={currentBlock}
      theme={theme}
      strikes={strikes}
      status={status}
      currentHint={currentHint}
      onSubmit={submitAnswer}
      onTeachMe={teachMe}
      onContinue={continueGame}
    />
  );
}

export default App;