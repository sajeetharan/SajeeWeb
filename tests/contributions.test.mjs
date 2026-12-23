import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the career story starts at the first role and uses the public profile's chronology", async () => {
  const html = (
    await readFile("build/contributions/index.html", "utf8")
  ).replaceAll("<!-- -->", "");
  const story = html.match(
    /<section\b[^>]*aria-labelledby="career-story"[^>]*>([\s\S]*?)<\/section>/,
  )?.[1];
  assert.ok(story);
  const { careerHistory } = JSON.parse(
    await readFile("static/profile.json", "utf8"),
  );
  const careerStops = story.match(
    /<ol\b[^>]*aria-label="Career milestones"[^>]*>([\s\S]*?)<\/ol>/,
  )?.[1];
  assert.ok(careerStops);
  assert.deepEqual(
    [...careerStops.matchAll(/<button\b[^>]*aria-label="([^"]+)"/g)].map(
      ([, label]) => label,
    ),
    [
      ...careerHistory
        .reverse()
        .map(
          ({ period, company, role }) =>
            `${period.split(" - ")[0]}: ${company}, ${role}`,
        ),
      "2026: AI era, Building with AI",
    ],
  );
  assert.match(
    story,
    /aria-label="2011: DuoSoftware, Software Engineer" aria-current="step"/,
  );
  assert.match(
    story,
    /role="img" aria-label="A cutout photo of Sajeetharan moves along a 2011 to 2026 career path in a running animation/,
  );
  assert.match(story, />Play timeline<\/button>/);
  assert.match(story, /Illustrative setup: Tower desktop with a CRT monitor/);
  assert.deepEqual(
    [...story.matchAll(/<li data-kind="([^"]+)"/g)].map(([, kind]) => kind),
    ["answer", "build"],
  );
  assert.doesNotMatch(story, /new questions sitewide|purple.*tower/i);
  assert.match(
    story,
    /<dt>Stack Overflow answers<\/dt><dd>Not yet on platform<\/dd>/,
  );
  assert.match(story, /href="#activity-title"[^>]*>Explore 2011 in the charts/);
  assert.match(html, /href="\/contact#recruiters"[^>]*>Discuss a role/);
});

test("the career timeline animates the transparent run-cycle sprite sheet", async () => {
  const image = await readFile("static/img/career-walk-run.webp");
  assert.equal(image.toString("ascii", 0, 4), "RIFF");
  assert.equal(image.toString("ascii", 8, 12), "WEBP");
  const source = await readFile("src/components/careerWalkScene.ts", "utf8");
  assert.match(source, /new THREE\.Sprite\(personMaterial\)/);
  assert.match(source, /texture\.repeat\.set\(1 \/ runFrames, 1\)/);
  const component = await readFile(
    "src/components/ContributionCareerWalk.tsx",
    "utf8",
  );
  assert.match(component, /career-walk-run\.webp/);
});

test("the walk exposes award and recognition stops in the year they began on both pages", async () => {
  for (const path of ["build/index.html", "build/contributions/index.html"]) {
    const html = await readFile(path, "utf8");
    const awardStops = html.match(
      /<ol\b[^>]*aria-label="Award years"[^>]*>([\s\S]*?)<\/ol>/,
    )?.[1];
    assert.ok(awardStops, `missing award stops in ${path}`);
    assert.deepEqual(
      [...awardStops.matchAll(/<button\b[^>]*aria-label="([^"]+)"/g)].map(
        ([, label]) => label,
      ),
      [
        "2012: Stack Overflow Top Contributor",
        "2015: Google Developer Expert",
        "2017: Microsoft Most Valuable Professional",
        "2018: 99X Technology Leadership Award",
        "2020: Most Outstanding Educator in Technology",
        "2021: Microsoft Global Hackathon 2021 Challenge Winner",
        "2026: Microsoft Global Hackathon 2026 - 1st Place Executive Challenge Winner",
      ],
    );
    assert.match(html, /href="\/awards">Awards &amp; recognition<\/a>/);
  }
});

test("the contribution timeline renders all 17 years and distinguishes missing data from zero", async () => {
  const html = (
    await readFile("build/contributions/index.html", "utf8")
  ).replaceAll("<!-- -->", "");
  assert.match(html, /<h1>From answering/);
  const select = html.match(/<select\b[^>]*>([\s\S]*?)<\/select>/)?.[1];
  assert.ok(select);
  assert.deepEqual(
    [...select.matchAll(/<option value="(\d{4})"/g)].map(([, year]) =>
      Number(year),
    ),
    Array.from({ length: 17 }, (_, index) => 2010 + index),
  );
  assert.match(select, /selected="">2026 YTD/);

  const table = html.match(/<table>([\s\S]*?)<\/table>/)?.[1];
  assert.ok(table);
  assert.match(table, /2026 through December 17, 2026/);
  assert.match(
    table,
    /<th scope="row">2010<\/th><td>Not yet on platform<\/td><td>Not yet on platform<\/td><td>688,353<\/td>/,
  );
  assert.match(
    table,
    /<th scope="row">2017<\/th><td>1,874<\/td><td>189<\/td><td>2,099,263<\/td>/,
  );
  assert.match(
    table,
    /<th scope="row">2026 YTD<\/th><td>0<\/td><td>1,877<\/td><td>20,731<\/td>/,
  );
});
