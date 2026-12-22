/**
 * Bouquet Color Palettes & ASCII Glyph Presets
 * Tuned for luminous, high-contrast 3D ASCII shader rendering on deep obsidian black.
 */

export const THEMES = {
  crimson: {
    id: 'crimson',
    name: 'Royal Crimson',
    dot: '#ef4444',
    accent: '#ff4d6d',
    accentSoft: 'rgba(255, 77, 109, 0.20)',
    // Luxury dark velvet burgundy-obsidian paper with shimmering champagne-gold rim
    paperDark: [0.22, 0.08, 0.12],
    paperLight: [0.54, 0.20, 0.28],
    paperRim: [1.0, 0.86, 0.56],
    // Champagne gold satin ribbon bow
    ribbonDark: [0.70, 0.50, 0.20],
    ribbonLight: [1.0, 0.90, 0.58],
    // Deep ruby-scarlet Stargazer Lilies with luminous blush-gold edges & bright gold anthers
    lilyThroat: [0.96, 0.78, 0.28],
    lilyMidrib: [0.82, 0.03, 0.12],
    lilyBody: [1.0, 0.14, 0.26],
    lilyEdge: [1.0, 0.86, 0.84],
    lilySpot: [0.30, 0.01, 0.05],
    anther: [1.0, 0.84, 0.28],
    filament: [1.0, 0.90, 0.68],
    // Velvet red, scarlet, deep wine, and champagne-blush accent roses
    roses: [
      { dark: [0.44, 0.03, 0.08], light: [0.98, 0.14, 0.24] }, // Royal velvet red
      { dark: [0.58, 0.06, 0.14], light: [1.0, 0.30, 0.38] },  // Bright ruby scarlet
      { dark: [0.32, 0.02, 0.07], light: [0.82, 0.08, 0.18] }, // Deep wine rose
      { dark: [0.68, 0.36, 0.30], light: [1.0, 0.82, 0.74] },  // Warm champagne-blush contrast rose
    ],
    // Rich emerald-gold foliage
    leafDark: [0.06, 0.26, 0.13],
    leafLight: [0.24, 0.58, 0.30],
    breath: [1.0, 0.94, 0.80],
    // Radiant golden-champagne & luminous sapphire-gold Morpho butterflies!
    wingInner: [1.0, 0.88, 0.40],
    wingOuter: [0.98, 0.42, 0.14],
    wingBorder: [0.14, 0.06, 0.06],
    wingSpot: [1.0, 0.98, 0.88],
    sparkleA: [1.0, 0.82, 0.38],
    sparkleB: [1.0, 0.32, 0.46],
  },

  blush: {
    id: 'blush',
    name: 'Stargazer Blush',
    dot: '#f472b6',
    accent: '#ff7eb6',
    accentSoft: 'rgba(255, 126, 182, 0.18)',
    // Lush dusty blush pink paper wrapper (matches reference video)
    paperDark: [0.56, 0.30, 0.37],
    paperLight: [0.92, 0.64, 0.72],
    paperRim: [1.0, 0.91, 0.94],
    // Warm ivory/cream satin bow
    ribbonDark: [0.72, 0.62, 0.56],
    ribbonLight: [1.0, 0.94, 0.88],
    // Stargazer Lilies (vibrant magenta center, sakura pink body, crisp white rim, crimson freckles)
    lilyThroat: [0.68, 0.90, 0.40],
    lilyMidrib: [0.96, 0.16, 0.50],
    lilyBody: [1.0, 0.48, 0.70],
    lilyEdge: [1.0, 0.97, 0.99],
    lilySpot: [0.42, 0.03, 0.16],
    anther: [1.0, 0.60, 0.12],
    filament: [0.88, 0.95, 0.76],
    // Roses (warm champagne, blush peach, dusty rose, berry rose)
    roses: [
      { dark: [0.56, 0.20, 0.30], light: [0.98, 0.56, 0.68] }, // Dusty rose
      { dark: [0.66, 0.42, 0.38], light: [1.0, 0.82, 0.74] },  // Blush peach
      { dark: [0.64, 0.52, 0.44], light: [0.99, 0.90, 0.82] }, // Warm champagne cream
      { dark: [0.48, 0.14, 0.26], light: [0.92, 0.38, 0.56] }, // Deep rose
    ],
    // Lush emerald & olive foliage
    leafDark: [0.11, 0.34, 0.16],
    leafLight: [0.38, 0.74, 0.30],
    breath: [1.0, 0.97, 0.94],
    // Electric Blue Morpho Butterfly
    wingInner: [0.22, 0.92, 1.0],
    wingOuter: [0.10, 0.42, 1.0],
    wingBorder: [0.08, 0.10, 0.18],
    wingSpot: [0.96, 0.99, 1.0],
    sparkleA: [0.36, 0.88, 1.0],
    sparkleB: [1.0, 0.66, 0.84],
  },

  sapphire: {
    id: 'sapphire',
    name: 'Moonlight Sapphire',
    dot: '#38bdf8',
    accent: '#56ccf2',
    accentSoft: 'rgba(86, 204, 242, 0.18)',
    paperDark: [0.18, 0.28, 0.46],
    paperLight: [0.44, 0.60, 0.86],
    paperRim: [0.88, 0.96, 1.0],
    ribbonDark: [0.56, 0.64, 0.78],
    ribbonLight: [0.95, 0.98, 1.0],
    lilyThroat: [0.48, 0.96, 0.90],
    lilyMidrib: [0.20, 0.46, 1.0],
    lilyBody: [0.46, 0.78, 1.0],
    lilyEdge: [0.97, 0.99, 1.0],
    lilySpot: [0.10, 0.20, 0.62],
    anther: [1.0, 0.90, 0.48],
    filament: [0.80, 0.96, 1.0],
    roses: [
      { dark: [0.20, 0.38, 0.72], light: [0.60, 0.84, 1.0] },
      { dark: [0.46, 0.58, 0.76], light: [0.94, 0.97, 1.0] },
      { dark: [0.30, 0.28, 0.68], light: [0.74, 0.70, 1.0] },
      { dark: [0.16, 0.46, 0.64], light: [0.48, 0.92, 1.0] },
    ],
    leafDark: [0.08, 0.32, 0.34],
    leafLight: [0.26, 0.66, 0.66],
    breath: [0.94, 0.98, 1.0],
    wingInner: [0.64, 0.98, 1.0],
    wingOuter: [0.30, 0.56, 1.0],
    wingBorder: [0.08, 0.10, 0.22],
    wingSpot: [1.0, 1.0, 1.0],
    sparkleA: [0.46, 0.94, 1.0],
    sparkleB: [0.78, 0.76, 1.0],
  },

  sunset: {
    id: 'sunset',
    name: 'Golden Sunset',
    dot: '#fb923c',
    accent: '#ff9a52',
    accentSoft: 'rgba(255, 154, 82, 0.18)',
    paperDark: [0.56, 0.38, 0.28],
    paperLight: [0.94, 0.74, 0.58],
    paperRim: [1.0, 0.94, 0.84],
    ribbonDark: [0.72, 0.42, 0.24],
    ribbonLight: [1.0, 0.80, 0.58],
    lilyThroat: [0.96, 0.90, 0.30],
    lilyMidrib: [0.98, 0.30, 0.18],
    lilyBody: [1.0, 0.60, 0.36],
    lilyEdge: [1.0, 0.96, 0.84],
    lilySpot: [0.54, 0.10, 0.04],
    anther: [0.94, 0.34, 0.06],
    filament: [1.0, 0.88, 0.58],
    roses: [
      { dark: [0.66, 0.24, 0.16], light: [1.0, 0.60, 0.44] },
      { dark: [0.72, 0.44, 0.14], light: [1.0, 0.82, 0.42] },
      { dark: [0.64, 0.30, 0.32], light: [1.0, 0.72, 0.68] },
      { dark: [0.70, 0.56, 0.40], light: [1.0, 0.92, 0.80] },
    ],
    leafDark: [0.16, 0.36, 0.14],
    leafLight: [0.48, 0.72, 0.28],
    breath: [1.0, 0.97, 0.86],
    wingInner: [1.0, 0.76, 0.22],
    wingOuter: [0.98, 0.34, 0.08],
    wingBorder: [0.12, 0.07, 0.05],
    wingSpot: [1.0, 0.98, 0.88],
    sparkleA: [1.0, 0.84, 0.38],
    sparkleB: [1.0, 0.54, 0.40],
  },

  lavender: {
    id: 'lavender',
    name: 'Lavender Dream',
    dot: '#c084fc',
    accent: '#c88cff',
    accentSoft: 'rgba(200, 140, 255, 0.18)',
    paperDark: [0.38, 0.28, 0.48],
    paperLight: [0.76, 0.64, 0.88],
    paperRim: [0.96, 0.92, 1.0],
    ribbonDark: [0.62, 0.52, 0.72],
    ribbonLight: [0.97, 0.93, 1.0],
    lilyThroat: [0.74, 0.92, 0.56],
    lilyMidrib: [0.68, 0.22, 0.94],
    lilyBody: [0.84, 0.56, 1.0],
    lilyEdge: [0.99, 0.96, 1.0],
    lilySpot: [0.34, 0.06, 0.52],
    anther: [1.0, 0.76, 0.28],
    filament: [0.90, 0.95, 0.84],
    roses: [
      { dark: [0.46, 0.24, 0.64], light: [0.84, 0.62, 1.0] },
      { dark: [0.58, 0.38, 0.64], light: [0.96, 0.76, 0.98] },
      { dark: [0.60, 0.54, 0.66], light: [0.98, 0.93, 1.0] },
      { dark: [0.54, 0.22, 0.52], light: [0.94, 0.52, 0.88] },
    ],
    leafDark: [0.12, 0.34, 0.22],
    leafLight: [0.38, 0.70, 0.48],
    breath: [0.99, 0.96, 1.0],
    wingInner: [0.36, 0.94, 1.0],
    wingOuter: [0.48, 0.40, 1.0],
    wingBorder: [0.10, 0.08, 0.20],
    wingSpot: [0.98, 0.97, 1.0],
    sparkleA: [0.84, 0.66, 1.0],
    sparkleB: [0.44, 0.92, 1.0],
  },
};

export const CHARSETS = {
  classic: {
    id: 'classic',
    name: 'ASCII Classic',
    chars: ' .,:;+=*#%@',
  },
  dense: {
    id: 'dense',
    name: 'Dense Code',
    chars: ' .,:;+*?%S#@MW',
  },
  minimal: {
    id: 'minimal',
    name: 'Clean Pixel',
    chars: ' .:+*#%@',
  },
  floral: {
    id: 'floral',
    name: 'Starlight',
    chars: ' .·:+*✦#%&@',
  },
};

export const RESOLUTIONS = {
  fine: { id: 'fine', name: 'Ultra Fine', cellW: 4, cellH: 6, fontSize: 7 },
  medium: { id: 'medium', name: 'Balanced', cellW: 6, cellH: 9, fontSize: 10 },
  retro: { id: 'retro', name: 'Retro Chunky', cellW: 8, cellH: 12, fontSize: 13 },
};
