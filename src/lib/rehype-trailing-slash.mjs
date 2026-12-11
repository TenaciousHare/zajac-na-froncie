/**
 * Dopisuje ukośnik na końcu wewnętrznych linków we wpisach,
 * np. /blog/js-od-podstaw-4-funkcje → /blog/js-od-podstaw-4-funkcje/.
 * Netlify przekierowuje adresy bez ukośnika (301), a Google
 * zgłasza je wtedy w Search Console jako „Strona zawiera przekierowanie”.
 * Pomija linki zewnętrzne, same kotwice (#...) i pliki (np. /rss.xml).
 */
export function rehypeTrailingSlash() {
  /** @param {any} node */
  const walk = (node) => {
    if (node.type === "element" && node.tagName === "a") {
      const href = node.properties?.href;
      if (typeof href === "string" && href.startsWith("/")) {
        const [, path, rest] = href.match(/^([^?#]*)(.*)$/) ?? [];
        const lastSegment = path.split("/").at(-1) ?? "";
        if (!path.endsWith("/") && !lastSegment.includes(".")) {
          node.properties.href = `${path}/${rest}`;
        }
      }
    }
    node.children?.forEach(walk);
  };
  return walk;
}
