import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

/**
 * Layers, inside out. A layer may import only from layers above it in this list:
 *
 *   src/types.ts   shared kernel: the shapes every layer speaks in
 *   src/data/      domain knowledge: the cards, the spreads, the lore
 *   src/core/      domain rules: shuffles, the duel, numerology (pure, no browser)
 *   src/state.ts   application state
 *   src/ui/        presentation: one module per screen
 *   src/main.ts    composition root
 */
const forbid = (layers, why) => ({
  "no-restricted-imports": [
    "error",
    { patterns: layers.map((layer) => ({ group: [`**/${layer}`, `**/${layer}/**`, `**/${layer}.ts`], message: why })) },
  ],
});

/** Browser things the domain must never reach for. */
const BROWSER = [
  "window",
  "document",
  "navigator",
  "localStorage",
  "sessionStorage",
  "location",
  "matchMedia",
  "requestAnimationFrame",
  "setTimeout",
  "fetch",
];
const noBrowser = {
  "no-restricted-globals": [
    "error",
    ...BROWSER.map((name) => ({ name, message: "The domain layer is pure: no browser APIs. Do this in src/ui." })),
  ],
};

export default tseslint.config(
  { ignores: ["dist/"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ["src/**/*.ts"], languageOptions: { globals: globals.browser } },
  { files: ["tests/**/*.ts", "eslint.config.js", "scripts/**/*.js"], languageOptions: { globals: globals.node } },
  { files: ["public/sw.js"], languageOptions: { globals: globals.serviceworker } },
  {
    rules: {
      eqeqeq: "error",
      "prefer-const": "error",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },

  /* ---- layer boundaries ---- */
  {
    files: ["src/types.ts"],
    rules: { ...forbid(["data", "core", "state", "ui", "main"], "The shared kernel imports nothing from the other layers."), ...noBrowser },
  },
  {
    files: ["src/data/**/*.ts"],
    rules: { ...forbid(["core", "state", "ui", "main"], "Domain data knows nothing about rules, state or screens."), ...noBrowser },
  },
  {
    files: ["src/core/**/*.ts"],
    rules: { ...forbid(["state", "ui", "main"], "Domain rules must not depend on application state or the UI."), ...noBrowser },
  },
  {
    files: ["src/state.ts"],
    rules: { ...forbid(["ui", "main"], "Application state must not depend on the UI."), ...noBrowser },
  },
  {
    files: ["src/ui/**/*.ts"],
    rules: forbid(["main"], "Screens must not import the composition root."),
  },
  {
    files: ["tests/**/*.ts"],
    rules: forbid(["ui", "main"], "Unit tests cover the domain; they run without a browser."),
  },
  prettier,
);
