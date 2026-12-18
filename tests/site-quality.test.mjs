import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import test from "node:test";
import redirects from "../worker/blog-redirects.mjs";

test("navigation prioritizes work and keeps secondary pages accessible", async () => {
  const html = await readFile("build/index.html", "utf8");
  const navbar = html.match(/<nav\b[^>]*aria-label="Main"[\s\S]*?<\/nav>/)?.[0];
  assert.ok(navbar);
  const labels = [
    "Projects",
    "Writing",
    "Talks",
    "Contributions",
    "Office",
    "About",
    "More",
  ];
  let previous = -1;
  for (const label of labels) {
    const position = navbar.indexOf(`>${label}`);
    assert.ok(position > previous, `${label} is out of order`);
    previous = position;
  }
  const brand = navbar.match(
    /<a\b[^>]*class="navbar__brand"[^>]*>[\s\S]*?<\/a>/,
  )?.[0];
  assert.ok(brand);
  assert.match(brand, /href="\/"/);
  assert.match(brand, /avatar-128px\.jpg/);
  assert.match(brand, /alt=""/);
  assert.match(brand, /height="36"/);
  assert.match(brand, /width="36"/);
  assert.match(brand, />DevEx\. Agents\. Product\.<\/span>/);
  assert.equal((navbar.match(/href="\/hire-me"/g) ?? []).length, 1);
  for (const url of [
    "/career",
    "/talks",
    "/contributions",
    "/office",
    "/awards",
    "/developers",
    "/contact",
  ]) {
    assert.ok(
      navbar.includes(`href="${url}"`),
      `missing secondary page ${url}`,
    );
  }
  assert.doesNotMatch(navbar, /aria-label="Social profiles"/);
  assert.doesNotMatch(html, /aria-label="Connect with Sajeetharan"/);
  assert.doesNotMatch(navbar, /logo-sketch/);
  const logo = await readFile("build/img/avatar-128px.jpg");
  assert.equal(logo.readUInt16BE(0), 0xffd8);
  assert.ok(logo.length < 10_000, `logo is ${logo.length} bytes`);
});

