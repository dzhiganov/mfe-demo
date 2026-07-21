import nx from '@nx/eslint-plugin';
import eslintConfigPrettier from 'eslint-config-prettier';

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  eslintConfigPrettier,
  {
    ignores: [
      '**/dist',
      '**/node_modules',
      '**/.nx',
      '**/@mf-types',
      '**/*.d.ts',
      '**/public/mockServiceWorker.js',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      // RFC §5: teams may only import from libs/*, never from each
      // other's or the shell's source. Machine-checked here instead of
      // just documented.
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: [],
          depConstraints: [
            { sourceTag: 'scope:shell', onlyDependOnLibsWithTags: ['scope:shared'] },
            { sourceTag: 'scope:users', onlyDependOnLibsWithTags: ['scope:shared'] },
            { sourceTag: 'scope:orders', onlyDependOnLibsWithTags: ['scope:shared'] },
            { sourceTag: 'scope:audit-log', onlyDependOnLibsWithTags: ['scope:shared'] },
            { sourceTag: 'scope:shared', onlyDependOnLibsWithTags: ['scope:shared'] },
          ],
        },
      ],
    },
  },
  {
    // RFC §8 rule 1: only the shell may write global CSS. Microfrontends
    // may only use CSS Modules — plus the one deliberate exception,
    // libs/ui's shared design tokens, which are meant to be loaded as
    // global custom properties.
    files: ['apps/users/**/*.{ts,tsx}', 'apps/orders/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/*.css', '!**/*.module.css', '!@advancedfrontend/ui/tokens.css'],
              message:
                'Microfrontends may only import CSS Modules (*.module.css). Only the shell may write global CSS (RFC §8).',
            },
          ],
        },
      ],
    },
  },
];
