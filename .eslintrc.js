module.exports = {
  root: true,
  env: {
    browser: true,
    es2021: true,
    node: true,
  },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
  ],
  parserOptions: {
    ecmaFeatures: {
      jsx: true,
    },
    ecmaVersion: 12,
    sourceType: 'module',
  },
  plugins: [
    'react',
  ],
  rules: {
    'no-unused-vars': 'warn',
    'react/prop-types': 'off',
    'react/react-in-jsx-scope': 'off',
    'no-console': 'off',
    'no-debugger': 'warn',
    'no-undef': 'error',
    'no-empty': 'warn',
    'no-mixed-spaces-and-tabs': 'warn',
    'semi': ['warn', 'always'],
    'indent': ['warn', 2],
  },
  settings: {
    react: {
      version: 'detect',
    },
  },
};
