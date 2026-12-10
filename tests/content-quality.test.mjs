import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import redirects from "../worker/blog-redirects.mjs";

const guide = "building-playful-portfolio-with-consent-first-ai";

test("Agent Brain publishes both setup paths and is discoverable from the blog and projects", async () => {
  const slug = "introducing-agent-brain";
  for (const extension of ["html", "md"]) {
    const article = await readFile(
      `build/blogs/${slug}/index.${extension}`,
      "utf8",
    );
    for (const value of [
      "https://sajeetharan.github.io/agent-brain/#wizard",
      "https://github.com/sajeetharan/agent-brain",
      "npx agent-brain-starter init",
      "Node.js 22 or newer",
      "brain/AGENTS.md",
      "evals/rubric.md",
    ]) {
      assert.ok(article.includes(value), `${extension}: missing ${value}`);
    }
  }
  for (const page of ["blogs", "blogs/archive", "projects"]) {
    const html = await readFile(`build/${page}/index.html`, "utf8");
    assert.ok(html.includes(`href="/blogs/${slug}"`), page);
  }
  const projects = await readFile("build/projects/index.html", "utf8");
  assert.match(projects, /<h2\b[^>]*>Agent Brain<\/h2>/);
  assert.ok(
    projects.includes('href="https://sajeetharan.github.io/agent-brain/"'),
  );
  const image = await readFile("build/img/blog/agent-brain-promo-poster.jpg");
  assert.equal(image.readUInt16BE(0), 0xffd8);
  const sitemap = await readFile("build/sitemap.xml", "utf8");
  assert.ok(
    sitemap.includes(`<loc>https://www.sajeetharan.dev/blogs/${slug}</loc>`),
  );
});

test("WeAreDevelopers recap publishes the recording, slides and both conference photos", async () => {
  const slug = "teaching-ai-coding-agents-to-build-it-right-the-first-time";
  const recording = `https://www.wearedevelopers.com/videos/100652-${slug}`;
  const html = await readFile(`build/blogs/${slug}/index.html`, "utf8");
  const markdown = await readFile(`build/blogs/${slug}/index.md`, "utf8");
  assert.ok(html.includes(`href="${recording}"`));
  assert.ok(markdown.includes(recording));
  const slides = "https://sajeetharan.github.io/talks-presentation/";
  assert.ok(html.includes(`href="${slides}"`));
  assert.ok(markdown.includes(slides));
  for (const name of ["on-stage", "audience"]) {
    const match = html.match(
      new RegExp(
        `<img\\b[^>]*src="([^"]*wearedevelopers-india-2026-${name}[^"]*\\.jpg)"`,
      ),
    );
    assert.ok(match, `missing photo: ${name}`);
    const image = match[1];
    assert.ok(markdown.includes(image));
    const bytes = await readFile(path.join("build", image));
    assert.equal(bytes.readUInt16BE(0), 0xffd8, `${name} must be a JPEG`);
  }
  for (const page of [
    "build/blogs/index.html",
    "build/blogs/archive/index.html",
  ]) {
    const listing = await readFile(page, "utf8");
    assert.ok(listing.includes(`href="/blogs/${slug}"`), page);
  }
  const sitemap = await readFile("build/sitemap.xml", "utf8");
  assert.ok(
    sitemap.includes(`<loc>https://www.sajeetharan.dev/blogs/${slug}</loc>`),
  );
});

test("talks publish the featured recording first and link community sessions", async () => {
  const featuredTitle =
    "Teaching AI Coding Agents to Build It Right the First Time";
  for (const file of ["build/talks/index.html", "build/talks/index.md"]) {
    const content = await readFile(file, "utf8");
    for (const value of [
      featuredTitle,
      "https://www.wearedevelopers.com/videos/100652-teaching-ai-coding-agents-to-build-it-right-the-first-time",
      "DevFest Sri Lanka 2026 - Main Conference",
      "https://www.instagram.com/p/DgRWtZOh8xB/",
      "Building AI Agents - Road to DevFest Workshop",
      "https://www.instagram.com/p/Df6Hl5UkW9h/",
    ]) {
      assert.ok(content.includes(value), `${file}: missing ${value}`);
    }
    assert.ok(
      content.indexOf(featuredTitle) <
        content.indexOf("DevFest Sri Lanka 2026 - Main Conference"),
      `${file}: featured recording must precede the community sessions`,
    );
    assert.ok(
      content.indexOf(featuredTitle) <
        content.indexOf(
          "Turning Coding Agents into an Azure Cosmos DB Expert with the Agent Kit",
        ),
      `${file}: featured recording must precede existing talks`,
    );
  }
});

