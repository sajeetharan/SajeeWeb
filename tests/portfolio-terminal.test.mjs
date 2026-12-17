import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile("src/utils/terminal-commands.ts", "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});
const { parseTerminalCommand, readTerminalHash, terminalHash } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);

test("the prompt accepts pasted commands with mixed case and extra spacing", () => {
  assert.deepEqual(parseTerminalCommand("  ls \t PROJECTS "), {
    kind: "preview",
    command: "ls projects",
  });
  assert.deepEqual(parseTerminalCommand(" OPEN  talks "), {
    kind: "open",
    path: "/talks",
  });
  assert.equal(parseTerminalCommand("   ").kind, "empty");
});

test("open only resolves named portfolio pages, not arbitrary URLs or chained commands", () => {
  for (const command of [
    "open",
    "open /projects",
    "open https://example.com",
    "open projects; exit",
    "open constructor",
  ]) {
    assert.equal(parseTerminalCommand(command).kind, "invalid-page", command);
  }
  assert.equal(parseTerminalCommand("whoami && exit").kind, "unknown");
});

test("shared links open read-only results without running action commands", () => {
  assert.equal(terminalHash("ls projects"), "#terminal/ls%20projects");
  assert.equal(readTerminalHash(terminalHash("ls projects")), "ls projects");
  assert.equal(readTerminalHash(terminalHash()), "welcome");
  assert.equal(readTerminalHash("#featured-projects"), null);
  for (const hash of [
    "#terminal/open%20blog",
    "#terminal/share",
    "#terminal/exit",
    "#terminal/%bad",
  ]) {
    assert.equal(readTerminalHash(hash), "invalid", hash);
  }
});

test("the footer launcher is optional and its dialog stays out of Markdown exports", async () => {
  const html = await readFile("build/index.html", "utf8");
  const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0];
  assert.ok(footer);
  assert.match(
    footer,
    /<button\b[^>]*aria-controls="portfolio-terminal"[^>]*aria-expanded="false"/,
  );
  const dialog = footer.match(
    /<dialog\b[^>]*id="portfolio-terminal"[^>]*>/,
  )?.[0];
  assert.ok(dialog);
  assert.doesNotMatch(dialog, /\bopen(?:=|\s|>)/);
  const markdown = await readFile("build/index.md", "utf8");
  assert.doesNotMatch(markdown, /Explore my work from the command line/);
});
