import blocksData from '../data/blocks.json';

export default function ClosingCard({ 
  history, 
  missedBlocks, 
  onReset 
}) {
  // Get the blocks the player visited
  const visitedBlocks = history.map(id => blocksData[id]);
  
  // Get the blocks they missed (answered wrong or used "Let me know")
  const missed = Array.from(missedBlocks).map(id => blocksData[id]);

  return (
    <div className="closing-card">
      <div className="closing-content">
        <h2 className="closing-title">Journey Complete</h2>
        
        {/* Big Idea */}
        <div className="big-idea">
          <h3>The Big Idea</h3>
          <p>Old stories still name the world around us.</p>
        </div>

        {/* What They Learned */}
        <div className="learned-section">
          <h3>What You Explored</h3>
          <ul className="block-list">
            {visitedBlocks.map((block, idx) => (
              <li key={idx} className="block-item">
                <span className="block-id">{block.id}.</span>
                <span className="block-question">{block.question}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* What They Missed */}
        {missed.length > 0 && (
          <div className="missed-section">
            <h3>What You Missed</h3>
            <ul className="block-list missed">
              {missed.map((block, idx) => (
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

        {/* Reset Button */}
        <button className="reset-btn" onClick={onReset}>
          Reset Progress & Play Again
        </button>
      </div>
    </div>
  );
}