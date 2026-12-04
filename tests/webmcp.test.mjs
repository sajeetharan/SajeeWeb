import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import ts from "typescript";

const source = await readFile("src/utils/webmcp.ts", "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});
const { createWebMcpTools, registerWebMcp } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);
const origin = "https://www.sajeetharan.dev";
const profile = JSON.parse(await readFile("static/profile.json", "utf8"));
const topics = JSON.parse(await readFile("src/data/topics.json", "utf8"));
const page = {
  url: `${origin}/blogs/example`,
  markdownUrl: "/blogs/example/index.md",
};
const content = {
  articles: [
    {
      ...page,
      title: "Cosmos DB agents",
      description: "A practical guide",
      date: "2026-12-03",
      tags: ["cosmosdb"],
      topics: ["cosmos-db", "agents"],
    },
    {
      url: `${origin}/blogs/older`,
      markdownUrl: "/blogs/older/index.md",
      title: "Older article",
      description: "Cosmos DB reference",
      date: "2025-01-01",
      tags: ["cosmosdb"],
      topics: ["cosmos-db"],
    },
  ],
  pages: [page, { url: `${origin}/`, markdownUrl: "/index.md" }],
};

function setup(
  handler = () =>
    new Response("# Example\n", {
      headers: { "content-type": "text/markdown" },
    }),
) {
  const requests = [];
  const options = {
    origin,
    profile,
    topics: topics.map(({ slug }) => slug),
    mentoringOptions: [
      {
        name: "Discovery Call",
        bookingUrl: "https://topmate.io/sajeetharan/2235628",
      },
    ],
    fetch: async (url, init) => {
      requests.push({ url: String(url), init });
      if (new URL(url).pathname === "/webmcp-content.json") {
        return Response.json(content);
      }
      return handler(url, init);
    },
  };
  const tools = createWebMcpTools(options);
  const controller = new AbortController();
  const call = (name, input = {}) =>
    tools
      .find((tool) => tool.name === name)
      .execute(input, { signal: controller.signal });
  return { options, tools, call, requests, controller };
}

test("profile, projects and mentoring return shared public data without network calls", async () => {
  const { call, requests, options } = setup();
  assert.deepEqual(await call("get_profile"), profile);
  assert.deepEqual((await call("list_projects")).projects, profile.projects);
  assert.deepEqual(
    (await call("get_mentoring_options")).services,
    options.mentoringOptions,
  );
  assert.equal(requests.length, 0);
  await assert.rejects(
    call("get_profile", { unexpected: true }),
    /Unknown input/,
  );
});

test("search combines text, curated topic and year, limits results and caches successful index reads", async () => {
  const { call, requests } = setup();
  const result = await call("search_articles", {
    query: "COSMOS",
    topic: "agents",
    year: 2026,
  });
  assert.equal(result.total, 1);
  assert.equal(result.articles[0].url, page.url);
  const limited = await call("search_articles", {
    topic: "cosmos-db",
    limit: 1,
  });
  assert.equal(limited.total, 2);
  assert.equal(limited.articles.length, 1);
  assert.deepEqual(await call("search_articles", { query: "no match" }), {
    total: 0,
    articles: [],
  });
  assert.equal(requests.length, 1);
  for (const input of [
    null,
    [],
    { limit: 0 },
    { limit: 21 },
    { limit: 1.5 },
    { limit: null },
    { query: 1 },
    { query: "a".repeat(201) },
    { topic: "unknown" },
    { year: "2026" },
    { year: 2026.5 },
    { year: 2101 },
    { extra: true },
  ]) {
    await assert.rejects(call("search_articles", input));
  }
});

test("page reads accept canonical and root-relative URLs and pass cancellation through", async () => {
  const { call, requests, controller } = setup();
  for (const url of [page.url, "/blogs/example/", "/"]) {
    const result = await call("read_page", { url });
    assert.equal(result.markdown, "# Example\n");
  }
  assert.equal(requests.at(-1).url, `${origin}/index.md`);
  assert.equal(requests.at(-1).init.signal, controller.signal);
  assert.equal(requests.at(-1).init.redirect, "error");
  assert.equal(requests.at(-1).init.credentials, "omit");
});

test("page reads reject external URLs, API paths, credentials, query strings, and unpublished content", async () => {
  const { call, requests } = setup();
  for (const url of [
    "https://evil.example/blogs/example",
    "//evil.example/",
    "/api/hire-me",
    `https://user:pass@www.sajeetharan.dev/blogs/example`,
    "/blogs/example?q=secret",
    "/blogs/example#section",
    "/not-published",
    "/profile.json",
    "/.well-known/api-catalog",
    "javascript:alert(1)",
    "blogs/example",
    "",
  ]) {
    await assert.rejects(call("read_page", { url }));
  }
  assert.ok(
    requests.every(({ url }) => url === `${origin}/webmcp-content.json`),
  );
});