test("developer examples use published Markdown and a working resources anchor", async () => {
  const html = await readFile("build/developers/index.html", "utf8");
  assert.match(html, /href="#resources-heading"/);
  assert.match(html, /id="resources-heading"/);
  assert.match(html, /curl https:\/\/www\.sajeetharan\.dev\/index\.md/);
  assert.doesNotMatch(html, /curl -H/);
  assert.match(html, /aria-live="polite" aria-busy="false"/);
  const markdown = await readFile("build/index.md", "utf8");
  assert.match(markdown, /# Hi, I'm Sajee\./);
  assert.match(markdown, /Principal Product Manager at Microsoft/);
  assert.doesNotMatch(markdown, /<!doctype html>/i);
  const index = await readFile("build/llms.txt", "utf8");
  assert.match(index, /GitHub Pages/);
  assert.doesNotMatch(index, /Pages support `Accept/);
  for (const url of [
    "/index.md",
    "/developers/index.md",
    "/blogs/build-an-ai-agent-with-azure-cosmos-db/index.md",
  ]) {
    assert.ok(index.includes(url));
    await readFile(path.join("build", url), "utf8");
  }
});

test("implementation guide is published, discoverable, and links to real local sources", async () => {
  const html = await readFile(`build/blogs/${guide}/index.html`, "utf8");
  const article = await readFile(
    `blog/2026/10/2026-10-30-${guide}/index.md`,
    "utf8",
  );
  for (const phrase of [
    "The portrait does not generate faces",
    "Consent and limits are separate checks",
    "Make unavailability an ordinary state",
    "Verify behavior rather than the presence of a widget",
  ]) {
    assert.ok(html.includes(phrase), `missing explanation: ${phrase}`);
  }
  for (const [, file] of article.matchAll(
    /https:\/\/github\.com\/sajeetharan\/SajeeWeb\/blob\/main\/([^)\s]+)/g,
  )) {
    await readFile(file, "utf8");
  }
  for (const page of ["projects", "developers", "blogs"]) {
    const source = await readFile(`build/${page}/index.html`, "utf8");
    assert.ok(source.includes(`href="/blogs/${guide}"`), page);
  }
  const sitemap = await readFile("build/sitemap.xml", "utf8");
  assert.ok(
    sitemap.includes(`<loc>https://www.sajeetharan.dev/blogs/${guide}</loc>`),
  );
  assert.match(html, /href="\/privacy#hire-me-ai-assistant"/);
});

test("refreshed notes preserve publication dates and expose meaningful update dates", async () => {
  for (const [slug, published, explanation] of [
    [
      "eslint-with-visual-studio-code-vscode",
      "2017-06-04",
      "Verify a diagnostic you can explain",
    ],
    [
      "google-search-tip-for-angular",
      "2017-08-08",
      "Validate the answer before applying it",
    ],
  ]) {
    const url = redirects[`/${published.replaceAll("-", "/")}/${slug}`];
    assert.ok(url, `missing preserved route for ${slug}`);
    const html = await readFile(path.join("build", url, "index.html"), "utf8");
    const data = [
      ...html.matchAll(
        /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
      ),
    ].flatMap(([, json]) => {
      const value = JSON.parse(json);
      return value["@graph"] ?? [value];
    });
    const schema = data.find((item) => item["@type"] === "BlogPosting");
    assert.equal(schema.datePublished.slice(0, 10), published);
    assert.equal(schema.dateModified.slice(0, 10), "2026-10-30");
    assert.ok(html.includes(explanation));
    assert.ok(
      html.includes(
        "https://github.com/sajeetharan/SajeeWeb/edit/main/blog/2017/",
      ),
    );
    assert.doesNotMatch(html, /sajeetharan\/website\/tree\/main/);
    assert.doesNotMatch(html, /name="robots"[^>]*content="noindex/);
  }
});

test("the documented ESLint configuration catches the example and accepts its correction", async () => {
  const article = await readFile(
    "blog/2017/06/2017-06-04-eslint-with-visual-studio-code-vscode/index.md",
    "utf8",
  );
  const examples = [...article.matchAll(/```javascript\n([\s\S]*?)```/g)];
  assert.equal(examples.length, 2);
  const directory = await mkdtemp(path.join(tmpdir(), "sajee-eslint-example-"));
  const config = path.join(directory, "eslint.config.mjs");
  const example = path.join(directory, "example.js");
  const eslint = path.resolve("node_modules/eslint/bin/eslint.js");
  const lint = () =>
    spawnSync(
      process.execPath,
      [eslint, "--config", config, "--format", "json", example],
      {
        cwd: directory,
        env: { ...process.env, ESLINT_USE_FLAT_CONFIG: "true" },
        encoding: "utf8",
      },
    );
  try {
    await writeFile(config, examples[0][1]);
    await writeFile(example, examples[1][1]);
    const invalid = lint();
    assert.equal(invalid.status, 1, invalid.stderr);
    assert.deepEqual(
      JSON.parse(invalid.stdout)[0].messages.map((message) => message.ruleId),
      ["no-unused-vars", "no-undef"],
    );
    await writeFile(example, examples[1][1].replace("answr", "answer"));
    const valid = lint();
    assert.equal(valid.status, 0, valid.stderr);
    assert.equal(JSON.parse(valid.stdout)[0].errorCount, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
