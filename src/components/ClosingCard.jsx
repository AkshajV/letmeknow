import blocksData from '../data/blocks.json';

export default function ClosingCard({ 
  lastBlock, 
  currentGameMissed, 
  onPlayAgain, 
  onReset 
}) {
  // Get the full data for the blocks missed in this specific game
  const missedBlocksData = currentGameMissed.map(id => blocksData[id]);

  // Collect sources from the last block and any missed blocks
  const sources = [];
  if (lastBlock?.source) {
    sources.push({ blockId: lastBlock.id, source: lastBlock.source });
  }
  missedBlocksData.forEach(block => {
    if (block.source && !sources.find(s => s.blockId === block.id)) {
      sources.push({ blockId: block.id, source: block.source });
    }
  });

  return (
    <div className="closing-card">
      <div className="closing-content">
        <h2 className="closing-title">Journey Complete</h2>
        
        {/* Story of the last block played */}
        {lastBlock?.story && (
          <div className="big-idea">
            <h3>Final Story</h3>
            <p>{lastBlock.story}</p>
          </div>
        )}

        {/* What they missed in THIS game only */}
        {missedBlocksData.length > 0 && (
          <div className="missed-section">
            <h3>What You Missed</h3>
            <ul className="block-list missed">
              {missedBlocksData.map((block, idx) => (
                <li key={idx} className="block-item">
                  <span className="block-id">{block.id}.</span>
                  <span className="block-answer">
                    {block.answers[0].split(' ').map(word => 
                      word.charAt(0).toUpperCase() + word.slice(1)
                    ).join(' ')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Sources (Hidden if empty) */}
        {sources.length > 0 && (
          <div className="sources-section">
            <h3>Sources</h3>
            <ul className="block-list">
              {sources.map((item, idx) => (
                <li key={idx} className="block-item">
                  <span className="block-id">{item.blockId}:</span>
                  <a href={item.source} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>
                    {item.source}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Action Buttons */}
        <div className="button-row" style={{ marginTop: '2rem' }}>
          <button className="submit-btn" onClick={onPlayAgain}>
            Play Again
          </button>
          <button className="teach-btn" onClick={onReset}>
            Reset progress
          </button>
        </div>
      </div>
    </div>
  );
}