test("content failures, non-Markdown responses, excessive output and cancellation are explicit", async () => {
  for (const handler of [
    () => new Response("Not found", { status: 404 }),
    () =>
      new Response("<html>Not found</html>", {
        headers: { "content-type": "text/html" },
      }),
    () =>
      new Response("a".repeat(200_001), {
        headers: { "content-type": "text/plain" },
      }),
  ]) {
    await assert.rejects(setup(handler).call("read_page", { url: page.url }));
  }
  const { call, controller } = setup();
  controller.abort();
  await assert.rejects(call("search_articles"), { name: "AbortError" });
  const { options } = setup();
  let attempts = 0;
  const tools = createWebMcpTools({
    ...options,
    fetch: async () =>
      ++attempts === 1
        ? new Response("", { status: 503 })
        : Response.json(content),
  });
  const search = tools.find(({ name }) => name === "search_articles");
  const context = { signal: new AbortController().signal };
  await assert.rejects(search.execute({}, context), /HTTP 503/);
  assert.equal((await search.execute({}, context)).total, 2);
  const invalid = createWebMcpTools({
    ...options,
    fetch: async () => Response.json({ articles: [] }),
  });
  await assert.rejects(
    invalid
      .find(({ name }) => name === "read_page")
      .execute({ url: page.url }, context),
    /Invalid WebMCP content index/,
  );
});

test("registration is stable until cleanup, and a failed registration removes partial tools", async (t) => {
  const { options } = setup();
  const registrations = [];
  const cleanup = registerWebMcp(
    {
      registerTool: async (tool, { signal }) =>
        registrations.push({ tool, signal }),
    },
    options,
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(registrations.length, 5);
  assert.equal(new Set(registrations.map(({ tool }) => tool.name)).size, 5);
  assert.ok(registrations.every(({ signal }) => !signal.aborted));
  cleanup();
  assert.ok(registrations.every(({ signal }) => signal.aborted));

  const errors = t.mock.method(console, "error", () => {});
  let signal;
  registerWebMcp(
    {
      registerTool: async (_tool, options) => {
        signal = options.signal;
        throw new Error("Unavailable");
      },
    },
    options,
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(signal.aborted);
  assert.equal(errors.mock.callCount(), 1);
});

test("build index contains only published articles and approved pages with real Markdown exports", async () => {
  const index = JSON.parse(await readFile("build/webmcp-content.json", "utf8"));
  assert.ok(index.articles.length > 0);
  assert.ok(index.pages.some(({ url }) => url === `${origin}/`));
  const published = new Set(index.pages.map(({ url }) => url));
  for (const article of index.articles) {
    assert.ok(
      published.has(article.url),
      `Missing readable article: ${article.url}`,
    );
    assert.ok(
      topics.some(({ slug }) => article.topics.includes(slug)) ||
        article.topics.length === 0,
    );
  }
  for (const { url, markdownUrl } of index.pages) {
    assert.equal(new URL(url).origin, origin);
    assert.doesNotMatch(
      new URL(url).pathname,
      /^\/(?:api\/|hire-me|404|\.well-known\/)/,
    );
    assert.ok(
      (await readFile(path.join("build", markdownUrl), "utf8")).length > 0,
    );
  }
});

test("index generation excludes draft and unlisted article metadata", async () => {
  const require = createRequire(import.meta.url);
  const plugin = require("../plugins/webmcp.cjs")();
  const article = (extra = {}) => ({
    metadata: {
      title: "Example",
      description: "Summary",
      date: "2026-12-03",
      permalink: "/blogs/example",
      tags: [{ label: "cosmosdb" }],
      frontMatter: {},
      ...extra,
    },
  });
  await plugin.contentLoaded({
    allContent: {
      "docusaurus-plugin-content-blog": {
        default: {
          blogPosts: [
            article(),
            article({ permalink: "/blogs/private", unlisted: true }),
            article({
              permalink: "/blogs/draft",
              frontMatter: { draft: true },
            }),
          ],
        },
      },
    },
  });
  // Capture the generated index in an isolated temporary directory.
  const { mkdtemp, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const directory = await mkdtemp(path.join(tmpdir(), "sajee-webmcp-"));
  try {
    await plugin.postBuild({
      outDir: directory,
      siteConfig: { url: origin },
      routesPaths: [
        "/",
        "/blogs/example",
        "/blogs/private",
        "/blogs/draft",
        "/hire-me",
      ],
    });
    const result = JSON.parse(
      await readFile(path.join(directory, "webmcp-content.json"), "utf8"),
    );
    assert.equal(result.articles.length, 1);
    assert.deepEqual(result.articles[0].topics, ["azure", "cosmos-db"]);
    assert.deepEqual(
      result.pages.map(({ url }) => url),
      [`${origin}/`, page.url],
    );
  } finally {
    await rm(directory, { recursive: true });
  }
});
