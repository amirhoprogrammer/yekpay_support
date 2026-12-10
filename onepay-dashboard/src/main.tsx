import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import App from "./App.tsx";

async function enableMocking() {
  const { worker } = await import("./mocks/browser");

  await worker.start({
    onUnhandledFrame: "bypass",
  });

  const { startLiveTransactions } = await import("./mocks/liveTransactions");

  startLiveTransactions();
}

enableMocking()
  .then(() => {
    const rootElement = document.getElementById("root");

    if (!rootElement) {
      throw new Error("Root element not found");
    }

    createRoot(rootElement).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  })
  .catch((error: unknown) => {
    console.error("Application initialization failed:", error);
  });
