const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['node_modules/**', 'android/**', 'ios/**', 'dist/**'],
  },
  {
    // Reanimated shared values are mutable by design; the React Compiler
    // immutability rule cannot model them and flags every `.value =` write.
    files: ['src/components/**/*.tsx', 'src/screens/**/*.tsx', 'src/hooks/**/*.ts'],
    rules: {
      'react-hooks/immutability': 'off',
    },
  },
  {
    plugins: {
      '@typescript-eslint': require('@typescript-eslint/eslint-plugin'),
    },
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      '@typescript-eslint/no-explicit-any': 'error',
      'import/no-unresolved': 'off',
    },
  },
]);
