import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/app";
import "./styles/global.css";
import { readLocale } from "./lib/i18n/locale";

const root = document.getElementById("root");
if (!root) throw new Error("Root element is missing");
document.documentElement.lang = readLocale();
createRoot(root).render(<StrictMode><App /></StrictMode>);
