import { useState, useEffect } from 'react';

export default function GameScreen({
  currentBlock,
  gameState,
  currentHint,
  userInput,
  onSubmit,
  onTeachMe,
  onContinue
}) {
  const [input, setInput] = useState('');
  const [visibleTaps, setVisibleTaps] = useState([]);

  // Animate taps. The parent component handles the key={currentBlockId} 
  // to force a complete remount for every new block.
  useEffect(() => {
    let index = 0;
    const interval = setInterval(() => {
      if (index < currentBlock.taps.length) {
        setVisibleTaps(prev => [...prev, currentBlock.taps[index]]);
        index++;
      } else {
        clearInterval(interval);
      }
    }, 800);

    return () => clearInterval(interval);
  }, [currentBlock]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && gameState === 'playing') {
      onSubmit(input);
      setInput('');
    }
  };

  if (!currentBlock) return null;

  // Format the primary answer for display (Title Case)
  const canonicalAnswer = currentBlock.answers[0]
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return (
    <div className={`game-screen theme-${currentBlock.theme}`}>
      <div className="app-container">
        <div className="game-content">
          <div className="taps-container">
            {visibleTaps.map((tap, idx) => (
              <p key={idx} className="tap">
                {tap}
              </p>
            ))}
          </div>

          {/* The question and interaction area only render after all taps are visible. */}
          {visibleTaps.length === currentBlock.taps.length && (
            <div className="interaction-area">
              <p className="question">{currentBlock.question}</p>

              {currentHint && (
                <div className="hint-box">
                  <p>{currentHint}</p>
                </div>
              )}

              {/* Correct Answer State */}
              {gameState === 'correct' && (
                <div className="answer-box">
                  <p className="answer-label">Correct!</p>
                  <p className="answer-text">
                    {canonicalAnswer}
                    {/* Only show "you typed X" if it wasn't an exact match for the primary answer */}
                    {userInput && userInput.toLowerCase().trim() !== currentBlock.answers[0].toLowerCase() && (
                      <span className="correction-detail">, you typed {userInput}</span>
                    )}
                  </p>
                  <button className="continue-btn" onClick={onContinue}>
                    Continue
                  </button>
                </div>
              )}

              {/* Revealed (Missed) State */}
              {gameState === 'revealed' && (
                <div className="answer-box">
                  <p className="answer-label">Answer:</p>
                  <p className="answer-text">{canonicalAnswer}</p>
                  <button className="continue-btn" onClick={onContinue}>
                    Continue
                  </button>
                </div>
              )}

              {/* Playing State */}
              {gameState === 'playing' && (
                <form onSubmit={handleSubmit} className="input-form">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your answer..."
                    className="answer-input"
                    autoFocus
                    autoComplete="off"
                  />
                  
                  <div className="button-row">
                    <button type="submit" className="submit-btn">
                      Submit
                    </button>
                    <button 
                      type="button" 
                      className="teach-btn" 
                      onClick={onTeachMe}
                    >
                      Let me know
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}