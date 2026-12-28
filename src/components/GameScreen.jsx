import { useState, useEffect } from 'react';

export default function GameScreen({
  currentBlock,
  strikes,
  status,
  currentHint,
  correctedSpelling,
  onSubmit,
  onTeachMe,
  onContinue
}) {
  const [input, setInput] = useState('');
  const [visibleTaps, setVisibleTaps] = useState([]);

  // Animate taps and reset local state when the block changes
  useEffect(() => {
    setInput('');
    setVisibleTaps([]);
    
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
    if (input.trim() && status === 'playing') {
      onSubmit(input);
      setInput('');
    }
  };

  if (!currentBlock) return null;

  return (
    <div className={`game-screen theme-${currentBlock.theme}`}>
      <div className="game-content">
        {/* Taps animate in at the top */}
        <div className="taps-container">
          {visibleTaps.map((tap, idx) => (
            <p key={idx} className="tap">
              {tap}
            </p>
          ))}
        </div>

        {/* 
          The key prop forces React to completely remount this section 
          when the block ID changes. This prevents leftover text, hints, 
          or strikes from carrying over to the next question. 
        */}
        <div key={currentBlock.id} className="interaction-area">
          {visibleTaps.length === currentBlock.taps.length && (
            <>
              <p className="question">{currentBlock.question}</p>

              {currentHint && (
                <div className="hint-box">
                  <p>{currentHint}</p>
                </div>
              )}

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

              {status === 'playing' && (
                <form onSubmit={handleSubmit} className="input-form">
                  {correctedSpelling && (
                    <p className="correction-msg">
                      Accepted (corrected: {correctedSpelling})
                    </p>
                  )}
                  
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
                    <p className="strikes">Strike {strikes}/2</p>
                  )}
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}