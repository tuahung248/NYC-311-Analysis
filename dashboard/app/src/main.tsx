import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App";
import { FilterProvider } from "@/context/FilterContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { TooltipProvider } from "@/components/ui/Tooltip";
import "./styles/tokens.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <HashRouter>
      <ThemeProvider>
        <TooltipProvider delayDuration={150}>
          <FilterProvider>
            <App />
          </FilterProvider>
        </TooltipProvider>
      </ThemeProvider>
    </HashRouter>
  </React.StrictMode>,
);
