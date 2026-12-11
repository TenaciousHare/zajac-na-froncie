// @ts-check
import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import tailwindcss from "@tailwindcss/vite";

import { remarkReadingTime } from "./src/lib/remark-reading-time.mjs";
import { rehypeTrailingSlash } from "./src/lib/rehype-trailing-slash.mjs";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";

import { readdirSync, readFileSync } from "node:fs";

const blogDir = new URL("./src/content/blog/", import.meta.url);
const lastmodBySlug = new Map();

// recursive: wpisy serii leżą w podfolderach (np. css-od-podstaw/), a slug to sama nazwa pliku
for (const file of readdirSync(blogDir, {
  recursive: true,
  encoding: "utf8",
})) {
  const slug = file.match(/(?:^|\/)([^/]+)\.mdx?$/)?.[1];
  if (!slug) continue;

  const text = readFileSync(new URL(file, blogDir), "utf8");
  const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  /** @param {string} key */
  const field = (key) =>
    frontmatter.match(new RegExp(`^${key}:\\s*["']?([^"'\\s#]+)`, "m"))?.[1];

  const pubDate = new Date(field("pubDate") ?? NaN);
  const updatedDate = new Date(field("updatedDate") ?? NaN);
  const isDraft = /^draft:\s*true\b/m.test(frontmatter);

  if (isDraft || Number.isNaN(pubDate.getTime()) || pubDate > new Date()) {
    continue;
  }
  const lastmod = Number.isNaN(updatedDate.getTime()) ? pubDate : updatedDate;
  lastmodBySlug.set(slug, lastmod.toISOString());
}

const newestLastmod = [...lastmodBySlug.values()].sort().at(-1);

// https://astro.build/config
export default defineConfig({
  site: "https://zajac-na-froncie.netlify.app",
  // Netlify serwuje strony pod adresem z ukośnikiem na końcu, a wersję bez niego
  // przekierowuje (301). "always" sprawia, że dev też wymaga ukośnika,
  // więc link bez niego od razu daje 404 i łatwo go wyłapać.
  trailingSlash: "always",
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkReadingTime],
      rehypePlugins: [
        rehypeSlug,
        rehypeTrailingSlash,
        [
          rehypeAutolinkHeadings,
          {
            behavior: "append",
            properties: {
              class: "heading-anchor",
              ariaLabel: "Link do tej sekcji",
            },
            content: { type: "text", value: "#" },
          },
        ],
      ],
    }),
  },
  integrations: [
    mdx(),
    sitemap({
      serialize(item) {
        const { pathname } = new URL(item.url);
        const postSlug = pathname.match(/^\/blog\/([^/]+)\/?$/)?.[1];

        if (postSlug) {
          item.lastmod = lastmodBySlug.get(postSlug);
        } else if (pathname === "/" || pathname === "/blog/") {
          item.lastmod = newestLastmod;
        }
        return item;
      },
    }),
  ],
});
