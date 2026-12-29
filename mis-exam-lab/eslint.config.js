import js from '@eslint/js'
import ts from 'typescript-eslint'
import hooks from 'eslint-plugin-react-hooks'

export default ts.config(
  { ignores: ['dist', 'src/data', 'test-results', 'playwright-report'] },
  js.configs.recommended, ...ts.configs.recommended,
  // 介面文案刻意使用全形空白
  { rules: { 'no-irregular-whitespace': ['error', { skipJSXText: true, skipStrings: true, skipTemplates: true }] } },
  { files: ['src/**/*.{ts,tsx}'], plugins: { 'react-hooks': hooks }, rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'warn' } },
  { files: ['scripts/**/*.mjs'], languageOptions: { globals: { process: 'readonly', console: 'readonly' } } },
)
