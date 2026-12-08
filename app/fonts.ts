import { Golos_Text, Inter, JetBrains_Mono, Manrope, Montserrat, Nunito, PT_Serif, Playfair_Display, Rubik, Unbounded } from "next/font/google";

// Все шрифты, доступные школам. Браузер скачивает только те, что реально используются на странице.

const manrope = Manrope({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-manrope", display: "swap" });
const inter = Inter({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-inter", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-montserrat", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-playfair", display: "swap" });
const ptserif = PT_Serif({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["400", "700"], variable: "--f-ptserif", display: "swap" });
const nunito = Nunito({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-nunito", display: "swap" });
const rubik = Rubik({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-rubik", display: "swap" });
const unbounded = Unbounded({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-unbounded", display: "swap" });
const golos = Golos_Text({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-golos", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-jetbrains", display: "swap" });

export const fontVariables = [manrope, inter, montserrat, playfair, ptserif, nunito, rubik, unbounded, golos, jetbrains]
  .map((f) => f.variable)
  .join(" ");
