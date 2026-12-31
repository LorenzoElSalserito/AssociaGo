import reactPlugin from 'eslint-plugin-react'
import reactHooksPlugin from 'eslint-plugin-react-hooks'
import reactRefreshPlugin from 'eslint-plugin-react-refresh'

// The globals each environment really provides. no-undef catches a helper used without its import or a
// misspelt name before it becomes a ReferenceError on one code path at run time.
const shared = Object.fromEntries([
  'console', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask', 'structuredClone',
  'URL', 'URLSearchParams', 'AbortController', 'AbortSignal', 'TextEncoder', 'TextDecoder', 'fetch', 'Response',
  'Request', 'Headers', 'FormData', 'Blob', 'Intl', 'performance', 'globalThis'
].map(name => [name, 'readonly']))
const browserGlobals = Object.fromEntries([
  'window', 'document', 'localStorage', 'sessionStorage', 'navigator', 'location', 'history', 'FileReader', 'File',
  'confirm', 'alert', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'matchMedia', 'CSS',
  'Event', 'CustomEvent', 'KeyboardEvent', 'ResizeObserver', 'MutationObserver', 'IntersectionObserver',
  'HTMLElement', 'Node', 'DOMParser', 'Image', 'innerWidth', 'innerHeight', 'process'
].map(name => [name, 'readonly']))
const nodeGlobals = Object.fromEntries([
  'require', 'module', 'exports', '__dirname', '__filename', 'Buffer', 'process', 'setImmediate', 'clearImmediate'
].map(name => [name, 'readonly']))

export default [
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/dist-electron/**', '**/out/**']
  },
  reactPlugin.configs.flat.recommended,
  reactPlugin.configs.flat['jsx-runtime'],
  {
    files: ['**/*.{js,jsx,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      },
      globals: { ...shared, ...browserGlobals }
    },
    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
      'react-refresh': reactRefreshPlugin
    },
    rules: {
      'no-unused-vars': 'off',
      'no-undef': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'off',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'react/prop-types': 'off'
    },
    settings: {
      react: {
        version: 'detect'
      }
    }
  },
  {
    // Electron main process, preload, build scripts, tests and tool configs run in Node.
    files: ['src/main/**', 'src/preload/**', 'assistant/**', 'scripts/**', 'test/**', 'e2e/**', '*.{js,cjs,mjs}'],
    languageOptions: { globals: { ...shared, ...nodeGlobals } }
  }
]
