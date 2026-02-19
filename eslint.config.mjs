import eslint from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';

export default [
  eslint.configs.recommended,
  
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
        globals: {
            window: 'readonly',
            document: 'readonly',
            navigator: 'readonly',
            console: 'readonly',
            Image: 'readonly',
        },
        parser: tsparser,
        parserOptions: {
            project: './tsconfig.json',
            tsconfigRootDir: import.meta.dirname,
        }
    },
    plugins: {
      '@typescript-eslint': tseslint
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      '@typescript-eslint/no-unused-vars': 'error',
      '@typescript-eslint/no-explicit-any': 'warn'
    }
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    rules: {
      'no-unused-vars': 'error',
      'no-console': 'warn'
    }
  },
  {
    ignores: ['dist/**', 'node_modules/**', '*.config.js']
  }
];
