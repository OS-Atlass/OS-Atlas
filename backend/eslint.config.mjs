import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import pluginPrettier from "eslint-plugin-prettier";

export default [
  js.configs.recommended,
  prettier, // disables ESLint rules that conflict with Prettier
  {
    plugins: {
      prettier: pluginPrettier,
    },
    rules: {
      "prettier/prettier": "error", // show prettier issues as ESLint errors
      "no-unused-vars": "warn",
      "no-console": "off",
    },
  },
];
