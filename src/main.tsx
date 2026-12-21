import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import "./styles.css";

const container = document.getElementById("root");
if (!container) throw new Error("缺少应用入口。");

createRoot(container).render(<App />);

// Count one app load. Hash navigation and practice answers stay in the browser.
const account = import.meta.env.VITE_GOATCOUNTER_CODE;
if (import.meta.env.PROD && location.origin === "https://shi-jiezhang.github.io"
    && location.pathname.startsWith("/lexifill/") && account && /^[a-z0-9-]+$/i.test(account)) {
  const pixel = new Image();
  pixel.referrerPolicy = "origin";
  pixel.src = `https://${account}.goatcounter.com/count?p=/lexifill/`;
}
