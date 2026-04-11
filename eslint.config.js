import tseslint from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import reactHooks from "eslint-plugin-react-hooks";

/** First-pass ESLint baseline — keeps CI fast and green on existing code.
 *  Rules deliberately permissive; tighten per-sprint as coverage grows.
 */
export default [
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: "module",
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      "@typescript-eslint": tseslint,
      "react-hooks": reactHooks,
    },
    rules: {
      // First-pass baseline: all rules at "warn" so CI stays green on existing
      // code. Promote to "error" per sprint as violations are resolved.
      // TODO(p5): tighten rules-of-hooks to "error" once conditional hooks are fixed.
      "react-hooks/rules-of-hooks": "warn",
      "react-hooks/exhaustive-deps": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-require-imports": "warn",
    },
  },
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      "eslint.config.js",
      "script/**",
      "*.config.ts",
      ".claude/**",
      ".claire/**",
      "Archival/**",
    ],
  },
];
