import js from '@eslint/js'
import globals from 'globals'
import stylisticJs from '@stylistic/eslint-plugin-js'

export default [
  { ignores: [ 'dist/', 'coverage/' ] },
  {
    files: [ '**/*.js' ],
    languageOptions: {
      ecmaVersion: 2025,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { '@stylistic/js': stylisticJs },
    rules: {
      ...js.configs.recommended.rules,
      curly: [ 'warn', 'all' ],
      eqeqeq: 'warn',
      'no-var': 'error',
      'no-shadow': 'error',
      'no-unused-vars': [ 'warn', { argsIgnorePattern: '^_' } ],
      '@stylistic/js/semi': [ 'warn', 'never' ],
      '@stylistic/js/arrow-parens': [ 'warn', 'as-needed' ],
      '@stylistic/js/comma-dangle': [ 'warn', {
        arrays: 'always-multiline',
        objects: 'always-multiline',
        imports: 'never',
        exports: 'never',
        functions: 'never',
      } ],
    },
  },
]
