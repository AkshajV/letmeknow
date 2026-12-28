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

  // Collect sources from the last block and any missed blocks in this run
  const sources = [];
  const visitedBlocks = [...currentGameCorrect, ...currentGameMissed];
  
  visitedBlocks.forEach(id => {
    const block = blocksData[id];
    if (block?.source && !sources.find(s => s.blockId === id)) {
      sources.push({ blockId: id, source: block.source });
    }
  });

  return (
    <div className="closing-card theme-space">
      <div className="app-container">
        <div className="closing-content">
          <h2 className="closing-title">Journey Complete</h2>
          
          {streak > 0 && (
            <div className="streak-badge">
              🔥 {streak} day streak
            </div>
          )}

          {/* Story of the last block played */}
          {lastBlock?.story && (
            <div className="big-idea" style={{ background: 'var(--hint-bg)', padding: '1.5rem', borderRadius: '8px', marginBottom: '1.5rem', textAlign: 'left' }}>
              <h3 className="pixel-font" style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--accent)' }}>Final Story</h3>
              <p style={{ lineHeight: '1.6' }}>{lastBlock.story.replace('<!-- CHECK -->', '')}</p>
            </div>
          )}

          {/* Sources (Hidden if empty) */}
          {sources.length > 0 && (
            <div className="sources-section">
              <h3 className="pixel-font" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Sources</h3>
              <ul className="block-list" style={{ listStyle: 'none', padding: 0 }}>
                {sources.map((item, idx) => (
                  <li key={idx} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                    <span className="pixel-font" style={{ color: 'var(--accent)', marginRight: '0.5rem' }}>{item.blockId}:</span>
                    <a href={item.source} target="_blank" rel="noopener noreferrer" className="source-link">
                      {item.source}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Game History */}
          {gameHistory.length > 0 && (
            <div className="history-section">
              <h3 className="pixel-font" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Your History</h3>
              {gameHistory.slice().reverse().map((game, idx) => (
                <div key={idx} className="history-item">
                  <div>
                    <div className="history-date">{game.date}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--secondary-text)' }}>
                      {game.correct.length} correct, {game.missed.length} missed
                    </div>
                  </div>
                  <div className="history-level">Level {game.level}</div>
                </div>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="button-row" style={{ marginTop: '2rem' }}>
            <button className="submit-btn" onClick={onPlayAgain}>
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