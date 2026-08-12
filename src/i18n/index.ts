import { ptBR } from "./pt-BR";
import { enUS } from "./en-US";

export type Locale = "pt-BR" | "en-US";

const dictionaries = { "pt-BR": ptBR, "en-US": enUS };

export function getDictionary(locale: Locale) {
  return dictionaries[locale] ?? ptBR;
}
