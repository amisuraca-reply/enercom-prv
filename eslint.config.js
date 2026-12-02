const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'api/*', '.expo/*'],
  },
  {
    // Project naming rules: camelCase variables, UPPER_CASE constants, PascalCase components/types
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // Flags the idiomatic axios.create()
      'import/no-named-as-default-member': 'off',
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'default', format: ['camelCase'], leadingUnderscore: 'allow' },
        {
          selector: 'variable',
          modifiers: ['const'],
          format: ['camelCase', 'UPPER_CASE', 'PascalCase'],
          leadingUnderscore: 'allow',
        },
        { selector: 'variable', format: ['camelCase'], leadingUnderscore: 'allow' },
        { selector: 'function', format: ['camelCase', 'PascalCase'] },
        { selector: 'parameter', format: ['camelCase', 'PascalCase'], leadingUnderscore: 'allow' },
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'enumMember', format: ['UPPER_CASE', 'PascalCase'] },
        { selector: 'import', format: null },
        // Object keys mirror external contracts and headers (e.g. RefreshToken, Cache-Control)
        { selector: ['objectLiteralProperty', 'typeProperty', 'objectLiteralMethod'], format: null },
      ],
    },
  },
]);
