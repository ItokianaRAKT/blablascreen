import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./panel.css";
import { SidePanel } from "./components/SidePanel";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SidePanel />
  </StrictMode>,
);
