
import "./style.css";

import { createGame } from "./game/createGame";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error('Element "#app" tidak ditemukan.');
}

app.innerHTML = `
  <main class="app-shell">
    <div
      id="game-container"
      aria-label="Area permainan"
    ></div>
  </main>
`;

const gameContainer =
  app.querySelector<HTMLDivElement>("#game-container");

if (!gameContainer) {
  throw new Error('Element "#game-container" tidak ditemukan.');
}

const game = createGame(gameContainer);

// Membersihkan instance game ketika Vite melakukan HMR.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    game.destroy(true);
  });
}
