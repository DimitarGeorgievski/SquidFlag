import { createTypeScriptConfig } from './eslint.base.mjs';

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
];
