// Généré par scripts/build.mjs depuis tokens.json : ne pas modifier à la main.

export const colors = {
  "light": {
    "background": "#F4F2FD",
    "surface": "#FFFFFF",
    "lilac": "#D6D0F9",
    "primary": "#8443FF",
    "primaryStrong": "#6A2EE6",
    "primarySoft": "#EFEAFF",
    "onPrimary": "#FFFFFF",
    "ink": "#11133C",
    "inkMuted": "#5E6082",
    "line": "#E7E5F3",
    "night": "#11133C",
    "onNight": "#FFFFFF",
    "danger": "#D93D5C"
  },
  "dark": {
    "background": "#0B0D29",
    "surface": "#161946",
    "lilac": "#2C2F66",
    "primary": "#9A66FF",
    "primaryStrong": "#B79CFF",
    "primarySoft": "#231F5C",
    "onPrimary": "#FFFFFF",
    "ink": "#F4F2FD",
    "inkMuted": "#A9A6D6",
    "line": "#262A5A",
    "night": "#1C1F52",
    "onNight": "#FFFFFF",
    "danger": "#FF7A93"
  }
} as const;

export const glass = {
  "light": {
    "fill": "rgba(255,255,255,0.74)",
    "border": "rgba(255,255,255,0.92)",
    "shadow": "0 12px 32px rgba(17,19,60,0.06)"
  },
  "dark": {
    "fill": "rgba(22,25,70,0.72)",
    "border": "rgba(255,255,255,0.08)",
    "shadow": "0 12px 32px rgba(0,0,0,0.3)"
  },
  "blur": 24
} as const;

export const radius = {
  "sm": 12,
  "md": 16,
  "lg": 22,
  "xl": 28,
  "2xl": 32,
  "pill": 999
} as const;

export const textStyles = {
  "display": {
    "font": "display",
    "fontSize": 32,
    "lineHeight": 36,
    "fontWeight": 600
  },
  "title": {
    "font": "display",
    "fontSize": 24,
    "lineHeight": 29,
    "fontWeight": 600
  },
  "heading": {
    "font": "display",
    "fontSize": 17,
    "lineHeight": 22,
    "fontWeight": 600
  },
  "body": {
    "font": "text",
    "fontSize": 15,
    "lineHeight": 23,
    "fontWeight": 500
  },
  "bodySm": {
    "font": "text",
    "fontSize": 13.5,
    "lineHeight": 20,
    "fontWeight": 500
  },
  "label": {
    "font": "text",
    "fontSize": 14,
    "lineHeight": 18,
    "fontWeight": 700
  },
  "caption": {
    "font": "text",
    "fontSize": 12.5,
    "lineHeight": 18,
    "fontWeight": 500
  },
  "overline": {
    "font": "text",
    "fontSize": 12,
    "lineHeight": 14,
    "fontWeight": 700
  }
} as const;

