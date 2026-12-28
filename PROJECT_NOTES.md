# Let Me Know - Project Notes

## Current Status: Milestone 1 Core Fixes Complete ✅
The frontend game engine is robust. Answer checking uses advanced fuzzy matching (extra/missing letters, swapped neighbors, QWERTY neighbors). The UI flow requires a "Continue" button after correct answers, and block remounting prevents visual flashes.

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
Run the following tests to verify the four specific fixes:

1. **Advanced Autocorrect:**
   - Go to Block A (Mars). Type `marss` (extra letter). It must be accepted and show "Mars, you typed marss".
   - Type `mras` (swapped neighbors). It must be accepted and show "Mars, you typed mras".
   - Type `msrs` (QWERTY neighbor 's' instead of 'a'). It must be accepted and show "Mars, you typed msrs".
   - Type `cars` (two letters off). It must be **rejected**.
   - Type `19` for Block C (December). It must be **rejected** (strict numeric).
   - Type `golf` for Block E (She-wolf). It must be **rejected** (only 4 letters, no 1-typo allowance).

2. **Correct Answer Flow:**
   - Answer a question correctly. The game must **not** advance automatically.
   - It must show the correct answer and a "Continue" button.
   - If autocorrected, it must show "Mars, you typed [your input]".

3. **Play Again vs Reset:**
   - Play a game, miss a block, and reach the end.
   - Click "Play Again". The game starts a new route, but the missed block remains in your global history.
   - Click "Reset progress". The global history is wiped, and the game restarts fresh.

4. **No Visual Flashes:**
   - Answer a question quickly before the taps finish animating. Ensure the next question doesn't flash early.
   - Type text into the input box, get it right, and click Continue. Ensure the typed text and strike counter are completely cleared when the next block loads.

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