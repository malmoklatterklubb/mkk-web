export const colorKeys = ["red", "orange", "yellow", "green", "blue", "indigo", "violet"] as const;

export type ColorKey = (typeof colorKeys)[number];
export type ColorShadeKey<Shade extends number> = `${ColorKey}-${Shade}`;

export function colorShadeKeys<Shade extends number>(shade: Shade): ColorShadeKey<Shade>[] {
  return colorKeys.map((color) => `${color}-${shade}` as ColorShadeKey<Shade>);
}

export function isColorKey(value: unknown): value is ColorKey {
  return typeof value === "string" && colorKeys.some((key) => key === value);
}

export function isColorShadeKey<Shade extends number>(
  value: unknown,
  shade: Shade,
): value is ColorShadeKey<Shade> {
  return typeof value === "string" && colorShadeKeys(shade).some((key) => key === value);
}

export function colorTitle(value: ColorKey | ColorShadeKey<number>) {
  const color = value.split("-")[0];
  return color.charAt(0).toUpperCase() + color.slice(1);
}
