# Let Me Know - Project Notes

## Current Status: Milestone 2 Complete ✅
The game features a strict retro pixel aesthetic, two distinct levels (5 and 7 questions) with strict graph-traversal pathfinding, unlimited guesses with progressive clues, and a persistent history/streak system with shape-validated localStorage.

## Tech Stack
- **Framework:** React 18 + Vite
- **State Management:** Custom React Hooks (`useGame.js`)
- **Data:** Local JSON (`blocks.json`) acting as a mock graph database
- **Persistence:** `localStorage` with strict shape validation (`isValidHistory`)
- **Styling:** Vanilla CSS with CSS variables, self-hosted fonts (VT323, Inter), and inline SVG pixel sprites.

## Setup & Assets
- **Fonts:** Download `VT323-Regular.woff2`, `Inter-Regular.woff2`, and `Inter-SemiBold.woff2` and place them in the `public/fonts/` directory. The CSS is configured to load them from there.
- **Sprites:** All pixel sprites (flame, planet, rocket, column, laurel) are inline SVG data URIs in `index.css`. No external image assets are required.

## How to Run and Test

### Development
1. Run `npm run dev` to start the local development server.
2. Open the provided localhost URL (e.g., `http://localhost:5173`) in your browser.

### Production Build
To verify the final production build and check file sizes:
1. Run `npm run build`.
2. Check the terminal output. It will list the file sizes (e.g., `dist/assets/index-xyz.css: 5.2 kB`, `dist/assets/index-abc.js: 48.1 kB`).
3. Run `npm run preview` to view the production build locally.

### Verification Steps ("Done When" Criteria)
Run the following tests to verify Milestone 2:

1. **Route Length & Variety:**
   - Play Level 1. It must have exactly 5 questions.
   - Play Level 2. It must have exactly 7 questions.
   - Play three games in a row on each level. The routes should vary (different starting blocks and paths) because the pathfinder prefers unseen blocks.
   - Ensure routes strictly follow the `links` in the JSON.

2. **Closing Card & History:**
   - Finish a game with a mix of right and missed answers. 
   - The Closing Card must show the story of the *last block played* and list the specific questions/answers missed in *this game only*.
   - The History section must show the date, level, and counts of right/missed for all past games.

3. **Data Safety:**
   - Open DevTools (F12) -> Application -> Local Storage. 
   - Manually change `lmk_history` to `broken_json{` or `{"invalid": "shape"}`. 
   - Refresh the page. The game should load normally without crashing, discarding the bad data.

4. **Visuals & Mobile:**
   - Verify every screen fills the full height with its theme (no white gaps).
   - Verify the pixel style: square corners, 4px borders, hard offset shadows, and buttons that press down on click.
   - Open DevTools mobile view. Verify it is readable, usable, and has **no sideways scrolling**.

5. **Typo Logic:**
   - Type an exact alternative answer (e.g., "10" for Block C, "wolf" for Block E). It must be accepted, and the UI must **not** show the "you typed X" message.
   - Type a fuzzy typo (e.g., "marss" for Block A). It must be accepted, and the UI **must** show "you typed marss".

6. **Content Check:**
   - Search the `src/data/blocks.json` file for `<!-- CHECK -->`. These markers indicate new facts that need your manual verification before publishing.

## Next Steps (Milestone 3: Backend Migration)
- [ ] Set up Python FastAPI backend.
- [ ] Set up PostgreSQL database.
- [ ] Migrate `blocks.json` to database tables (`blocks`, `aliases`, `edges`).
- [ ] Replace client-side route generation with backend graph traversal.