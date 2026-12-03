import type { Lang } from "./schema.ts";

export interface SectionNames {
  criteria: string;
  questions: string;
  required: string[];
}

export const SECTIONS: Record<Lang, SectionNames> = {
  es: {
    criteria: "Criterios de aceptación",
    questions: "Preguntas abiertas",
    required: [
      "Problema",
      "Resultado esperado",
      "Criterios de aceptación",
      "Fuera de alcance",
      "Seguridad (OWASP)",
      "Impacto",
      "Preguntas abiertas",
    ],
  },
  en: {
    criteria: "Acceptance criteria",
    questions: "Open questions",
    required: [
      "Problem",
      "Expected outcome",
      "Acceptance criteria",
      "Out of scope",
      "Security (OWASP)",
      "Impact",
      "Open questions",
    ],
  },
};

/** Picks the language whose criteria heading appears in the spec, else the project default. */
export function detectLang(body: string, fallback: Lang): Lang {
  for (const lang of Object.keys(SECTIONS) as Lang[]) {
    if (body.toLowerCase().includes(`## ${SECTIONS[lang].criteria}`.toLowerCase())) return lang;
  }
  return fallback;
}
