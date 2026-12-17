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

// Grimoire : une magie par membre. Ses couleurs ne servent que dans le grimoire (et le trèfle du menu).
// Le texte posé sur la couleur de base (« on ») est choisi pour un contraste d'au moins 4,5:1.
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const NIGHT = t.color.night.light;
const onColor = (base) => (contrast('#FFFFFF', base) >= 4.5 ? '#FFFFFF' : NIGHT);
const magics = Object.entries(t.grimoire.magic).map(([id, m]) => ({
  id, name: m.name, kanji: m.kanji, icon: m.icon, tier: m.tier,
  light: { ...m.light, on: onColor(m.light.base) },
  dark: { ...m.dark, on: onColor(m.dark.base) },
}));
const MAGIC_KEYS = [['magic', 'base'], ['magic-strong', 'strong'], ['magic-soft', 'soft'], ['on-magic', 'on']];
const gold = t.grimoire.gold;

// Web : variables hex, clair par défaut, sombre avec la classe .dark (choisi dans les réglages).
const webVars = (mode) => colors.map((c) => `  --tomo-${c.key}: ${c[mode]};`).join('\n');
const glassVars = (mode) => `  --tomo-glass: ${t.glass[mode].fill};\n  --tomo-glass-border: ${t.glass[mode].border};\n  --tomo-glass-shadow: ${t.glass[mode].shadow};`;
out(
  'theme.css',
  `${HEADER}
:root {
${webVars('light')}
${glassVars('light')}
  --tomo-gold: ${gold.light};
  /* Hors d'un écran du grimoire, la couleur de magie retombe sur le violet. */
  --tomo-magic: var(--tomo-primary);
  --tomo-magic-strong: var(--tomo-primary-strong);
  --tomo-magic-soft: var(--tomo-primary-soft);
  --tomo-on-magic: var(--tomo-on-primary);
  color-scheme: light;
}

.dark {
${webVars('dark')}
${glassVars('dark')}
  --tomo-gold: ${gold.dark};
  color-scheme: dark;
}

/* Grimoire : classe .magic-<id> sur un conteneur. */
${magics.map((m) => `.magic-${m.id} {\n${MAGIC_KEYS.map(([k, f]) => `  --tomo-${k}: ${m.light[f]};`).join('\n')}\n}\n.dark .magic-${m.id} {\n${MAGIC_KEYS.map(([k, f]) => `  --tomo-${k}: ${m.dark[f]};`).join('\n')}\n}`).join('\n')}

@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
${colors.map((c) => `  --color-${c.key}: var(--tomo-${c.key});`).join('\n')}
${[...MAGIC_KEYS.map(([k]) => k), 'gold'].map((k) => `  --color-${k}: var(--tomo-${k});`).join('\n')}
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
const nwVars = (mode, indent) =>
  [
    ...colors.map((c) => `${indent}--tomo-${c.key}: ${rgb(c[mode])};`),
    `${indent}--tomo-gold: ${rgb(gold[mode])};`,
    // Valeurs par défaut de la magie (violet) ; l'écran du grimoire les remplace avec vars().
    ...MAGIC_KEYS.map(([k], i) => `${indent}--tomo-${k}: ${rgb(t.color[['primary', 'primary-strong', 'primary-soft', 'on-primary'][i]][mode])};`),
  ].join('\n');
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
      colors: Object.fromEntries([...colors.map((c) => c.key), ...MAGIC_KEYS.map(([k]) => k), 'gold'].map((k) => [k, `rgb(var(--tomo-${k}) / <alpha-value>)`])),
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

/** Grimoire : dorures et magies (couleurs clair et sombre, texte lisible sur la couleur de base). */
export const grimoireTokens = ${JSON.stringify({ gold, magics }, null, 2)} as const;

export type ColorScheme = keyof typeof colors;
export type ColorToken = keyof (typeof colors)['light'];
`,
);
console.log(`design-tokens V3 : ${colors.length} couleurs, ${magics.length} magies, ${t.text.length} styles de texte.`);
