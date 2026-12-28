export default function StartScreen({ onStartGame, streak }) {
  return (
    <div className="start-screen theme-space">
      <div className="app-container">
        <h1 className="start-title">
          <span className="sprite sprite-rocket"></span> Let Me Know
        </h1>
        <p className="start-subtitle">
          Explore history and space, one question at a time.
        </p>
        
        {streak > 0 && (
          <div className="streak-badge">
            <span className="sprite sprite-flame"></span> {streak} day streak
          </div>
        )}

        <div className="level-select">
          <button 
            className="level-btn primary" 
            onClick={() => onStartGame(1)}
          >
            Level 1: The Basics (5 questions)
          </button>
          <button 
            className="level-btn" 
            onClick={() => onStartGame(2)}
          >
            Level 2: Deep Dive (7 questions)
          </button>
        </div>
      </div>
    </div>
  );
}