---
title: "Beyond Page Views: My Experiment with Agent-First Docs, MCP, and Skills"
Date: "2026-12-03"
slug: beyond-page-views-agent-first-docs-mcp-and-skills
image: /img/blog/agent-first-docs-cover.webp
authors:
  - Sajeetharan
tags:
  - ai
  - ai-agents
  - mcp
  - agent-skills
  - documentation
  - developer-tools
utcDate: "2026-12-03T00:00:00.000Z"
description: "How llms.txt, Copy as Markdown, and ready-to-use prompts help connect documentation to AI workflows, with lessons from Mintlify, Cloudflare, and Microsoft Learn."
---

Good documentation shouldn't stop being useful when a developer switches from the browser to an AI assistant.

That is the idea behind my experiment with agent-first docs. The improvements span two sets of developer documentation, covering agent workflows, Model Context Protocol (MCP), skills, and discovery through `llms.txt`. I'm keeping the product names out because the approach matters more than the products.

I started by asking whether this would bring more visits. But the more useful question is what happens next: **can a developer get the right documentation into an assistant and turn it into a working result?**

Three pieces deserve more attention: `llms.txt`, Copy as Markdown, and ready-to-use prompts inside documentation.

<!-- truncate -->

![A developer, documentation, and an AI assistant connected through navigation, Markdown, and prompts](/img/blog/agent-first-docs-cover.webp)

## `llms.txt` gives the assistant a map

An assistant can read a documentation page and still struggle to find the next one.

Perhaps the answer needs an authentication guide, a setup tutorial, and a reference page. Without a useful index, the assistant may guess URLs or spend several requests finding its way around.

