import MarkdownIt from "markdown-it";

const markdown = new MarkdownIt({
  html: false,
  linkify: true,
});

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/js");
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy({ "src/apps": "apps" });

  eleventyConfig.addFilter("readableDate", (value) => {
    const dateObj = value instanceof Date ? value : new Date(`${value}T00:00:00Z`);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(dateObj);
  });

  eleventyConfig.addFilter("byCategory", (items, category) => {
    return [...items]
      .filter((item) => item.category === category)
      .sort((a, b) => b.date.localeCompare(a.date));
  });

  eleventyConfig.addFilter("slice", (arr, start, end) => {
    return Array.isArray(arr) ? arr.slice(start, end) : [];
  });

  eleventyConfig.addFilter("safeJson", (value) => {
    return JSON.stringify(value).replace(/</g, "\\u003c");
  });

  // Turns the Markdown files in src/items/**/*.md into the catalog items
  // consumed by the home, directory, and detail views.
  eleventyConfig.addCollection("catalogItems", (collectionApi) => {
    const categories = new Set(["apps", "projects", "lessons", "devlogs"]);
    const folderCategory = (item) => String(item.inputPath || "")
      .replace(/\\/g, "/")
      .split("/")
      .slice(-2, -1)[0];
    const toIsoDate = (value) => {
      if (value instanceof Date) return value.toISOString().slice(0, 10);
      return String(value || "").slice(0, 10);
    };

    return collectionApi
      .getFilteredByGlob("src/items/**/*.md")
      .filter((item) => !item.data.draft && categories.has(item.data.category || folderCategory(item)))
      .map((item) => {
        const categoryFromFolder = folderCategory(item);
        const title = item.data.title || item.data.Title || item.fileSlug;
        const date = item.data.date || item.data.CreatedDate || item.date;
        const cover = item.data.image || item.data.Cover || "";
        const image = String(cover).replace(/^\[\[([^\]]+)\]\]$/, "/assets/$1");
        // Markdown body (strip front matter if the raw input still has it).
        const source = String(item.rawInput || "")
          .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "")
          .trim();
        const markdownSource = source.replace(
          /!\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
          (_, name, alt = "") => `![${alt || name}](/assets/${encodeURIComponent(name.trim())})`,
        );
        const body = markdownSource ? markdown.render(markdownSource).trim() : "";
        const fallbackDescription = source
          .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
          .replace(/[#>*_`~-]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 180);

        return {
          id: item.data.id || item.fileSlug,
          category: item.data.category || categoryFromFolder,
          title,
          date: toIsoDate(date),
          image: image.replace(/ /g, "%20"),
          description: item.data.description || fallbackDescription,
          body,
          appUrl: item.data.appUrl || "",
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
    templateFormats: ["md", "njk", "html"],
    markdownTemplateEngine: "njk",
    // Lesson exports contain CSS selectors beginning with `{#`, which Nunjucks
    // treats as comments. Liquid leaves those standalone HTML pages intact.
    htmlTemplateEngine: "liquid",
  };
}
