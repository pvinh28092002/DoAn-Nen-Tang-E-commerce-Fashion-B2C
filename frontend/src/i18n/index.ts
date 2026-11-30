import { en } from "./en";
import { vi, type Translations } from "./vi";

export type Language = "vi" | "en";

export const translations: Record<Language, Translations> = {
  vi,
  en,
};

export const DATE_LOCALE: Record<Language, string> = {
  vi: "vi-VN",
  en: "en-US",
};

export type { Translations };