The [`llms.txt` proposal](https://llmstxt.org/) addresses that navigation problem with a Markdown entry point: a short introduction and links to relevant content. Think of it as a map, not a replacement for the documentation.

There is useful evidence behind this. In its [Docs URL Benchmark](https://www.mintlify.com/blog/llms-txt-agent-benchmark), Mintlify compared four documentation formats across 2,400 agent runs on 20 Mintlify-hosted sites. It reported an average of **2.23 failed page requests per task with HTML, compared with 0.11 for Markdown pages linking to `llms.txt`**.

Answer accuracy remained in the mid-to-high 90s across formats. The benefit was reaching the information more efficiently, not suddenly making every answer more correct.

That distinction makes the case more convincing to me. This is a vendor-run benchmark, not a result from my rollout or proof of a traffic lift. But it gives a concrete reason to provide a map instead of expecting agents to guess.

My takeaway: keep the index focused, link to it from the Markdown pages, and make sure its destinations work. If an assistant doesn't discover it automatically, include the URL in the prompt.

## Copy as Markdown makes the handoff easier

Not every developer starts inside an agent. Sometimes you find the right page yourself and want to ask an assistant to adapt it to your project.

That handoff should be simple.

A **Copy as Markdown** action can provide the article's headings, instructions, links, and code blocks without asking someone to select around navigation menus and page furniture. A directly accessible Markdown URL gives agents another way to retrieve the same content.

![A documentation page copied into a clean document for an AI assistant, retaining its heading, warning, and code block without the navigation sidebar](/img/blog/agent-first-docs-copy-markdown.webp)

[Cloudflare's AI consumability guide](https://developers.cloudflare.com/style-guide/how-we-docs/ai-consumability/) documents both approaches: a page action for copying Markdown and machine-readable versions of individual pages. For one Workers getting-started page, Cloudflare reports 15,229 tokens for HTML versus 2,110 for Markdown.

That is a specific example, not a universal saving. It does show why the format matters: less presentation markup competing with the instructions.

There is an important detail here. A clean export must preserve meaning, not just remove HTML. If a guide has tabs for different platforms, the copied content still needs to associate each command with the right platform. Warnings, prerequisites, and code examples need to survive too.

For me, the test isn't whether the button copies something. It is whether the copied content gives the assistant enough context to help without losing an important condition.

## A prompt in the docs turns reading into a next step

Even with the right page, a developer still has to decide what to ask.

"Help me set this up" leaves a lot open. Which environment? What is already installed? Should the assistant explain, edit files, or run commands?

A task-specific prompt can carry those expectations across. [Mintlify's Prompt component](https://www.mintlify.com/docs/components/prompt) is an example of this pattern: documentation authors can provide prompts that readers copy or open directly in Cursor.

Here is the kind of starter prompt I'd put beside a setup guide. Replace the bracketed values before using it:

```text
Help me complete [task] using this documentation: [documentation URL].

My environment is [OS, language, framework, and version].
Read the guide and its prerequisites before proposing changes.
Ask for any missing configuration; don't invent values.
Never ask me to paste secrets into chat.
Explain required permissions and ask before changing external resources.
Use the documented steps and finish with the guide's verification check.
Link to the documentation you used.
```

This isn't a magic prompt or a guarantee of success. It is a clearer starting point: the task, source, constraints, and expected finish line travel together.

I would maintain these prompts alongside the examples. If the setup process changes but the prompt doesn't, the docs now have two conflicting sets of instructions.

## MCP and skills keep the guidance close to the work

These pieces have different jobs:

- **`llms.txt`** helps an assistant locate relevant pages.
- **Markdown and copy actions** make the content easier to bring into its context.
- **Prompts** explain the task and how to approach it.
- **MCP** can connect the assistant to documentation search or other tools, depending on the server.
- **Skills** provide reusable task guidance, including when and how to use those tools.

[Microsoft Learn's MCP getting-started guide](https://learn.microsoft.com/en-us/training/support/mcp-get-started) illustrates why the last two matter together. It covers connecting the server, using it, and setting instructions when the assistant doesn't use the documentation tools as expected. It also describes a plugin combining the Learn MCP server with agent skills.

Making a tool available and helping an assistant use it appropriately are different problems. Good documentation needs to cover both, including permissions and a way to verify the first successful operation.

## The workflow is the real test

![Conceptual journey from an llms.txt navigation map through Markdown, a prompt, MCP tools, and reusable skills to a completed task](/img/blog/agent-first-docs-workflow.webp)

_Complementary parts of an agent-friendly workflow, not a required execution order. Illustrations are AI-generated._

The experience I want is straightforward:

1. A developer starts with a task.
2. The assistant finds the right guidance through the index, a direct link, or documentation search.
3. The developer can hand over a clean Markdown page and a relevant starter prompt.
4. The assistant follows the prerequisites, uses any required tools with appropriate approval, and checks the result.

To test the benefit locally, I'd run the same representative tasks with and without these aids, keeping the assistant version, environment, and task instructions consistent. I'd check whether it reached the right page, avoided broken links, preserved important warnings, and completed the documented verification.

That would test my implementation rather than borrowing someone else's benchmark as proof.

I don't yet have a verified traffic-lift result from my rollout. But traffic isn't the only useful outcome: a developer who completes a task with the right documentation may never open another browser page.

## My takeaway

The strongest case for agent-first documentation isn't that a text file will magically increase visits.

It is that we can remove avoidable friction between finding instructions and using them.

`llms.txt` provides the map. Markdown provides portable context. A well-written prompt provides a starting action. MCP and skills can bring the relevant tools and guidance into the workflow.

There is published evidence for more efficient retrieval, and practical examples of documentation platforms supporting the handoff. The next step is to verify the whole journey on our own docs.

That is the direction I want to keep building toward: **documentation that helps developers finish the task, wherever they choose to work.**

## Further reading

- [The `llms.txt` proposal](https://llmstxt.org/) - the purpose and structure of an agent-friendly documentation index.
- [Mintlify: Docs URL Benchmark](https://www.mintlify.com/blog/llms-txt-agent-benchmark) - a comparison of agent navigation across documentation formats.
- [Cloudflare: AI consumability](https://developers.cloudflare.com/style-guide/how-we-docs/ai-consumability/) - Markdown exports, copy actions, and preserving content structure.
- [Mintlify: Prompt component](https://www.mintlify.com/docs/components/prompt) - embedding reusable prompts in documentation.
- [Microsoft Learn: Get started with the MCP Server](https://learn.microsoft.com/en-us/training/support/mcp-get-started) - connecting documentation tools and guiding their use.
