import js from '@eslint/js'
import boundaries from 'eslint-plugin-boundaries'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'dist-extension'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  {
    // 组件定义文件同时导出元数据、hook 与正文组件，不属于纯组件模块。
    files: ['src/widgets/components/**/*.tsx', 'src/widgets/kit/**/*.tsx'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: {
      boundaries,
    },
    settings: {
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app/**' },
        { type: 'features', pattern: 'src/features/*/**', capture: ['feature'] },
        { type: 'widgets', pattern: 'src/widgets/**' },
        { type: 'components', pattern: 'src/components/**' },
        { type: 'store', pattern: 'src/store/**' },
        { type: 'lib', pattern: 'src/lib/**' },
        { type: 'config', pattern: 'src/config/**' },
        { type: 'types', pattern: 'src/types/**' },
        { type: 'test', pattern: 'src/test/**' },
        { type: 'styles', pattern: 'src/styles/**' },
        { type: 'assets', pattern: 'src/assets/**' },
      ],
    },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*/*'],
              message: '跨 feature 引用请通过 @/features/<name> 的 index.ts 统一出口。',
            },
          ],
        },
      ],
      'boundaries/dependencies': [
        'error',
        {
          default: 'allow',
          policies: [
            {
              from: { element: { type: 'lib' } },
              disallow: {
                to: { element: { types: ['app', 'features', 'widgets', 'components', 'store'] } },
              },
            },
            {
              from: { element: { type: 'config' } },
              disallow: {
                to: { element: { types: ['app', 'features', 'widgets', 'components', 'store'] } },
              },
            },
            {
              from: { element: { type: 'types' } },
              disallow: {
                to: {
                  element: {
                    types: ['app', 'features', 'widgets', 'components', 'store', 'lib', 'config'],
                  },
                },
              },
            },
            {
              from: { element: { type: 'store' } },
              disallow: {
                to: { element: { types: ['app', 'features', 'widgets', 'components'] } },
              },
            },
            {
              from: { element: { type: 'components' } },
              disallow: {
                to: { element: { types: ['app', 'features', 'widgets', 'store'] } },
              },
            },
            {
              from: { element: { type: 'widgets' } },
              disallow: {
                to: { element: { types: ['app', 'features'] } },
              },
            },
            {
              from: { element: { type: 'features' } },
              disallow: {
                to: { element: { type: 'app' } },
              },
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      'src/features/**/*.{ts,tsx}',
      'src/widgets/**/*.{ts,tsx}',
      'src/components/**/*.{ts,tsx}',
      'src/store/**/*.{ts,tsx}',
      'src/lib/**/*.{ts,tsx}',
      'src/config/**/*.{ts,tsx}',
      'src/types/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*/*'],
              message: '跨 feature 引用请通过 @/features/<name> 的 index.ts 统一出口。',
            },
            {
              group: ['@/app', '@/app/*'],
              message: '下层模块不得反向引用 @/app。',
            },
          ],
        },
      ],
    },
  },
)
