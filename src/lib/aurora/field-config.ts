/**
 * Sculpted Liquid Silk Aurora — Field Configuration and Palette Tokens.
 *
 * Matches the portfolio brand palette across both Dark Mode and Light Mode:
 *  - Deep Dark Teal / Obsidian Void (#001418 -> #003135)
 *  - Ocean Teal Volume (#024950)
 *  - Bright Cyan Rim (#0FA4AF)
 *  - Soft Light Cyan (#AFDDE5)
 *  - Ember Burnt-Orange / Crimson (#DB360C)
 */

export type LinearRGB = readonly [number, number, number];

/** sRGB hex to linear light conversion */
export function hexToLinear(hex: string): LinearRGB {
  const h = hex.replace("#", "");
  const to = (i: number) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return [to(0), to(2), to(4)] as const;
}

export const PALETTE = {
  /** Dark mode base background token (#003135) */
  baseDark: hexToLinear("#003135"),
  /** Dark mode deep central void (#001418) */
  voidDark: hexToLinear("#001418"),
  /** Light mode clean luminous base (#fafffe) */
  baseLightFallback: hexToLinear("#fafffe"),

  // Dark Mode Sculpted Silk Tokens
  cyanDarkCore: hexToLinear("#015660"),
  cyanDarkRim: hexToLinear("#0fa4af"),
  cyanDarkEdge: hexToLinear("#2cf0fa"),
  emberDarkCore: hexToLinear("#5a1204"),
  emberDarkRim: hexToLinear("#db360c"),
  emberDarkEdge: hexToLinear("#ff4e1a"),

  // Light Mode Sculpted Glass/Watercolor Tokens
  cyanLightWash: hexToLinear("#c2eff3"),
  cyanLightRim: hexToLinear("#0fa4af"),
  emberLightWash: hexToLinear("#fad5ca"),
  emberLightRim: hexToLinear("#db360c"),
} as const;
