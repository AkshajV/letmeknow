import { useState } from 'react';
import blocksData from '../data/blocks.json';

export default function ClosingCard({
  lastBlock,
  currentGameCorrect,
  currentGameMissed,
  gameHistory,
  streak,
  onPlayAgain,
  onReset
}) {
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Collect sources from blocks visited in this run
  const sources = [];
  const visitedBlocks = [...currentGameCorrect, ...currentGameMissed];
  
  visitedBlocks.forEach(id => {
    const block = blocksData[id];
    if (block?.source && !sources.find(s => s.blockId === id)) {
      sources.push({ blockId: id, source: block.source });
    }
  });

  const cleanStory = lastBlock?.story?.replace('<!-- CHECK -->', '') || '';
  const themeClass = lastBlock?.theme || 'space';

  return (
    <div className={`closing-card theme-${themeClass}`}>
      <div className="app-container">
        <div className="closing-content">
          <h2 className="closing-title">Journey Complete</h2>
          
          {streak > 0 && (
            <div className="streak-badge">
              <span className="sprite sprite-flame"></span> {streak} day streak
            </div>
          )}

          {/* Story of the last block played */}
          {cleanStory && (
            <div className="hint-box" style={{ borderLeftWidth: '4px', marginBottom: '2rem', textAlign: 'left' }}>
              <h3 className="pixel-font" style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--accent)' }}>Final Story</h3>
              <p style={{ lineHeight: '1.6' }}>{cleanStory}</p>
            </div>
          )}

          {/* Missed in this game */}
          {currentGameMissed.length > 0 && (
            <div className="history-section">
              <h3 className="pixel-font" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>What You Missed</h3>
              {currentGameMissed.map(id => {
                const block = blocksData[id];
                const primaryAnswer = block.answers[0].split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                return (
                  <div key={id} className="history-item">
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.875rem', color: 'var(--secondary-text)', marginBottom: '0.25rem' }}>
                        {block.question}
                      </div>
                      <div className="pixel-font" style={{ color: 'var(--accent)', fontSize: '1.25rem' }}>
                        {primaryAnswer}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Game History */}
          {gameHistory.length > 0 && (
            <div className="history-section">
              <h3 className="pixel-font" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Your History</h3>
              {gameHistory.slice().reverse().map((game, idx) => (
                <div key={idx} className="history-item">
                  <div>
                    <div className="history-date">{game.date}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--secondary-text)' }}>
                      {game.correct.length} right, {game.missed.length} missed
                    </div>
                  </div>
                  <div className="history-level">Level {game.level}</div>
                </div>
              ))}
            </div>
          )}

          {/* Sources (Hidden if empty) */}
          {sources.length > 0 && (
            <div className="sources-section">
              <h3 className="pixel-font" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Sources</h3>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {sources.map((item, idx) => (
                  <li key={idx} style={{ padding: '0.5rem 0', borderBottom: '2px solid var(--border)' }}>
                    <span className="pixel-font" style={{ color: 'var(--accent)', marginRight: '0.5rem' }}>{item.blockId}:</span>
                    <a href={item.source} target="_blank" rel="noopener noreferrer" className="source-link">
                      {item.source}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Action Buttons */}
          <div className="button-row" style={{ marginTop: '2rem' }}>
            <button className="primary" onClick={onPlayAgain}>
              Play Again
            </button>
            
            {!showResetConfirm ? (
              <button className="teach-btn" onClick={() => setShowResetConfirm(true)}>
                Reset progress
              </button>
            ) : (
              <div className="button-row" style={{ flex: 2, gap: '0.5rem' }}>
                <button 
                  className="teach-btn" 
                  onClick={() => {
                    onReset();
                    setShowResetConfirm(false);
                  }}
                  style={{ borderColor: '#ef4444', color: '#ef4444' }}
                >
                  Yes, clear all
                </button>
                <button className="teach-btn" onClick={() => setShowResetConfirm(false)}>
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}