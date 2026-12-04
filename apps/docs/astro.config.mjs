import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://angelsxrod.github.io",
  base: "/specflow",
  integrations: [
    starlight({
      title: "specflow",
      description: "Spec-Driven Development para agentes de IA.",
      defaultLocale: "root",
      locales: { root: { label: "Español", lang: "es" } },
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/AngelsxRod/specflow" }],
      sidebar: [
        { label: "Empezar", items: ["index", "guias/instalacion", "guias/flujo"] },
        {
          label: "Agentes",
          items: [
            "agentes/claude-code",
            "agentes/codex",
            "agentes/gemini",
            "agentes/opencode",
            "agentes/cursor",
            "agentes/otros",
          ],
        },
        {
          label: "Referencia",
          items: ["referencia/cli", "referencia/mcp", "referencia/formato"],
        },
        { label: "Proyecto", items: ["guias/arquitectura", "guias/faq"] },
      ],
    }),
  ],
});
