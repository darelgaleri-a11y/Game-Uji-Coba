
import "./style.css";

import { bootstrapApplication } from "./app/bootstrap/bootstrapApplication";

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

const application = bootstrapApplication(gameContainer);

// Tangani kegagalan startup runtime.
void application.ready.catch((error: unknown) => {
  console.error(
    "[Isometric Survival] Application startup failed.",
    error,
  );
});

// Cleanup saat Vite melakukan HMR.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    void application.dispose().catch((error: unknown) => {
      console.error(
        "[Isometric Survival] Application cleanup failed.",
        error,
      );
    });
  });
}
