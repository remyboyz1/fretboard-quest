import React from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "./style.css";
import App, { ErrorBoundary } from "./App";
registerSW({
  immediate: true,
  onNeedRefresh() {
    if (confirm("A new Fretboard Quest version is ready. Update now?"))
      location.reload();
  },
  onOfflineReady() {
    document.documentElement.dataset.offlineReady = "1";
  },
});
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
