# THE LAST TRANSMISSION — Expanded Game Update

A mobile-first space mystery and mini-game collection built with Node.js, Socket.IO and a lightweight browser frontend.

## Run locally

Requirements: Node.js 18+ and npm.

```bash
npm install
npm start
```

Open http://localhost:3000.

## What's included

- Solo mystery and 2–5 player multiplayer mystery.
- Quiz Arcade and Daily Transmission with 112 questions across 28 categories.
- Wrong answers show the correct answer plus a short explanation. Incorrect quiz answers deduct 25 points; correct answers earn difficulty-based points.
- Space Wordle with 300 rotating daily answer words, six attempts, a final-attempt hint, duplicate-letter-aware color feedback, streaks and XP.
- A broad accepted-guess dictionary containing 14,593 five-letter English entries, so ordinary valid words are not restricted to the small answer list.
- Daily cute space buddy character and rotating encouragement message, plus celebratory completion pop-ups.
- Redesigned home banner using the supplied space GIF, with the updated tagline “Trust your crew. Question everything.”
- Voting now uses an explicit select-then-confirm flow with a visible selected state and a Clear button.
- Results knowledge-score breakdown is collapsible.
- Quit game control during active solo/quiz/Wordle/multiplayer rounds.
- Local progress tracking for XP, quiz accuracy, topic performance, Wordle streaks and history.

## Daily content behaviour

Daily Wordle answer, daily quiz selection and the cute buddy rotate based on the device date. This means the app has a fresh daily challenge without requiring a content server. The question bank and word list are bundled locally, however: new questions are not downloaded from the internet automatically. To publish genuinely new content each day across all users, connect a maintained content API or update the server's content files.

## Multiplayer

1. Choose Multiplayer.
2. Enter your own name. Blank names are rejected; no random player names are assigned.
3. Create a room and share its six-character code, or enter a code to join.
4. Rooms support 2–5 players. The host launches when at least two players are present and all non-host players are ready.
5. One saboteur is assigned server-side.

## Data and limitations

- XP, Wordle state, quiz history and best scores are stored in local browser storage. Wordle streak dates use the device local calendar (rather than UTC), and the displayed streak expires after a missed day. There is no account system or global leaderboard.
- Multiplayer room state is held in server memory and is lost if the server restarts.
- Solo questions are sent to the browser; solo answer data is not cheat-proof.
- The banner slot remains a placeholder pending the original banner artwork. The supplied animated space GIF is used as the background.
- Browser-based visual QA and live multiplayer testing should be completed before public deployment.

## Test

```bash
npm test
```

Install dependencies first. Automated tests do not replace testing the UI in a browser.
