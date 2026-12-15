import tseslint from "typescript-eslint";
import obsidianmd from "eslint-plugin-obsidianmd";

export default tseslint.config(
  {
    ignores: ["main.js", "node_modules/", "esbuild.config.mjs", "eslint.config.mjs"],
  },
  ...tseslint.configs.recommendedTypeChecked,
  ...obsidianmd.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          EXPERIMENTAL_backend: "tsgo",
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "obsidianmd/ui/sentence-case": [
        "warn",
        {
          // Vestaboard is a trademark; Local/Cloud are the two named
          // transports (Vestaboard's "Local API" and cloud Read/Write API).
          brands: ["Vestaboard", "Local", "Cloud"],
          acronyms: ["LAN", "API"],
          ignoreRegex: ["Read/Write"],
        },
      ],
    },
  },
  {
    // Test scaffolding builds plain DOM nodes; the plugin's own DOM code uses
    // Obsidian's createEl helpers.
    files: ["tests/**/*.ts"],
    rules: {
      "obsidianmd/prefer-create-el": "off",
    },
  },
  {
    // Tests drive async internals directly with vitest fake timers.
    files: ["tests/**/*.ts"],
    rules: {
      "@typescript-eslint/no-floating-promises": "off",
    },
  },
);
