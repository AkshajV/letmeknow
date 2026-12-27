# Let Me Know - Project Notes

## Current Status: Milestone 1 Complete ✅
The core frontend game engine is built and functional. Players can play through a graph of questions, experience theme changes, receive targeted hints for wrong guesses, and have their progress saved locally.

## Tech Stack (Frontend Only for now)
- **Framework:** React 18 + Vite
- **State Management:** Custom React Hooks (`useGame.js`)
- **Data:** Local JSON (`blocks.json`) acting as a mock graph database
- **Persistence:** `localStorage` for seen/missed blocks
- **Styling:** Vanilla CSS with CSS variables for theming (Mobile-first, responsive)

## How to Run and Test
1. Ensure you have Node.js installed.
2. Run `npm install` (if you haven't already).
3. Run `npm run dev` to start the local development server.
4. Open the provided localhost URL (e.g., `http://localhost:5173`) in your browser.
5. **Test Cases to Verify:**
   - Play through a route and verify the theme changes (e.g., Space to Rome).
   - Type a small typo (e.g., "marss" for "mars") and verify it is accepted.
   - Type a wrong answer and verify the specific hint appears.
   - Click "Let me know" and verify the answer is revealed and the block is marked as missed.
   - Refresh the page and verify your progress (seen/missed blocks) is retained.
   - Reach the end of the route and verify the Closing Card displays correctly.
   - Click "Reset Progress" and verify the game restarts and localStorage is cleared.

## Next Steps (Milestone 2: Visual Polish & Levels)
- [ ] **Retro Aesthetic:** Integrate pixel-art fonts (e.g., VT323) and subtle CSS pixel-art/SVG thematic graphics.
- [ ] **Start Screen:** Build a proper title screen with instructions and a "Begin" button.
- [ ] **Level System:** Update `blocks.json` to include a `level` property. Modify `useGame.js` to filter links by level and track level progression.
- [ ] **Visual Feedback:** Add subtle animations for correct (green pulse) and incorrect (screen shake) answers.
- [ ] **GitHub:** Ensure all changes are committed and pushed.

## Architecture Note for Future Backend
When migrating from JSON to FastAPI + PostgreSQL:
- `blocks.json` becomes a `blocks` table.
- `answers` become a many-to-many `block_aliases` table for robust fuzzy matching.
- `links` become an `edges` table to represent the graph.