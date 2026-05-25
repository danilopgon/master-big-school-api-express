import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import pluginN from 'eslint-plugin-n';
import sonarjs from 'eslint-plugin-sonarjs';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**'] },

  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  pluginN.configs['flat/recommended'],
  sonarjs.configs.recommended,

  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // TypeScript handles module resolution; these checks are redundant and noisy
      'n/no-missing-import': 'off',
      'n/no-unpublished-import': 'off',
      'n/no-missing-require': 'off',
      'n/no-unpublished-require': 'off',
      // Allow _-prefixed vars to be intentionally unused (e.g. destructuring to omit a key)
      '@typescript-eslint/no-unused-vars': [
        'error',
        { varsIgnorePattern: '^_', argsIgnorePattern: '^_' },
      ],
      // sonarjs/no-unused-vars duplicates the TS rule without the _ exception
      'sonarjs/no-unused-vars': 'off',
    },
  },

  // Relax unsafe-any rules in tests: supertest response body is typed as `any`
  {
    files: ['**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
    },
  },

  prettier,
);
