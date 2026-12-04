type Page = { url: string; markdownUrl: string };
type Article = Page & {
  title: string;
  description: string;
  date: string;
  tags: string[];
  topics: string[];
};
type ContentIndex = { articles: Article[]; pages: Page[] };
type ToolContext = { signal: AbortSignal };
type Tool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: true };
  execute: (input: unknown, context: ToolContext) => Promise<unknown>;
};
export type ModelContext = {
  registerTool: (tool: Tool, options: { signal: AbortSignal }) => Promise<void>;
};
type Options = {
  origin: string;
  profile: { projects: readonly unknown[] };
  mentoringOptions: readonly unknown[];
  topics: readonly string[];
  fetch: typeof fetch;
};

declare global {
  interface Document {
    readonly modelContext?: ModelContext;
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function inputObject(input: unknown, allowed: string[]) {
  if (!object(input)) throw new Error("Tool input must be an object.");
  for (const key of Object.keys(input)) {
    if (!allowed.includes(key)) throw new Error(`Unknown input: ${key}`);
  }
  return input;
}

function stringInput(
  input: Record<string, unknown>,
  name: string,
  maxLength: number,
  allowEmpty = false,
) {
  const value = input[name];
  if (
    typeof value !== "string" ||
    value.length > maxLength ||
    (!allowEmpty && !value.trim())
  ) {
    throw new Error(
      `${name} must be a string of ${allowEmpty ? 0 : 1}-${maxLength} characters.`,
    );
  }
  return value.trim();
}

function isPage(value: unknown): value is Page {
  return (
    object(value) &&
    typeof value.url === "string" &&
    typeof value.markdownUrl === "string"
  );
}

function stringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

function isContentIndex(value: unknown): value is ContentIndex {
  return (
    object(value) &&
    Array.isArray(value.pages) &&
    value.pages.every(isPage) &&
    Array.isArray(value.articles) &&
    value.articles.every(
      (article: unknown) =>
        object(article) &&
        typeof article.title === "string" &&
        typeof article.description === "string" &&
        typeof article.date === "string" &&
        stringArray(article.tags) &&
        stringArray(article.topics) &&
        isPage(article),
    )
  );
}

function schema(
  properties: Record<string, unknown> = {},
  required: string[] = [],
) {
  return { type: "object", properties, required, additionalProperties: false };
}

export function createWebMcpTools(options: Options): Tool[] {
  let cachedIndex: ContentIndex | undefined;
  async function response(path: string, signal: AbortSignal) {
    const result = await options.fetch(new URL(path, options.origin), {
      signal,
      redirect: "error",
      credentials: "omit",
    });
    if (!result.ok)
      throw new Error(`Content request failed: HTTP ${result.status}`);
    return result;
  }
  async function index(signal: AbortSignal) {
    signal.throwIfAborted();
    if (cachedIndex) return cachedIndex;
    const result: unknown = await (
      await response("/webmcp-content.json", signal)
    ).json();
    if (!isContentIndex(result))
      throw new Error("Invalid WebMCP content index.");
    cachedIndex = result;
    return result;
  }
  const tool = (
    name: string,
    description: string,
    inputSchema: Record<string, unknown>,
    execute: Tool["execute"],
  ): Tool => ({
    name,
    description,
    inputSchema,
    execute,
    annotations: { readOnlyHint: true },
  });
  return [
    tool(
      "get_profile",
      "Read Sajee's published professional profile.",
      schema(),
      async (input) => {
        inputObject(input, []);
        return options.profile;
      },
    ),
    tool(
      "search_articles",
      "Find published articles by text, curated topic, or publication year. Results are newest first.",
      schema({
        query: {
          type: "string",
          maxLength: 200,
          description: "Text to match in article titles, summaries, or tags.",
        },
        topic: {
          type: "string",
          minLength: 1,
          maxLength: 50,
          enum: options.topics,
          description: "Curated topic slug.",
        },
        year: {
          type: "integer",
          minimum: 1900,
          maximum: 2100,
          description: "Publication year.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          default: 5,
          description: "Maximum number of articles returned.",
        },
      }),
      async (input, { signal }) => {
        const values = inputObject(input, ["query", "topic", "year", "limit"]);
        const query =
          values.query === undefined
            ? ""
            : stringInput(values, "query", 200, true).toLowerCase();
        const topic =
          values.topic === undefined
            ? undefined
            : stringInput(values, "topic", 50);
        if (topic !== undefined && !options.topics.includes(topic)) {
          throw new Error(
            "Unknown topic. Use a curated topic slug from the input schema.",
          );
        }
        const year = values.year;
        if (
          year !== undefined &&
          (typeof year !== "number" ||
            !Number.isInteger(year) ||
            year < 1900 ||
            year > 2100)
        ) {
          throw new Error("year must be an integer between 1900 and 2100.");
        }
        const limit = values.limit === undefined ? 5 : values.limit;
        if (
          typeof limit !== "number" ||
          !Number.isInteger(limit) ||
          limit < 1 ||
          limit > 20
        ) {
          throw new Error("limit must be an integer between 1 and 20.");
        }
        const matches = (await index(signal)).articles.filter(
          (article) =>
            (!query ||
              [article.title, article.description, ...article.tags].some(
                (text) => text.toLowerCase().includes(query),
              )) &&
            (topic === undefined || article.topics.includes(topic)) &&
            (year === undefined ||
              new Date(article.date).getUTCFullYear() === year),
        );
        return { total: matches.length, articles: matches.slice(0, limit) };
      },
    ),
    tool(
      "list_projects",
      "Read Sajee's published projects, contributions, and source or demo links.",
      schema(),
      async (input) => {
        inputObject(input, []);
        return { projects: options.profile.projects };
      },
    ),
    tool(
      "read_page",
      "Read an approved public article or site page as Markdown. Use a canonical URL from search results or a public site path.",
      schema(
        {
          url: {
            type: "string",
            minLength: 1,
            maxLength: 2048,
            description:
              "Canonical page URL or root-relative page path, without query parameters or fragments.",
          },
        },
        ["url"],
      ),
      async (input, { signal }) => {
        const values = inputObject(input, ["url"]);
        const rawUrl = stringInput(values, "url", 2048);
        if (
          !rawUrl.startsWith("/") &&
          !rawUrl.startsWith("https://") &&
          !rawUrl.startsWith("http://")
        ) {
          throw new Error(
            "url must be a canonical URL or root-relative page path.",
          );
        }
        const url = new URL(rawUrl, options.origin);
        if (
          url.origin !== options.origin ||
          url.username ||
          url.password ||
          url.search ||
          url.hash
        ) {
          throw new Error(
            "Only same-origin page URLs without credentials, queries, or fragments are allowed.",
          );
        }
        const pathname = url.pathname.replace(/\/$/, "") || "/";
        const page = (await index(signal)).pages.find(
          (entry) => new URL(entry.url).pathname === pathname,
        );
        if (!page)
          throw new Error(
            "Page is not available for reading. Use a published article or approved public site page.",
          );
        const markdownPath =
          pathname === "/"
            ? "/index.md"
            : pathname.endsWith(".html")
              ? pathname.replace(/\.html$/, ".md")
              : `${pathname}/index.md`;
        if (
          page.markdownUrl !== markdownPath ||
          pathname.startsWith("/api/") ||
          pathname.startsWith("/.well-known/")
        ) {
          throw new Error("Invalid Markdown path in the content index.");
        }
        const result = await response(markdownPath, signal);
        if (
          !/^(?:text\/(?:markdown|plain)|application\/octet-stream)(?:;|$)/i.test(
            result.headers.get("content-type") ?? "",
          )
        ) {
          throw new Error(
            "Expected Markdown, but the server returned a different content type.",
          );
        }
        const markdown = await result.text();
        if (markdown.length > 200_000)
          throw new Error("Page exceeds the 200,000 character reading limit.");
        return { url: new URL(pathname, options.origin).href, markdown };
      },
    ),
    tool(
      "get_mentoring_options",
      "Read mentoring services and booking links. Returns information only; does not book a session.",
      schema(),
      async (input) => {
        inputObject(input, []);
        return {
          services: options.mentoringOptions,
          url: new URL("/mentored", options.origin).href,
        };
      },
    ),
  ];
}

export function registerWebMcp(
  context: ModelContext,
  options: Options,
): () => void {
  const controller = new AbortController();
  void (async () => {
    try {
      for (const tool of createWebMcpTools(options)) {
        if (controller.signal.aborted) return;
        await context.registerTool(tool, { signal: controller.signal });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        controller.abort();
        console.error("WebMCP tool registration failed.", error);
      }
    }
  })();
  return () => controller.abort();
}
