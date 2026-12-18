import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

// Browser dialogs freeze the page mid-flash and were removed in 0ccaf6c; the
// flash flow asks through FlashConfirmationDialog in src/main.tsx instead.
const dialogMessage = "Use FlashConfirmationDialog (src/main.tsx) or an in-page message instead of a blocking browser dialog.";
const blockingDialogRestrictions = {
  "no-restricted-globals": ["error", ...["alert", "confirm", "prompt"].map((name) => ({ name, message: dialogMessage }))],
  "no-restricted-properties": [
    "error",
    ...["window", "globalThis", "self"].flatMap((object) =>
      ["alert", "confirm", "prompt"].map((property) => ({ object, property, message: dialogMessage })),
    ),
  ],
};

// `a.binding === b.binding` reports untouched keys as changed: the device sends
// `&kp 0x0207001e` / `&bt 3 0` where the keymap says `&kp LS(N1)` / `&bt BT_SEL 0`
// (1ca4135, da27a58, PR #11, PR #19). Comparisons go through sameBinding().
const BINDING_NAME = "/(b|B)inding$/";
const bindingOperand = (side) => [
  `[${side}.name=${BINDING_NAME}]`,
  `[${side}.property.name=${BINDING_NAME}]`,
  `[${side}.callee.object.name=${BINDING_NAME}]`,
  `[${side}.callee.object.property.name=${BINDING_NAME}]`,
];
const bindingEqualityRestrictions = [
  {
    selector: `BinaryExpression[operator=/^[!=]==?$/]:matches(${[...bindingOperand("left"), ...bindingOperand("right")].join(", ")}):not([left.type="Literal"]):not([right.type="Literal"]):not([left.type="UnaryExpression"]):not([right.type="Identifier"][right.name="undefined"]):not([left.type="Identifier"][left.name="undefined"])`,
    message:
      "Compare key bindings with sameBinding() from src/lib/directKeymap.ts. String equality treats device readback (&kp 0x0207001e, &bt 3 0) and keymap aliases (LSHFT/LSFT) as different keys.",
  },
];

export default tseslint.config(
  {
    ignores: [
      ".claude/**",
      ".playwright-mcp/**",
      ".wrangler/**",
      "dist/**",
      "node_modules/**",
      "src-tauri/target/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx}", "vite.config.ts", "vitest.config.ts"],
    languageOptions: {
      ecmaVersion: "latest",
      globals: {
        ...globals.browser,
        ...globals.es2024,
        ...globals.node,
      },
      sourceType: "module",
    },
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
      "no-control-regex": "off",
      "no-regex-spaces": "off",
      "no-unused-vars": "off",
      "preserve-caught-error": "off",
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/rules-of-hooks": "error",
      ...blockingDialogRestrictions,
      "no-restricted-syntax": ["error", ...bindingEqualityRestrictions],
    },
  },
  {
    // sameBinding() itself is built on normalized string equality.
    files: ["src/lib/directKeymap.ts", "src/**/*.test.ts", "src/**/*.test.tsx"],
    rules: { "no-restricted-syntax": "off" },
  },
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      globals: {
        ...globals.es2024,
        ...globals.node,
      },
      sourceType: "module",
    },
  },
);
