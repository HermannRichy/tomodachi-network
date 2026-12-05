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

export type ColorScheme = keyof typeof colors;
export type ColorToken = keyof (typeof colors)['light'];
