import { useState } from 'react';
import blocksData from '../data/blocks.json';

export default function ClosingCard({
  currentGameResults,
  gameHistory,
  streak,
  onPlayAgain,
  onReset
}) {
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Find the last block played to display its story and apply its theme
  const lastResult = currentGameResults[currentGameResults.length - 1];
  const lastBlock = lastResult ? blocksData[lastResult.id] : null;
  const themeClass = lastBlock?.theme || 'space';
  const cleanStory = lastBlock?.story?.replace('<!-- CHECK -->', '') || '';

  // Collect sources from blocks visited in this run
  const sources = [];
  currentGameResults.forEach(r => {
    const block = blocksData[r.id];
    if (block?.source && !sources.find(s => s.blockId === r.id)) {
      sources.push({ blockId: r.id, source: block.source });
    }
  });

  // Filter missed questions for the "What You Missed" section
  const missedResults = currentGameResults.filter(r => r.status === 'missed');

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
          {missedResults.length > 0 && (
            <div className="history-section">
              <h3 className="pixel-font" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>What You Missed</h3>
              {missedResults.map((r, idx) => (
                <div key={idx} className="history-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.25rem' }}>
                  <div style={{ fontSize: '0.875rem', color: 'var(--secondary-text)' }}>
                    {r.question}
                  </div>
                  <div className="pixel-font" style={{ color: 'var(--accent)', fontSize: '1.25rem' }}>
                    {r.answer.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Expanded Game History */}
          {gameHistory.length > 0 && (
            <div className="history-section">
              <h3 className="pixel-font" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Your History</h3>
              {gameHistory.slice().reverse().map((game, gIdx) => (
                <div key={gIdx} className="history-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', borderBottom: '2px solid var(--border)', paddingBottom: '0.5rem' }}>
                    <span className="history-date">{game.date} — Level {game.level} ({game.theme})</span>
                    <span className="history-level">
                      {game.results.filter(r => r.status === 'correct').length} right
                    </span>
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, width: '100%' }}>
                    {game.results.map((r, rIdx) => (
                      <li key={rIdx} style={{ 
                        fontSize: '0.875rem', 
                        marginBottom: '0.5rem',
                        color: r.status === 'correct' ? 'var(--accent)' : 'var(--secondary-text)' 
                      }}>
                        <span style={{ marginRight: '0.5rem' }}>{r.status === 'correct' ? '✓' : '✗'}</span>
                        {r.question} — <span style={{ color: 'var(--text)' }}>{r.answer}</span>
                      </li>
                    ))}
                  </ul>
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