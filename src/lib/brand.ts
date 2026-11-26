export const BRAND = "SolidariNet";

/** Metadatos de página para head() de cada ruta. */
export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} — ${BRAND}` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — ${BRAND}` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
