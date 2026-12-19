import { createTypeScriptConfig } from './eslint.base.mjs';
import globals from 'globals';

export default [
  ...createTypeScriptConfig(import.meta.dirname),
  {
    files: ['packages/sdk/test/**/*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: false,
        project: './packages/sdk/tsconfig.test.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['apps/dashboard/entrypoint.mjs'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['apps/dashboard/public/runtime-config.js'],
    languageOptions: {
      globals: globals.browser,
    },
  },
];
