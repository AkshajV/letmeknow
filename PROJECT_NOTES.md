# Let Me Know - Project Notes

## Current Status: Milestone 1 Fixes Complete ✅
The core frontend game engine is built, robust, and handles edge cases gracefully. Answer checking is strict but forgiving for specific typos. Graph traversal supports continuous replay without resetting. State is isolated per game session.

## Tech Stack
- **Framework:** React 18 + Vite
- **State Management:** Custom React Hooks (`useGame.js`)
- **Data:** Local JSON (`blocks.json`) acting as a mock graph database
- **Persistence:** `localStorage` with corruption safety (`try...catch`)
- **Styling:** Vanilla CSS with CSS variables for theming (Mobile-first, responsive, pinch-zoom enabled)

## How to Run and Test
1. Ensure you have Node.js installed.
2. Run `npm install` (if you haven't already).
3. Run `npm run dev` to start the local development server.
4. Open the provided localhost URL (e.g., `http://localhost:5173`) in your browser.

### Verification Steps ("Done When" Criteria)
Run the following tests to verify the fixes:

1. **Strict & Forgiving Answer Checking:**
   - Go to Block C (December). Type `19`. It must be **rejected**.
   - Go to Block E (She-wolf). Type `golf`. It must be **rejected** (only 4 letters, no 1-typo allowance).
   - Go to Block A (Mars). Type `marss`. It must be **accepted**, and a small message should say "Accepted (corrected: mars)".
   - Go to Block A (Mars). Type `cars`. It must be **rejected**.

2. **Continuous Replays:**
   - Play a game to the end.
   - Click "Play Again". The game should immediately start on a new random block (preferring unseen ones) without requiring a page refresh or manual reset.
   - Play 3-4 games in a row. Ensure no block repeats within a single game, and seen blocks are reused gracefully if the graph forces it.

3. **Closing Card Isolation:**
   - Intentionally miss a block using "Let me know".
   - Finish the game. The Closing Card must show **only** the block you missed in this specific run.
   - Play again. The previous game's misses should not appear on the new closing card.

4. **No Visual Flashes or Leftovers:**
   - Answer a question quickly before the taps finish animating. Ensure the next question doesn't flash early.
   - Type text into the input box, then get the answer wrong twice. Ensure the typed text and hints are completely cleared when the next block loads.

5. **Data Safety:**
   - Open DevTools (F12) -> Application -> Local Storage.
   - Manually change the value of `lmk_seen_blocks` to `broken_json{`.
   - Refresh the page. The game should load normally without crashing (check the console for the warning message).

6. **Accessibility:**
   - On a mobile device (or mobile view in DevTools), verify you can pinch-to-zoom on the text.

## Next Steps (Milestone 2: Visual Polish & Levels)
- [ ] **Retro Aesthetic:** Integrate pixel-art fonts (e.g., VT323) and subtle CSS pixel-art/SVG thematic graphics.
- [ ] **Start Screen:** Build a proper title screen with instructions and a "Begin" button.
- [ ] **Level System:** Update `blocks.json` to include a `level` property. Modify `useGame.js` to filter links by level and track level progression.
- [ ] **Visual Feedback:** Add subtle animations for correct (green pulse) and incorrect (screen shake) answers.

## Architecture Note for Future Backend
When migrating from JSON to FastAPI + PostgreSQL:
- `blocks.json` becomes a `blocks` table.
- `answers` become a many-to-many `block_aliases` table for robust fuzzy matching.
- `links` become an `edges` table to represent the graph.