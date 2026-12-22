import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

async function loadTypeScript(file) {
  const source = await readFile(file, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2020,
    },
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
  );
}

test("the homepage follows the introduction with the career walk before the selected work", async () => {
  const html = await readFile("build/index.html", "utf8");
  const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
  assert.ok(main);
  for (const [url, label] of [["/mentored", "Talk through a question"]]) {
    assert.ok(main.includes(`href="${url}"`));
    assert.ok(main.includes(label));
  }
  assert.match(main, /Hi, I&#x27;m Sajee\./);
  assert.doesNotMatch(main, /data-developer-desk|data-character-pose/);
  assert.doesNotMatch(main, /Nine moods, one developer|data-portrait-/);
  assert.match(main, /data-mentoring-source="homepage"/);
  assert.match(html, /id="work"[^>]*href="\/projects"/);
  assert.match(main, /Selected projects/);
  assert.match(main, /href="#featured-projects"/);
  const introduction = main
    .match(/<h1\b[\s\S]*?<\/header>/)?.[0]
    ?.split(/<\/header>/)[0];
  assert.ok(introduction);
  const actions = introduction.match(
    /<nav\b[^>]*aria-label="Browse my work"[^>]*>([\s\S]*?)<\/nav>/,
  )?.[1];
  assert.ok(actions, "work navigation must sit beside the introduction");
  for (const [url, label] of [
    ["#featured-projects", "View projects"],
    ["/blogs", "Read articles"],
  ]) {
    assert.match(actions, new RegExp(`<a\\b[^>]*href="${url}"[^>]*>${label}`));
  }
  assert.equal((actions.match(/<a\b/g) ?? []).length, 2);
  assert.match(main, /id="mentoring-title">Happy to help<\/h2>/);
  assert.doesNotMatch(html, />Get Mentored</);
  assert.doesNotMatch(introduction, /Microsoft MVP|Google Developer Expert/);
  assert.match(main, /<h2\b[^>]*id="featured-projects"/);
  assert.ok(
    main.indexOf("</header>") < main.indexOf('data-career-walk="true"') &&
      main.indexOf('data-career-walk="true"') <
        main.indexOf('id="featured-projects"') &&
      main.indexOf('id="featured-projects"') <
        main.indexOf('id="writing-title"'),
    "the career walk must follow the hero and precede projects, then writing",
  );
  assert.ok(
    main.indexOf('aria-label="Browse my work"') <
      main.indexOf('aria-label="Social profiles"'),
  );
  assert.match(main, /href="\/career">Professional background/);
  const walk = main.match(
    /<section\b[^>]*data-career-walk="true"[^>]*>[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(walk);
  assert.match(
    walk,
    /A cutout photo of Sajeetharan moves along a 2011 to 2026 career path in a running animation/,
  );
  assert.match(walk, /href="\/contributions">Explore the full Stack Overflow/);
  assert.doesNotMatch(walk, /href="#activity-title"/);
  const hero = main.match(/<header\b[^>]*id="about"[\s\S]*?<\/header>/)?.[0];
  assert.ok(hero);
  assert.doesNotMatch(hero, /wearedevelopers-india-2026-on-stage\.jpg/);
  const writingSection = main.match(
    /<section\b[^>]*aria-labelledby="writing-title"[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(writingSection);
  assert.match(writingSection, /wearedevelopers-india-2026-on-stage\.jpg/);
  assert.doesNotMatch(main, /data-line-portrait|data-drawing-path/);
  assert.doesNotMatch(main, /&amp;nearr;|&nearr;/);
  assert.doesNotMatch(html, /id="collaborate"/);
});

test("homepage prioritizes technical evidence and selected content, not rotating testimonials", async () => {
  const html = await readFile("build/index.html", "utf8");
  const { projects } = JSON.parse(
    await readFile("static/profile.json", "utf8"),
  );
  assert.doesNotMatch(html, /src="\[object Object\]"/);
  const cards = [
    ...html.matchAll(
      /<article\b[^>]*data-portfolio-project="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g,
    ),
  ];
  assert.equal(cards.length, 3);
  for (const [, id, card] of cards) {
    const project = projects.find((project) => project.id === id);
    assert.ok(project);
    assert.match(card, /<dt>My contribution<\/dt>/);
    assert.match(card, /<dt>What shipped<\/dt>/);
    assert.ok(card.includes(project.contribution));
    assert.ok(card.includes(project.outcome));
    assert.match(card, /A design decision/);
    assert.match(card, /<figure\b/);
    assert.match(card, /data-portfolio-action="source"/);
    if (id !== "cosmos-mcp-toolkit")
      assert.match(card, /data-portfolio-action="guide"/);
  }
  assert.match(html, /href="#project-devglobe"/);
  assert.match(cards[0][0], /id="project-devglobe"/);
  assert.match(cards[0][2], /data-portfolio-action="demo"/);
  const writing = [
    ...html.matchAll(
      /<article\b[^>]*data-selected-writing="true"[^>]*>([\s\S]*?)<\/article>/g,
    ),
  ];
  assert.equal(writing.length, 3);
  for (const [, article] of writing) {
    const href = article.match(/href="(\/blogs\/[^"]+)"/)?.[1];
    assert.ok(href);
    assert.match(article, /<time datetime="\d{4}-\d{2}-\d{2}">/);
    const destination = await readFile(`build${href}/index.html`, "utf8");
    assert.match(destination, /<h1\b/);
  }
  assert.match(
    html,
    /href="https:\/\/www\.wearedevelopers\.com\/videos\/100652-teaching-ai-coding-agents-to-build-it-right-the-first-time"/,
  );
  assert.doesNotMatch(html, /data-desk-reviews|Office section shortcuts/);
});

test("the introduction features Cosmos DB Agent Kit with its source and shipped skills", async () => {
  const html = await readFile("build/index.html", "utf8");
  const hero = html.match(/<header\b[^>]*id="about"[\s\S]*?<\/header>/)?.[0];
  assert.ok(hero);
  const proof = hero.match(
    /<div\b[^>]*data-intro-project="cosmosdb-agent-kit"[^>]*>([\s\S]*?)<\/div>/,
  )?.[1];
  assert.ok(
    proof,
    "a shipped example must be in the introduction, not below it",
  );
  assert.match(proof, /Azure Cosmos DB Agent Kit/);
  assert.match(
    proof,
    /<img\b[^>]*src="\/img\/cosmosdb-agent-kit\.jpg"[^>]*alt=""/,
  );
  assert.match(
    proof,
    /45\+ performance optimization rules across 8 categories/,
  );
  assert.match(
    proof,
    /href="https:\/\/github\.com\/AzureCosmosDB\/cosmosdb-agent-kit"/,
  );
  assert.match(proof, /data-portfolio-action="source"/);
  assert.doesNotMatch(proof, /Cosmos Agent Starter/);
  const projects = await readFile("build/projects/index.html", "utf8");
  assert.match(projects, /data-portfolio-project="cosmosdb-agent-kit"/);
});

test("Cosmos Agent Starter uses bundled artwork instead of an external thumbnail", async () => {
  const html = await readFile("build/projects/index.html", "utf8");
  assert.doesNotMatch(html, /opengraph\.githubassets\.com/);
  const card = html.match(
    /<div\b[^>]*class="card__image[^"]*"[^>]*>[\s\S]*?<h2\b[^>]*>Cosmos Agent Starter<\/h2>/,
  )?.[0];
  assert.ok(card);
  const assets = [
    ...card.matchAll(
      /(?:src|srcset)="([^"]*build-ai-agent-cosmos-db-og[^"]*)"/g,
    ),
  ].flatMap(([, value]) =>
    value.split(",").map((entry) => entry.trim().split(" ")[0]),
  );
  assert.ok(
    assets.length > 0,
    "the first card must contain the bundled agent artwork",
  );
  for (const asset of new Set(assets)) {
    assert.ok(asset.startsWith("/assets/"), "thumbnail must be served locally");
    const image = await readFile(`build${asset}`);
    assert.ok(image.length > 0, "bundled thumbnail must exist");
  }
});

test("featured project evidence is shared and crawlable with explicit source actions", async () => {
  const { projects: featuredProjects } = JSON.parse(
    await readFile("static/profile.json", "utf8"),
  );
  assert.equal(featuredProjects.length, 3);
  assert.equal(new Set(featuredProjects.map((project) => project.id)).size, 3);
  for (const file of [
    "build/index.html",
    "build/career/index.html",
    "build/projects/index.html",
  ]) {
    const html = await readFile(file, "utf8");
    for (const project of featuredProjects) {
      assert.ok(html.includes(project.title), `${file}: ${project.title}`);
      assert.ok(html.includes(`href="${project.url}"`));
      assert.ok(html.includes(`data-portfolio-project="${project.id}"`));
    }
  }
  const career = await readFile("build/career/index.html", "utf8");
  for (const project of featuredProjects)
    assert.ok(career.includes(project.outcome));
  assert.match(career, /data-portfolio-action="source"/);
});

test("career and contact provide direct recruiter and collaboration journeys without AI", async () => {
  const career = await readFile("build/career/index.html", "utf8");
  for (const text of [
    "Engineering depth. Product leadership.",
    "Selected shipped work",
    "Professional experience",
    "Start a conversation",
  ]) {
    assert.ok(career.includes(text));
  }
  assert.match(career, /href="\/contact#recruiters"/);
  assert.doesNotMatch(career, /id="hire-me-question"/);
  const contact = await readFile("build/contact/index.html", "utf8");
  for (const [id, audience] of [
    ["recruiters", "recruiter"],
    ["collaboration", "collaborator"],
    ["speaking", "speaking"],
  ]) {
    assert.ok(contact.includes(`id="${id}"`));
    assert.match(
      contact,
      new RegExp(
        `<a\\b[^>]*href="mailto:[^"]+"[^>]*data-portfolio-contact="${audience}"`,
      ),
    );
  }
  assert.match(contact, /nothing is sent automatically/);
  assert.match(contact, /copy the address above/);
});

test("portfolio analytics are safe in SSR and when analytics is missing", async () => {
  const { trackPortfolioEvent, trackPortfolioClick } = await loadTypeScript(
    "src/utils/portfolio-analytics.ts",
  );
  assert.doesNotThrow(() => trackPortfolioEvent({ name: "career_view" }));
  assert.doesNotThrow(() => trackPortfolioEvent({ name: "mentoring_view" }));
  globalThis.window = {};
  try {
    assert.doesNotThrow(() => trackPortfolioEvent({ name: "career_view" }));
    assert.doesNotThrow(() => trackPortfolioEvent({ name: "mentoring_view" }));
    assert.doesNotThrow(() =>
      trackPortfolioClick({
        mentoringSource: "mentoring",
        mentoringAction: "discovery",
      }),
    );
    assert.doesNotThrow(() =>
      trackPortfolioClick({
        portfolioProject: "devglobe",
        portfolioAction: "source",
      }),
    );
  } finally {
    delete globalThis.window;
  }
});

test("mentoring landing page leads with a free call, approved proof, and actionable services", async () => {
  const html = await readFile("build/mentored/index.html", "utf8");
  const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  assert.ok(main);
  assert.match(main, /<h1>Happy to help\.<\/h1>/);
  assert.match(main, /Questions about moving from engineering/);
  const freeCall = main.indexOf("Book a free 15-minute discovery call");
  const testimonials = main.indexOf('id="mentoring-testimonials-title"');
  const services = main.indexOf('id="mentoring-services-title"');
  assert.ok(
    freeCall >= 0 && freeCall < testimonials && testimonials < services,
  );
  assert.equal((main.match(/<figure\b/g) ?? []).length, 2);
  for (const quote of [
    "He shared valuable insights about transitioning into Product Management",
    "I left the session motivated, with concrete steps to take forward",
  ]) {
    assert.ok(main.includes(quote));
  }
  assert.match(main, /Read the original reviews on Topmate/);
  assert.match(
    main,
    /For engineers considering a move into Product Management/,
  );
  assert.match(main, /For candidates with an upcoming PM interview/);
  assert.match(main, /not guaranteed jobs/);
  assert.doesNotMatch(main, /5\/5|eight ratings|<iframe\b/);
  const markdown = await readFile("build/mentored/index.md", "utf8");
  assert.match(markdown, /concrete steps to take forward/);
});

test("mentoring promotions appear only on opted-in full posts, including product-building articles", async () => {
  const awards = await readFile("build/awards/index.html", "utf8");
  assert.match(
    awards,
    /<a\b(?=[^>]*href="\/mentored")(?=[^>]*data-mentoring-source="awards")[^>]*>/,
  );
  for (const file of [
    "build/blogs/2017/03/18/2017/03/microsoft-a-big-thank-you/index.html",
    "build/blogs/2020/01/01/2020/01/a-review-of-2019/index.html",
    "build/blogs/why-product-managers-matter-in-the-ai-era/index.html",
    "build/blogs/building-devglobe-with-azure-cosmos-db/index.html",
  ]) {
    const html = await readFile(file, "utf8");
    assert.equal(
      (html.match(/data-mentoring-promotion="true"/g) ?? []).length,
      1,
    );
    assert.match(html, /href="\/mentored"/);
    assert.match(html, /Book a free discovery call/);
    assert.match(html, /href="\/engineer-to-pm-checklist"/);
    assert.match(html, /data-mentoring-action="checklist"/);
    assert.match(html, /data-mentoring-source="article"/);
  }
  for (const file of [
    "build/blogs/index.html",
    "build/blogs/angular-exception-handling-mechanism/index.html",
  ]) {
    const html = await readFile(file, "utf8");
    assert.doesNotMatch(html, /data-mentoring-promotion="true"/);
  }
});

test("mentoring analytics uses fixed placement and action labels without booking claims", async () => {
  const { trackPortfolioClick, trackPortfolioEvent } = await loadTypeScript(
    "src/utils/portfolio-analytics.ts",
  );
  const calls = [];
  globalThis.window = { gtag: (...args) => calls.push(args) };
  try {
    trackPortfolioEvent({ name: "mentoring_view" });
    for (const source of [
      "homepage",
      "awards",
      "article",
      "mentoring",
      "checklist",
    ]) {
      for (const action of [
        "explore",
        "discovery",
        "mentorship",
        "interview",
        "pathway",
        "question",
        "checklist",
      ]) {
        trackPortfolioClick({
          mentoringSource: source,
          mentoringAction: action,
          href: "https://topmate.io/private",
          textContent: "private-text",
        });
      }
    }
    trackPortfolioClick({
      mentoringSource: "private",
      mentoringAction: "discovery",
    });
    trackPortfolioClick({
      mentoringSource: "mentoring",
      mentoringAction: "payment",
    });
    assert.equal(calls.length, 36);
    assert.deepEqual(calls[0], [
      "event",
      "mentoring_view",
      { transport_type: "beacon" },
    ]);
    assert.deepEqual(calls[2], [
      "event",
      "mentoring_click",
      { source: "homepage", action: "discovery", transport_type: "beacon" },
    ]);
    assert.doesNotMatch(JSON.stringify(calls), /private|payment|topmate/);
  } finally {
    delete globalThis.window;
  }
  const privacy = await readFile("build/privacy/index.md", "utf8");
  assert.match(privacy, /not completed Topmate bookings/);
});

test("free PM checklist is crawlable, printable, and linked from mentoring without collecting answers", async () => {
  const html = await readFile(
    "build/engineer-to-pm-checklist/index.html",
    "utf8",
  );
  const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  assert.ok(main);
  assert.match(main, /PM readiness checklist/);
  assert.match(main, /No email signup/);
  assert.match(main, /not a hiring assessment or a readiness score/);
  assert.match(main, /reset on reload/);
  assert.match(main, /Print or save as PDF/);
  assert.equal((main.match(/type="checkbox"/g) ?? []).length, 10);
  assert.equal((main.match(/<label\b/g) ?? []).length, 10);
  for (const input of main.matchAll(/<input\b[^>]*id="([^"]+)"[^>]*>/g)) {
    assert.ok(main.includes(`for="${input[1]}"`));
  }
  assert.match(
    main,
    /<a\b(?=[^>]*href="https:\/\/topmate.io\/sajeetharan\/2235628")(?=[^>]*data-mentoring-source="checklist")(?=[^>]*data-mentoring-action="discovery")[^>]*>/,
  );
  assert.doesNotMatch(main, /<form\b|type="email"|<iframe\b/);
  const mentoring = await readFile("build/mentored/index.html", "utf8");
  assert.match(
    mentoring,
    /<a\b(?=[^>]*href="\/engineer-to-pm-checklist")(?=[^>]*data-mentoring-source="mentoring")(?=[^>]*data-mentoring-action="checklist")[^>]*>/,
  );
  const markdown = await readFile(
    "build/engineer-to-pm-checklist/index.md",
    "utf8",
  );
  for (const text of [
    "Know why you want the role",
    "Start with a customer problem",
    "Practice product trade-offs",
    "Translate engineering experience into evidence",
    "Choose a practical next step",
    "Turn one gap into a plan",
  ]) {
    assert.ok(markdown.includes(text), text);
  }
  const privacy = await readFile("build/privacy/index.md", "utf8");
  assert.match(privacy, /does not save or transmit your checkbox selections/);
});

test("portfolio events send fixed action metadata, never URLs, drafts, or text", async () => {
  const { trackPortfolioEvent, trackPortfolioClick } = await loadTypeScript(
    "src/utils/portfolio-analytics.ts",
  );
  const calls = [];
  globalThis.window = { gtag: (...args) => calls.push(args) };
  try {
    trackPortfolioEvent({ name: "career_view" });
    for (const action of ["source", "demo", "guide"]) {
      trackPortfolioClick({
        portfolioProject: "devglobe",
        portfolioAction: action,
        href: "mailto:private@example.test?body=private-message",
        textContent: "private-message",
      });
    }
    for (const audience of ["recruiter", "collaborator", "speaking"]) {
      trackPortfolioClick({
        portfolioContact: audience,
        subject: "private-subject",
      });
    }
    trackPortfolioClick({});
    trackPortfolioClick({ portfolioContact: "unknown" });
    trackPortfolioClick({
      portfolioProject: "devglobe",
      portfolioAction: "other",
    });
    assert.equal(calls.length, 7);
    assert.deepEqual(calls[0], [
      "event",
      "career_view",
      { transport_type: "beacon" },
    ]);
    assert.deepEqual(calls[1], [
      "event",
      "project_click",
      { project_id: "devglobe", action: "source", transport_type: "beacon" },
    ]);
    assert.deepEqual(calls[4], [
      "event",
      "contact_click",
      { audience: "recruiter", transport_type: "beacon" },
    ]);
    assert.doesNotMatch(JSON.stringify(calls), /private|mailto|example\.test/);
  } finally {
    delete globalThis.window;
  }
});

test("privacy documents intent events without claiming confirmed enquiries", async () => {
  const privacy = await readFile("build/privacy/index.md", "utf8");
  assert.match(privacy, /career-page views/);
  assert.match(privacy, /does not confirm that an enquiry was sent/);
  assert.match(privacy, /not email addresses/);
});
