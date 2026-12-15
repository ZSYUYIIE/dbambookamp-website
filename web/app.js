import { createElement as h, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./shell.jsx";
import { lang, t, validationText } from "./i18n.js";

document.documentElement.lang = lang;
document.querySelector(".skip").textContent = t("app.skip");

// Browsers word their own form errors in the browser's language. Replace them with the app's.
const browserMessages = new WeakSet();
document.addEventListener(
  "invalid",
  (event) => {
    const field = event.target;
    if (field.validity.customError && !browserMessages.has(field)) return;
    field.setCustomValidity("");
    field.setCustomValidity(validationText(field));
    browserMessages.add(field);
  },
  true,
);
for (const type of ["input", "change"]) {
  document.addEventListener(
    type,
    (event) => {
      if (!browserMessages.has(event.target)) return;
      event.target.setCustomValidity("");
      browserMessages.delete(event.target);
    },
    true,
  );
}

createRoot(document.querySelector("#app")).render(h(StrictMode, null, h(App)));
