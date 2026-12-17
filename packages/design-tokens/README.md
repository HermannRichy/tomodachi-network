# @tomodachi/design-tokens

Source de vérité du design system Tomodachi : `tokens.json` (copie du design system publié).

Après toute modification de `tokens.json`, régénérer les fichiers :

```bash
pnpm tokens
```

| Fichier généré | Utilisé par | Rôle |
| --- | --- | --- |
| `theme.css` | `apps/web` | Variables clair et sombre + thème Tailwind CSS 4 |
| `nativewind.css` | `apps/mobile` | Variables en canaux RVB pour NativeWind |
| `tailwind-preset.cjs` | `apps/mobile` | Preset Tailwind 3 (couleurs, rayons, reliefs, styles de texte) |
| `src/tokens.ts` | les deux | Valeurs brutes (couleurs d'icônes, StatusBar…) |

Les noms de classes sont les mêmes partout : `bg-background`, `bg-surface`, `text-ink`, `text-ink-muted`, `bg-primary`, `text-on-primary`, `border-border`, `border-b-primary-depth`, `rounded-lg`, `text-title-1`…

Seule différence : la graisse de Nunito. Sur le web, `font-black` suffit ; en React Native, chaque graisse est une famille : `font-nunito`, `font-nunito-bold`, `font-nunito-extrabold`, `font-nunito-black`.

## Grimoire

`tokens.json` → `grimoire` : dorures (`gold`) et les douze magies (nom, kanji, icône, couleurs claires et sombres). Le texte posé sur la couleur de base (`on`) est choisi au build pour un contraste de 4,5:1. Ces couleurs ne servent que dans le grimoire et sur la goutte du trèfle du menu.

Rendus 3D mats (couverture, trèfles à teinter, sceaux) : `python3 scripts/grimoire.py` (numpy, scipy, Pillow, cairosvg). Ils sont écrits dans `assets/grimoire/` puis recopiés dans les deux apps.

