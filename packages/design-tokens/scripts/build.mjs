// Génère les fichiers du design system V3 depuis tokens.json :
// theme.css (web, Tailwind CSS 4), nativewind.css + tailwind-preset.cjs (mobile), src/tokens.ts (valeurs brutes).
// Lancer : pnpm tokens
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const t = JSON.parse(readFileSync(join(root, 'tokens.json'), 'utf8'));
const out = (file, text) => {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
};
const HEADER = '/* Généré par scripts/build.mjs depuis tokens.json : ne pas modifier à la main. */\n';
const colors = Object.entries(t.color).map(([key, v]) => ({ key, light: v.light, dark: v.dark }));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
const camel = (s) => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

// Web : variables hex, clair par défaut, sombre avec la classe .dark (choisi dans les réglages).
const webVars = (mode) => colors.map((c) => `  --tomo-${c.key}: ${c[mode]};`).join('\n');
const glassVars = (mode) => `  --tomo-glass: ${t.glass[mode].fill};\n  --tomo-glass-border: ${t.glass[mode].border};\n  --tomo-glass-shadow: ${t.glass[mode].shadow};`;
out(
  'theme.css',
  `${HEADER}
:root {
${webVars('light')}
${glassVars('light')}
  color-scheme: light;
}

.dark {
${webVars('dark')}
${glassVars('dark')}
  color-scheme: dark;
}

@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
${colors.map((c) => `  --color-${c.key}: var(--tomo-${c.key});`).join('\n')}
  --font-sans: var(--font-text), system-ui, sans-serif;
  --font-display: var(--font-display-face), var(--font-text), sans-serif;
  --font-jp: var(--font-jp-face), sans-serif;
${Object.entries(t.radius).map(([k, v]) => `  --radius-${k}: ${v};`).join('\n')}
${t.text
  .map((s) => `  --text-${s.name}: ${s.size};\n  --text-${s.name}--line-height: ${s.line};\n  --text-${s.name}--font-weight: ${s.weight};`)
  .join('\n')}
}
`,
);

// Mobile : NativeWind 4, variables en canaux RVB (opacité possible), sombre forcé par Appearance.
const nwVars = (mode, indent) => colors.map((c) => `${indent}--tomo-${c.key}: ${rgb(c[mode])};`).join('\n');
const nativewind = `${HEADER}
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
${nwVars('light', '    ')}
  }
  @media (prefers-color-scheme: dark) {
    :root {
${nwVars('dark', '      ')}
    }
  }
}
`;
out('nativewind.css', nativewind);
writeFileSync(
  join(root, '../../apps/mobile/src/global.css'),
  nativewind.replace(HEADER, '/* Copie de packages/design-tokens/nativewind.css, recopiée par `pnpm tokens`. Ne pas modifier ici. */\n'),
);

// En React Native, chaque graisse est une famille distincte : la graisse passe par font-*.
const preset = {
  theme: {
    extend: {
      colors: Object.fromEntries(colors.map((c) => [c.key, `rgb(var(--tomo-${c.key}) / <alpha-value>)`])),
      borderRadius: t.radius,
      fontSize: Object.fromEntries(t.text.map((s) => [s.name, [s.size, { lineHeight: `${Math.round(parseFloat(s.size) * parseFloat(s.line))}px` }]])),
      fontFamily: {
        display: ['Unbounded_600SemiBold'],
        'display-medium': ['Unbounded_500Medium'],
        'display-bold': ['Unbounded_700Bold'],
        text: ['PlusJakartaSans_500Medium'],
        'text-regular': ['PlusJakartaSans_400Regular'],
        'text-semibold': ['PlusJakartaSans_600SemiBold'],
        'text-bold': ['PlusJakartaSans_700Bold'],
        jp: ['ZenKakuGothicNew_700Bold'],
      },
    },
  },
};
out('tailwind-preset.cjs', `${HEADER}module.exports = ${JSON.stringify(preset, null, 2)};\n`);

const obj = (mode) => Object.fromEntries(colors.map((c) => [camel(c.key), c[mode]]));
out(
  'src/tokens.ts',
  `// Généré par scripts/build.mjs depuis tokens.json : ne pas modifier à la main.

export const colors = ${JSON.stringify({ light: obj('light'), dark: obj('dark') }, null, 2)} as const;

export const glass = ${JSON.stringify(t.glass, null, 2)} as const;

export const radius = ${JSON.stringify(Object.fromEntries(Object.entries(t.radius).map(([k, v]) => [k, parseFloat(v)])), null, 2)} as const;

export const textStyles = ${JSON.stringify(Object.fromEntries(t.text.map((s) => [camel(s.name), { font: s.font, fontSize: parseFloat(s.size), lineHeight: Math.round(parseFloat(s.size) * parseFloat(s.line)), fontWeight: s.weight }])), null, 2)} as const;

export type ColorScheme = keyof typeof colors;
export type ColorToken = keyof (typeof colors)['light'];
`,
);
console.log(`design-tokens V3 : ${colors.length} couleurs, ${t.text.length} styles de texte.`);
