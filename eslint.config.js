// Minimal ESLint (CLEAN-40 / W4): only clear error classes, no mass style rules.
// Baseline: `pnpm lint` allows at most --max-warnings N (see package.json).
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

// Existing code has `eslint-disable react-refresh/...` comments; the plugin is not installed,
// so register a no-op rule to keep those directives from erroring.
const reactRefreshStub = {
    rules: { 'only-export-components': { meta: { schema: [] }, create: () => ({}) } },
}

export default tseslint.config(
    { ignores: ['dist', 'node_modules', 'src/routeTree.gen.ts', 'scripts'] },
    {
        files: ['src/**/*.{ts,tsx}'],
        extends: [js.configs.recommended, ...tseslint.configs.recommended],
        languageOptions: { globals: { ...globals.browser } },
        plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefreshStub },
        linterOptions: { reportUnusedDisableDirectives: 'off' },
        rules: {
            'react-hooks/rules-of-hooks': 'error',
            'no-restricted-syntax': ['error', {
                selector: 'TemplateLiteral > CallExpression[callee.name=/^formatMoney$/]',
                message: 'formatMoney JSX qaytaradi, matn ichida "[object Object]" chiqadi. formatMoneyText ishlating.',
            }],
            'react-hooks/exhaustive-deps': 'warn',
            '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
            // Existing-code noise: kept off to avoid mass changes (any: 0 (CLEAN-40 yopildi), qoida error).
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/ban-ts-comment': 'off',
            '@typescript-eslint/no-empty-object-type': 'off',
            '@typescript-eslint/no-unused-expressions': 'off',
            // Real but harmless existing findings: warn (baseline), not error, to avoid mass edits.
            'no-extra-boolean-cast': 'warn',
            'no-irregular-whitespace': 'warn',
            'prefer-const': 'warn',
            'no-empty': 'off',
            'no-case-declarations': 'off',
            'no-useless-escape': 'off',
            'no-prototype-builtins': 'off',
        },
    }
)
