---
title: "Agent Brain: Stop Explaining How You Work to Your AI Assistant"
Date: "2026-12-10"
slug: introducing-agent-brain
image: /img/blog/agent-brain-promo-poster.jpg
authors:
  - Sajeetharan
tags:
  - ai
  - ai-agents
  - developer-tools
utcDate: "2026-12-10T00:00:00.000Z"
description: "Why I built Agent Brain, how its reusable Markdown kit helps with repeated AI context, and how to get started using the browser wizard or npx."
---

You open a new chat with your AI assistant and ask it to fix a bug. Before it can do useful work, you start explaining the same things again.

Read the existing code first. Keep the change small. Use the project's test runner. Don't rewrite unrelated files. Tell me what you tested.

Then you switch projects or tools, and you repeat yourself.

The problem isn't always the model. Sometimes the assistant simply doesn't have the context for how you want the work done.

That is the problem I wanted to work on with **[Agent Brain](https://sajeetharan.github.io/agent-brain/)**: a reusable set of working instructions you can review, edit, and bring to your AI assistant.

<!-- truncate -->

![Agent Brain project preview](/img/blog/agent-brain-promo-poster.jpg)

## The problem: useful context gets stuck in a conversation

A good prompt often contains more than the task itself. It includes your preferences, the steps you expect, and what a finished result should look like.

For a development task, that might mean:

- Investigate the cause before changing code.
- Reuse existing helpers instead of adding another abstraction.
- Add a focused test for the bug.
- Explain anything you couldn't verify.

You can keep pasting those instructions into each conversation. But over time, you end up with different versions in different places. A useful correction from yesterday's chat may never make it into today's task.

Some tools offer their own instructions or memory features. Those are useful, but I also wanted something I could inspect as ordinary files and carry between tools.

## What I built

Agent Brain generates a small folder of Markdown files containing working preferences, a role-specific workflow, a task brief, and a quality checklist.

It is **not another AI assistant**. There is no model running inside the generator, and you don't need an API key to create a kit. You use the files with an AI tool you already have permission to use.

The project has six starting workflows: Software Engineer, Product Manager, Designer, Founder, Marketer, and Data Analyst. Each has its own steps, expected deliverable, and quality checks.

I'll focus on the Software Engineer setup here.

The idea is to separate three things that often get mixed together in one long prompt:

1. **How I work:** preferences that apply across tasks.
2. **What this task needs:** the goal, constraints, and relevant context.
3. **How I'll check the result:** evidence that the work is actually done.

The kit gives each of those a place to live.

## Choose your setup

The [Agent Brain landing page](https://sajeetharan.github.io/agent-brain/) gives you two ways to start. Both generate an editable kit.

### Option 1: use the browser UI

This is the easiest path if you just want to try it. You don't need Node.js or a terminal.

1. Open [the browser setup](https://sajeetharan.github.io/agent-brain/#wizard).
2. Choose **Software Engineer** and your approved AI tools.
3. Answer the four optional questions about how you work.
4. Preview the generated files.
5. Select **Download my kit (.zip)** and extract it into a fresh location.

You can leave the questions blank. The kit marks those defaults as provisional rather than pretending they are confirmed preferences.

The browser generates the kit without uploading your answers. You can also download the project from [GitHub](https://github.com/sajeetharan/agent-brain), extract it, and open `index.html` locally to use the wizard offline.

### Option 2: start with npx

If you're already working in a terminal, install **Node.js 22 or newer**, open a working folder, and run:

```powershell
npx agent-brain-starter init
```

`npx` downloads and runs the CLI locally. Follow the prompts to choose your profession and tools, then review and approve generation.

The CLI offers quick onboarding with four questions, an optional deeper interview with 25 questions, or profession defaults. I'd start with quick onboarding and adjust the files after trying a task.

By default, the kit goes into a folder called `my-agent-brain` inside your current directory. Use a fresh destination: the generator refuses to overwrite existing target files.

## What's inside the kit?

These are the files I'd look at first:

| File                   | What it is for                                                |
| ---------------------- | ------------------------------------------------------------- |
| `SETUP.md`             | Instructions for using the kit with your selected tools       |
| `brain/AGENTS.md`      | The operating guide and references to the other context files |
| `brain/me.md`          | Working preferences, including any provisional defaults       |
| `workflows/primary.md` | The steps for your chosen profession                          |
| `templates/brief.md`   | A reusable starting point for an individual task              |
| `evals/rubric.md`      | Checks for reviewing the result                               |
| `brain/feedback.md`    | Approved corrections you want to reuse                        |

Depending on your tool selection, the kit also includes entry files such as `.github/copilot-instructions.md`, `CLAUDE.md`, or a root `AGENTS.md`.

These help supply instructions to the assistant. They don't guarantee that every tool, version, or mode will load every referenced file.

That is why the next step matters.

## Check that your assistant can read it

Open the extracted `my-agent-brain` folder as your workspace in your approved AI tool. Review the preferences and workflow, then start a fresh assistant session with:

```text
Read brain/AGENTS.md and the files it references.
Summarize the workflow and distinguish provisional defaults from confirmed
preferences. Tell me explicitly if you cannot access any referenced file.
Do not change files yet.
```

Don't skip this check. Having a file on disk isn't the same as having it in the assistant's context.

If your chat tool cannot read local files, explicitly attach or paste the reviewed Markdown through an approved feature. Giving it a local path alone won't make the contents available.

## Try a small developer task

Start with fictional, non-sensitive code before using the kit on real work. Here is a deliberately small example:

```text
Use this kit's primary workflow and quality rubric.

Fictional bug: this function returns NaN for an empty list.

function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

Expected behavior: return null for an empty list and the arithmetic mean
for a non-empty list of finite numbers.

Explain the cause, propose the smallest fix, and provide focused tests.
Do not create a project, install packages, or take external actions.
Clearly distinguish tests you ran from tests you only proposed.
```

The function is simple on purpose. The useful check is whether the assistant follows the workflow: identifies the cause, respects the requested scope, covers the empty-list case, and reports verification honestly.

For a permitted task in an existing codebase, fill in `templates/brief.md` with the actual goal, relevant files, constraints, and acceptance criteria. Supply the reviewed kit context using your tool's supported mechanism, and keep the repository's own instructions in effect.

Then review the result with `evals/rubric.md`. Don't judge the kit only by whether the answer sounds better.

## Keep the corrections that are worth repeating

Suppose the assistant keeps suggesting a large refactor for a small fix. A reusable correction might be:

> Prefer the smallest change that fixes the cause. Propose a broader refactor separately.

Ask the assistant to draft an entry for `brain/feedback.md`, review the exact change, and approve it before saving. Keep existing entries and check for conflicting guidance.

This is a way to maintain instructions, not automatic model training. The kit doesn't learn in the background or make the model more capable.

To see whether a correction helps, compare the same task before and after the change using the same quality checks. It is also worth removing instructions that have become stale.

## A few boundaries

Local kit generation does not mean your AI assistant processes everything locally. Once you provide files to an assistant, its own data-handling settings and terms apply.

Keep secrets, customer information, confidential work, and personal data out of onboarding answers and reusable preferences. Review the whole generated folder, including `.agent-brain/config.json`, before sharing or committing it.

The official live wizard also has an optional, unchecked analytics choice. Generating a kit doesn't require opting in.

Finally, instructions aren't a security boundary or permission to act. You still need to review outputs, verify changes, and approve external actions separately.

## Give it one task

I built Agent Brain to make the setup around an AI task less repetitive. Instead of rebuilding the same context in every conversation, you have a small set of files you can understand and improve.

My suggestion is simple: generate a kit, read it, verify that your assistant loaded it, and try one small task. Keep the parts that help and edit the parts that don't.

- [Choose your setup](https://sajeetharan.github.io/agent-brain/)
- [Watch the 40-second demo](https://sajeetharan.github.io/agent-brain/assets/agent-brain-promo.mp4)
- [Explore the source or contribute](https://github.com/sajeetharan/agent-brain)
