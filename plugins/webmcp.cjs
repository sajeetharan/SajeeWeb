const { writeFile } = require("node:fs/promises");
const path = require("node:path");
const topics = require("../src/data/topics.json");

const publicPages = [
  "/",
  "/career",
  "/contact",
  "/developers",
  "/blogs",
  "/projects",
  "/talks",
  "/mentored",
  "/engineer-to-pm-checklist",
  "/awards",
  "/privacy",
  "/topics",
  ...topics.map(({ slug }) => `/topics/${slug}`),
];

module.exports = function webmcp() {
  let articles;
  return {
    name: "webmcp",
    async contentLoaded({ allContent }) {
      const blog = allContent["docusaurus-plugin-content-blog"]?.default;
      if (!blog?.blogPosts) {
        throw new Error("WebMCP requires the default Docusaurus blog.");
      }
      articles = blog.blogPosts
        .filter(
          ({ metadata }) => !metadata.unlisted && !metadata.frontMatter.draft,
        )
        .map(({ metadata }) => ({
          title: metadata.title,
          description: metadata.description ?? "",
          date: metadata.date,
          pathname: metadata.permalink.replace(/\/$/, ""),
          tags: metadata.tags.map(({ label }) => label),
          topics: topics
            .filter((topic) =>
              metadata.tags.some(({ label }) =>
                topic.tags.includes(
                  label.toLowerCase().replace(/[\s_]+/g, "-"),
                ),
              ),
            )
            .map(({ slug }) => slug),
        }))
        .sort(
          (a, b) =>
            new Date(b.date) - new Date(a.date) ||
            a.pathname.localeCompare(b.pathname),
        );
    },
    async postBuild({ outDir, siteConfig, routesPaths }) {
      const routes = new Set(
        routesPaths.map((route) => route.replace(/\/$/, "") || "/"),
      );
      const page = (pathname) => ({
        url: new URL(pathname, siteConfig.url).href,
        markdownUrl:
          pathname === "/"
            ? "/index.md"
            : pathname.endsWith(".html")
              ? pathname.replace(/\.html$/, ".md")
              : `${pathname}/index.md`,
      });
      await writeFile(
        path.join(outDir, "webmcp-content.json"),
        `${JSON.stringify({
          articles: articles.map(({ pathname, ...article }) => ({
            ...article,
            ...page(pathname),
          })),
          pages: [
            ...new Set([...publicPages, ...articles.map((a) => a.pathname)]),
          ]
            .filter((pathname) => routes.has(pathname))
            .map(page),
        })}\n`,
      );
    },
  };
};