/** Grimoire : dorures et magies (couleurs clair et sombre, texte lisible sur la couleur de base). */
export const grimoireTokens = {
  "gold": {
    "light": "#C9A24B",
    "dark": "#E2C27A",
    "role": "Dorures de la couverture"
  },
  "magics": [
    {
      "id": "feu",
      "name": "Feu",
      "kanji": "火",
      "icon": "fire",
      "tier": "element",
      "light": {
        "base": "#E8452C",
        "strong": "#B8321C",
        "soft": "#FDE9E5",
        "on": "#11133C"
      },
      "dark": {
        "base": "#FF6B52",
        "strong": "#FF9B88",
        "soft": "#3A1A2E",
        "on": "#11133C"
      }
    },
    {
      "id": "eau",
      "name": "Eau",
      "kanji": "水",
      "icon": "drop",
      "tier": "element",
      "light": {
        "base": "#1E9BD7",
        "strong": "#0E6F9E",
        "soft": "#E3F4FC",
        "on": "#11133C"
      },
      "dark": {
        "base": "#4DBDF0",
        "strong": "#8DD6F7",
        "soft": "#12294A",
        "on": "#11133C"
      }
    },
    {
      "id": "vent",
      "name": "Vent",
      "kanji": "風",
      "icon": "wind",
      "tier": "element",
      "light": {
        "base": "#2FB67C",
        "strong": "#1B7F55",
        "soft": "#E2F6EC",
        "on": "#11133C"
      },
      "dark": {
        "base": "#4FD49A",
        "strong": "#8DE5BE",
        "soft": "#103236",
        "on": "#11133C"
      }
    },
    {
      "id": "terre",
      "name": "Terre",
      "kanji": "土",
      "icon": "mountains",
      "tier": "element",
      "light": {
        "base": "#A06B3B",
        "strong": "#7A522D",
        "soft": "#F3EADF",
        "on": "#FFFFFF"
      },
      "dark": {
        "base": "#C99A6B",
        "strong": "#DDBB96",
        "soft": "#2D2433",
        "on": "#11133C"
      }
    },
    {
      "id": "foudre",
      "name": "Foudre",
      "kanji": "雷",
      "icon": "lightning",
      "tier": "element",
      "light": {
        "base": "#F2B705",
        "strong": "#8A6500",
        "soft": "#FDF4D6",
        "on": "#11133C"
      },
      "dark": {
        "base": "#FFCF3A",
        "strong": "#FFE08A",
        "soft": "#2F2A2A",
        "on": "#11133C"
      }
    },
    {
      "id": "glace",
      "name": "Glace",
      "kanji": "氷",
      "icon": "snowflake",
      "tier": "element",
      "light": {
        "base": "#5CB8E0",
        "strong": "#2A7396",
        "soft": "#E9F6FC",
        "on": "#11133C"
      },
      "dark": {
        "base": "#9ADCF5",
        "strong": "#C2EBFA",
        "soft": "#172C4D",
        "on": "#11133C"
      }
    },
    {
      "id": "lumiere",
      "name": "Lumière",
      "kanji": "光",
      "icon": "sun",
      "tier": "concept",
      "light": {
        "base": "#E3AE2E",
        "strong": "#8C6A12",
        "soft": "#FBF3DC",
        "on": "#11133C"
      },
      "dark": {
        "base": "#F7D37A",
        "strong": "#FBE4AA",
        "soft": "#302A30",
        "on": "#11133C"
      }
    },
    {
      "id": "ombre",
      "name": "Ombre",
      "kanji": "影",
      "icon": "moon-stars",
      "tier": "concept",
      "light": {
        "base": "#4B3F8F",
        "strong": "#3A2F78",
        "soft": "#E9E6F5",
        "on": "#FFFFFF"
      },
      "dark": {
        "base": "#8F82E0",
        "strong": "#B8AEF0",
        "soft": "#201C4A",
        "on": "#11133C"
      }
    },
    {
      "id": "temps",
      "name": "Temps",
      "kanji": "時",
      "icon": "hourglass",
      "tier": "concept",
      "light": {
        "base": "#1AA6A0",
        "strong": "#0F7470",
        "soft": "#E0F5F4",
        "on": "#11133C"
      },
      "dark": {
        "base": "#47CEC7",
        "strong": "#8FE3DE",
        "soft": "#0F3040",
        "on": "#11133C"
      }
    },
    {
      "id": "reve",
      "name": "Rêve",
      "kanji": "夢",
      "icon": "cloud-moon",
      "tier": "concept",
      "light": {
        "base": "#E46FB4",
        "strong": "#B03E82",
        "soft": "#FCE8F3",
        "on": "#11133C"
      },
      "dark": {
        "base": "#F59ACD",
        "strong": "#F8C0DF",
        "soft": "#3A1C40",
        "on": "#11133C"
      }
    },
    {
      "id": "cosmos",
      "name": "Cosmos",
      "kanji": "星",
      "icon": "planet",
      "tier": "concept",
      "light": {
        "base": "#2B4BCF",
        "strong": "#2539A8",
        "soft": "#E5EAFB",
        "on": "#FFFFFF"
      },
      "dark": {
        "base": "#6F8BFF",
        "strong": "#A8B8FF",
        "soft": "#18205A",
        "on": "#11133C"
      }
    },
    {
      "id": "cristal",
      "name": "Cristal",
      "kanji": "晶",
      "icon": "diamond",
      "tier": "concept",
      "light": {
        "base": "#7E95AD",
        "strong": "#4F6276",
        "soft": "#EEF2F6",
        "on": "#11133C"
      },
      "dark": {
        "base": "#B9C7D6",
        "strong": "#D5DEE8",
        "soft": "#22284A",
        "on": "#11133C"
      }
    }
  ]
} as const;

export type ColorScheme = keyof typeof colors;
export type ColorToken = keyof (typeof colors)['light'];
