import "@fontsource-variable/inter";
import "@fontsource-variable/orbitron";
import "./index.css";
import "./styles/tunnel.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