test("homepage uses the full professional title and a friendly Sajee greeting", async () => {
  const html = await readFile("build/index.html", "utf8");
  assert.match(html, /<title\b[^>]*>Sajeetharan Sinnathurai<\/title>/);
  assert.match(
    html,
    /<meta\b(?=[^>]*property="og:title")(?=[^>]*content="Sajeetharan Sinnathurai")[^>]*>/,
  );
  assert.match(html, /<h1>Hi, I&#x27;m Sajee\.<\/h1>/);
  assert.match(html, /class="navbar__title[^"]*">Sajeetharan<\/b>/);
});

test("homepage introduction offers accessible social and email shortcuts", async () => {
  const html = await readFile("build/index.html", "utf8");
  const intro = html.match(/<header\b[^>]*id="about"[\s\S]*?<\/header>/)?.[0];
  assert.ok(intro);
  const socials = intro.match(
    /<div\b[^>]*role="group"[^>]*aria-label="Social profiles"[^>]*>[\s\S]*?<\/div>/,
  )?.[0];
  assert.ok(socials);
  for (const [name, href] of [
    ["GitHub", "https://github.com/sajeetharan"],
    ["LinkedIn", "https://www.linkedin.com/in/sajeetharan/"],
    ["X (Twitter)", "https://x.com/kokkisajee"],
    ["Email", "mailto:sajeefx@gmail.com"],
  ]) {
    assert.ok(socials.includes(`aria-label="${name}"`), name);
    assert.ok(socials.includes(`href="${href}"`), href);
  }
  assert.equal((socials.match(/aria-hidden="true"/g) ?? []).length, 4);
});

test("award previews stay below their image budget", async () => {
  const directory = "build/img/awards/thumbnails";
  const files = await readdir(directory);
  assert.ok(files.length >= 5);
  for (const file of files) {
    const { size } = await stat(`${directory}/${file}`);
    assert.ok(size < 100_000, `${file} exceeds 100 KB: ${size} bytes`);
  }
});

test("awards default to five top highlights with accessible filters and dialog", async () => {
  const page = await readFile("build/awards/index.html", "utf8");
  const html = page.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
  assert.ok(html);
  assert.equal((html.match(/<article\b/g) ?? []).length, 5);
  for (const title of [
    "Microsoft Global Hackathon 2026 - 1st Place Executive Challenge Winner",
    "Microsoft Most Valuable Professional",
    "Google Developer Expert",
    "Most Outstanding Educator in Technology",
    "Microsoft Global Hackathon 2021 Challenge Winner",
  ]) {
    assert.ok(html.includes(title), `missing highlight: ${title}`);
  }
  assert.match(html, /aria-label="Filter awards and recognition"/);
  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
  assert.match(html, /aria-controls="awards-results"/);
  assert.match(html, /role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(
    html.replace(/<!--[\s\S]*?-->/g, ""),
    /Showing 5 of 48 recognitions/,
  );
  assert.equal((html.match(/aria-haspopup="dialog"/g) ?? []).length, 5);
  assert.match(html, /<dialog\b[^>]*aria-labelledby="award-image-title"/);
  assert.doesNotMatch(html, /<dialog\b[^>]*\bopen(?:=|\s|>)/);
  assert.doesNotMatch(html, /protected.*download|Click to view full size/);
  const images = [...html.matchAll(/<img\b[^>]*>/g)].map(([image]) => image);
  const previews = images.filter((image) =>
    /awards\/thumbnails|images\.credly/.test(image),
  );
  assert.equal(previews.length, 5);
  for (const image of previews) {
    assert.match(image, /width="360" height="240"/);
    assert.match(image, /loading="lazy"/);
  }
  assert.doesNotMatch(html, /<img\b[^>]*src="\/img\/awards\/[^/"]+\.jpg"/);
});

test("SkillGraph's first-place certificate is the leading award highlight", async () => {
  const html = await readFile("build/awards/index.html", "utf8");
  const firstAward = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(firstAward);
  assert.match(
    firstAward,
    /Microsoft Global Hackathon 2026 - 1st Place Executive Challenge Winner/,
  );
  assert.match(firstAward, /SkillGraph/);
  assert.match(firstAward, /Agentic Expert Networking/);
  assert.match(firstAward, /<time datetime="2026-11-06">2026-11-06<\/time>/);
  assert.match(firstAward, /Satya Nadella/);
  assert.match(
    firstAward,
    /src="\/img\/awards\/thumbnails\/skillgraph_2026\.webp"/,
  );
  assert.doesNotMatch(firstAward, /Verify on Credly/);
  const certificate = await readFile("build/img/awards/skillgraph_2026.webp");
  assert.equal(certificate.toString("ascii", 8, 12), "WEBP");
});

test("Credly snapshot preserves unique verification links and historical dates", async () => {
  const snapshot = JSON.parse(
    await readFile("src/data/credly-badges.json", "utf8"),
  );
  assert.equal(
    snapshot.profile,
    "https://www.credly.com/users/sajeetharan/badges/credly",
  );
  assert.match(snapshot.verifiedAt, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(snapshot.badges.length, 42);
  assert.equal(new Set(snapshot.badges.map((badge) => badge.id)).size, 42);
  for (const badge of snapshot.badges) {
    assert.equal(badge.link, `https://www.credly.com/badges/${badge.id}`);
    assert.match(
      badge.image,
      /^https:\/\/images\.credly\.com\/size\/240x240\/images\//,
    );
    assert.ok(badge.title && badge.description && badge.organization);
    assert.match(badge.issuedAt, /^\d{4}-\d{2}-\d{2}$/);
    if (badge.expiresAt !== null) {
      assert.match(badge.expiresAt, /^\d{4}-\d{2}-\d{2}$/);
    }
  }
  assert.equal(
    snapshot.badges.find(
      (badge) => badge.id === "2c2d27ec-0e4e-4825-bac3-dc1e7d722f8e",
    )?.expiresAt,
    "2022-12-16",
  );
  assert.ok(
    snapshot.badges.some(
      (badge) => badge.title === "Microsoft Certified Trainer 2022-2023",
    ),
  );
});

test("blog controls have visible labels, toggle states, and live result feedback", async () => {
  const html = await readFile("build/blogs/index.html", "utf8");
  assert.match(html, /<label for="blog-search">Search posts<\/label>/);
  assert.match(html, /<input\b[^>]*id="blog-search"[^>]*type="search"/);
  assert.match(html, /<label for="blog-year">Year<\/label>/);
  assert.match(html, /<select\b[^>]*id="blog-year"/);
  assert.match(html, /aria-label="List view" aria-pressed="true"/);
  assert.match(html, /aria-label="Grid view" aria-pressed="false"/);
  assert.match(
    html,
    /id="blog-tags"[^>]*role="group" aria-label="Filter by tag"/,
  );
  assert.match(html, /role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(html, /id="blog-posts"/);
  assert.match(
    html,
    /<button\b[^>]*aria-expanded="false" aria-controls="blog-filters"[^>]*>Filters<\/button>/,
  );
  assert.match(html, /<div id="blog-filters"[^>]*hidden=""/);
});

test("blog listing uses compact summaries instead of full article excerpts", async () => {
  const html = await readFile("build/blogs/index.html", "utf8");
  assert.match(html, /Latest articles/);
  const articles = [...html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)];
  assert.equal(articles.length, 12);
  for (const [, article] of articles) {
    assert.match(article, /<h3\b[^>]*id="blog-post-\d+"/);
    assert.match(article, /<time dateTime="[^"]+">/i);
    assert.equal((article.match(/<p\b/g) ?? []).length, 1);
    assert.ok((article.match(/<a\b/g) ?? []).length <= 3);
    assert.doesNotMatch(
      article,
      /<pre\b|<img\b|<iframe\b|Principal Product Manager|Read More|<h[12]\b/,
    );
  }
  assert.match(html, /href="\/blogs\/archive"/);
});

test("homepage identity stays accurate without adding ranking claims", async () => {
  const html = await readFile("build/index.html", "utf8");
  assert.doesNotMatch(
    html,
    /Recognized expertise|First developer from Sri Lanka to earn both honors/,
  );
  assert.doesNotMatch(html, /stackoverflow\.com\/users\/3785469|Global top 10/);
  assert.match(html, /Sajeetharan Sinnathurai/);
  assert.match(html, /Principal Product Manager/);
  assert.match(
    html,
    /"sameAs":\[[^\]]*stackoverflow\.com\/users\/1749403\/sajeetharan/,
  );
});

test("simplified homepage keeps content and deep links in the main landmark", async () => {
  const html = await readFile("build/index.html", "utf8");
  const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
  assert.ok(main);
  assert.match(main, /<h1\b[^>]*>Hi, I&#x27;m Sajee\.<\/h1>/);
  assert.match(html, /href="\/topics"/);
  assert.doesNotMatch(html, /aria-label="Homepage sections"/);
  assert.match(html, /class="navbar\b/);
  for (const id of ["work", "mentoring", "talks", "about", "connect"]) {
    assert.ok(html.includes(`id="${id}"`), `retain the #${id} deep link`);
  }
});

test("the production palette keeps text and accent controls readable in both themes", async () => {
  const files = await readdir("build/assets/css");
  const css = (
    await Promise.all(
      files
        .filter((file) => file.endsWith(".css"))
        .map((file) => readFile(`build/assets/css/${file}`, "utf8")),
    )
  ).join("\n");
  const tokensFor = (selector) =>
    new Map(
      [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter(([, selectors]) =>
          selectors.replaceAll('"', "").split(",").includes(selector),
        )
        .flatMap(([, , declarations]) =>
          [...declarations.matchAll(/(--[\w-]+):([^;}]+)/g)].map(
            ([, name, value]) => [name, value],
          ),
        ),
    );
  const light = tokensFor(":root");
  const darkOverrides = tokensFor(":root[data-theme=dark]");
  const dark = new Map([
    ...light,
    ...tokensFor("html[data-theme=dark]"),
    ...darkOverrides,
  ]);
  const luminance = (color) => {
    assert.match(color, /^#(?:[\da-f]{3}|[\da-f]{6})$/i);
    const hex = color.slice(1);
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
    return [0, 2, 4]
      .map((offset) => {
        const channel = parseInt(full.slice(offset, offset + 2), 16) / 255;
        return channel <= 0.04045
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4;
      })
      .reduce(
        (sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i],
        0,
      );
  };
  for (const [theme, tokens] of [
    ["light", light],
    ["dark", dark],
  ]) {
    for (const [background, foreground] of [
      ["--ifm-background-color", "--ifm-font-color-base"],
      ["--ifm-background-color", "--ifm-color-emphasis-600"],
      ["--ifm-background-surface-color", "--ifm-color-emphasis-600"],
      ["--ifm-background-color", "--ifm-color-primary"],
      ["--ifm-color-primary", "--site-on-accent"],
      ["--ifm-color-primary-dark", "--site-on-accent"],
      ["--site-ink", "--site-on-ink"],
      ["--site-ink", "--site-accent-on-ink"],
    ]) {
      const a = luminance(tokens.get(background));
      const b = luminance(tokens.get(foreground));
      const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(
        contrast >= 4.5,
        `${theme}: ${foreground} on ${background} has ${contrast.toFixed(2)}:1 contrast`,
      );
    }
  }
  assert.match(
    css,
    /\.button--primary:not\(\.button--outline\)\{--ifm-button-color:var\(--site-on-accent\)\}/,
  );
  assert.ok(
    darkOverrides.has("--ifm-color-emphasis-600"),
    "dark neutral tokens must override Infima's :root[data-theme] defaults",
  );
});

test("blog excerpts have sequential headings and the archived book cover link stays named", async () => {
  // The tag listing keeps this fixture visible as newer posts enter the main list.
  const html = await readFile("build/blogs/tags/cosmosdb/index.html", "utf8");
  assert.match(html, /<h2\b[^>]*id="overview"/);
  assert.doesNotMatch(html, /<h4\b[^>]*id="overview"/);
  const bookUrl =
    redirects[
      "/2021/10/25/book-giveaway-win-a-free-copy-of-cloud-scale-analytics-with-azure-data-services"
    ];
  assert.ok(bookUrl);
  const book = await readFile(`build${bookUrl}/index.html`, "utf8");
  assert.match(
    book,
    /alt="Cloud Scale Analytics with Azure Data Services book cover"/,
  );
});
