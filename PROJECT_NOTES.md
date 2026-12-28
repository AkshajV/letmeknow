# Let Me Know - Project Notes

## Current Status: Milestone 2 Complete ✅
The game now features a retro pixel aesthetic, two distinct levels (5 and 7 questions), unlimited guesses with progressive clues, and a persistent history/streak system. 

## Tech Stack
- **Framework:** React 18 + Vite
- **State Management:** Custom React Hooks (`useGame.js`)
- **Data:** Local JSON (`blocks.json`) acting as a mock graph database
- **Persistence:** `localStorage` with corruption safety (`try...catch`)
- **Styling:** Vanilla CSS with CSS variables, Google Fonts (VT323, Inter), and inline SVG sprites for themes.

## How to Run and Test

### Development
1. Run `npm run dev` to start the local development server.
2. Open the provided localhost URL (e.g., `http://localhost:5173`) in your browser.

### Production Build
To verify the final production build and check file sizes:
1. Run `npm run build`.
2. Run `npm run preview` to view the production build locally.
3. Check the terminal output of the `build` command. It will list the file sizes (e.g., `dist/assets/index-xyz.css: 4.5 kB`, `dist/assets/index-abc.js: 45.2 kB`).

### Verification Steps ("Done When" Criteria)
Run the following tests to verify Milestone 2:

1. **Route Length & Variety:**
   - Play Level 1. It must have exactly 5 questions.
   - Play Level 2. It must have exactly 7 questions.
   - Play three games in a row on each level. The routes should vary (different starting blocks and paths).
   - Ensure no block repeats within a single game.

2. **History & Streak:**
   - Finish a game. Check the Closing Card for the history list.
   - Refresh the page. The history and streak must survive.
   - Open DevTools (F12) -> Application -> Local Storage. Manually change `lmk_history` to `broken_json{`. Refresh the page. The game should load normally without crashing.

3. **Mobile Usability:**
   - Open DevTools (F12) and toggle the device toolbar (mobile view).
   - Verify the game is readable, usable, and has **no sideways scrolling**.
   - Verify you can pinch-to-zoom.

4. **Gameplay Mechanics:**
   - Type a wrong answer. A general clue appears. Type another wrong answer. The clue should get stronger (progressive).
   - Type an alternative answer (e.g., "10" for Block C, "wolf" for Block E). It must be accepted as correct, and the UI must **not** show the "you typed X" correction message.
   - Verify that the Space and Rome themes never visually give away the answer before it is revealed.

5. **Content Check:**
   - Search the `src/data/blocks.json` file for `<!-- CHECK -->`. These markers indicate new facts that need your manual verification before publishing.

## Next Steps (Milestone 3: Backend Migration)
- [ ] Set up Python FastAPI backend.
- [ ] Set up PostgreSQL database.
- [ ] Migrate `blocks.json` to database tables (`blocks`, `aliases`, `edges`).
- [ ] Replace `localStorage` history with user accounts (optional, or keep it client-side for privacy).