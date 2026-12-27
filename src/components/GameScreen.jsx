import { useState, useEffect } from 'react';

export default function GameScreen({ 
  currentBlock, 
  theme, 
  strikes, 
  status, 
  currentHint, 
  onSubmit, 
  onTeachMe, 
  onContinue 
}) {
  const [input, setInput] = useState('');
  const [visibleTaps, setVisibleTaps] = useState([]);

  // Animate taps appearing one by one
  useEffect(() => {
    if (!currentBlock) return;
    
    setVisibleTaps([]);
    let index = 0;
    
    const interval = setInterval(() => {
      if (index < currentBlock.taps.length) {
        setVisibleTaps(prev => [...prev, currentBlock.taps[index]]);
        index++;
      } else {
        clearInterval(interval);
      }
    }, 800); // Show a new tap every 800ms

    return () => clearInterval(interval);
  }, [currentBlock]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && status === 'playing') {
      onSubmit(input);
      setInput('');
    }
  };

  if (!currentBlock) return null;

  return (
    <div className={`game-screen theme-${theme}`}>
      <div className="game-content">
        {/* Taps */}
        <div className="taps-container">
          {visibleTaps.map((tap, idx) => (
            <p key={idx} className="tap">
              {tap}
            </p>
          ))}
        </div>

        {/* Question (shown after all taps) */}
        {visibleTaps.length === currentBlock.taps.length && (
          <>
            <p className="question">{currentBlock.question}</p>

            {/* Hint */}
            {currentHint && (
              <div className="hint-box">
                <p>{currentHint}</p>
              </div>
            )}

            {/* Answer revealed */}
            {status === 'revealed' && (
              <div className="answer-box">
                <p className="answer-label">Answer:</p>
                <p className="answer-text">
                  {currentBlock.answers[0].split(' ').map(word => 
                    word.charAt(0).toUpperCase() + word.slice(1)
                  ).join(' ')}
                </p>
                <button className="continue-btn" onClick={onContinue}>
                  Continue
                </button>
              </div>
            )}

            {/* Input form (only when playing) */}
            {status === 'playing' && (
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
                {strikes > 0 && (
                  <p className="strikes">
                    Strike {strikes}/2
                  </p>
                )}
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}