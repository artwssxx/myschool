import type { FontKey } from "@/lib/schools/types";

/** CSS-переменная каждого шрифта (их объявляет app/fonts.ts через next/font). */
export const FONT_VARS: Record<FontKey, string> = {
  manrope: "--f-manrope",
  inter: "--f-inter",
  montserrat: "--f-montserrat",
  playfair: "--f-playfair",
  ptserif: "--f-ptserif",
  nunito: "--f-nunito",
  rubik: "--f-rubik",
  unbounded: "--f-unbounded",
  golos: "--f-golos",
  jetbrains: "--f-jetbrains",
};

/** Названия для людей и для Google Fonts (их берёт uniHelper, чтобы подключить тот же шрифт). */
export const FONT_FAMILIES: Record<FontKey, string> = {
  manrope: "Manrope",
  inter: "Inter",
  montserrat: "Montserrat",
  playfair: "Playfair Display",
  ptserif: "PT Serif",
  nunito: "Nunito",
  rubik: "Rubik",
  unbounded: "Unbounded",
  golos: "Golos Text",
  jetbrains: "JetBrains Mono",
};
