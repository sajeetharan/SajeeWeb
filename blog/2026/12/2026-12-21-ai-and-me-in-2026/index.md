---
title: "My 2026 AI Year-in-Review"
Date: "2026-12-21"
image: /img/blog/ai-and-me-2026-year-in-review.png
slug: ai-and-me-in-2026
authors:
  - Sajeetharan
tags:
  - ai
  - ai-agents
  - developer-tools
  - product-management
utcDate: "2026-12-21T00:00:00.000Z"
description: "A technical year-in-review on building AI developer experiences: agent skills, evaluations, MCP boundaries, database access, and lessons from real demos."
---

2026 was the year I stopped thinking of AI as a box I send questions to and started thinking about the system around it. The model matters, but so do the context it receives, the tools it can call, the permissions behind those tools, and how we check its work.

<!-- truncate -->

![My 2026 AI year-in-review infographic with yearly metrics, talk images, and an AI workflow diagram.](/img/blog/ai-and-me-2026-year-in-review.png)

## From expertise to agent skills

Early in the year, I started packaging Angular-specific performance guidance as skills coding agents could use in a developer's workflow. I later applied the same approach to database guidance. The temptation was to write down everything: query patterns, data modeling, indexing, SDK details, and every edge case we'd seen. One skill grew past 2,000 lines.

Once we evaluated the guidance against the same tasks with and without it, the answer was less comfortable than "more context makes the model better." Some guidance made no measurable difference; some made results worse by pulling attention away from what mattered. The useful cases were the ones where the model lacked domain-specific knowledge or had to combine several rules. We cut the core to roughly 400 lines and moved detail into references that load when needed. Splitting files only helps if it means the agent actually reads less for each task.

The evaluation loop changed how I think about "better." I want to compare the same representative tasks across versions and models, grade the result against the actual requirement, and count regressions as carefully as new successes. A skill that solves a few more tasks but breaks ones the bare model already handled may be a net loss. Descriptions matter too: they stay in context even when a skill isn't selected, so vague descriptions can steer the model in unrelated tasks. I wrote more about those [skill experiments and regressions](/blogs/building-skills-for-ai-coding-agents).

## Tools need boundaries, not just instructions

Working with MCP made the difference between a tool and a permission boundary very concrete. A generic database query tool gives an agent broad flexibility, but also makes it responsible for choosing what it should be allowed to see and do. A safer contract exposes purpose-built actions: bounded search over public information is a read operation; requesting an introduction is a separate, authenticated workflow. The application stores the request and enforces whether the person accepts or declines before private information is shared.

That distinction cannot live only in a system prompt. Prompts can guide a model, but authorization belongs in code and consent belongs in application state. I carried this idea into sessions in Bangkok, Bengaluru, and Chennai, where the technical discussion kept returning to the same question: what does an agent actually need access to for this task, and where must the system say no? [The conference write-up](/blogs/global-ai-conference-chennai-bengaluru-2026) goes deeper into those boundaries.

Developer discovery raised a related retrieval problem. Exact text search works well for names, technologies, and locations; semantic search helps when someone describes expertise in different words than a profile uses. Combining both can improve recall, but only if the result set stays bounded and each match comes with evidence. For live presence, an opt-in heartbeat with a short expiry is a better fit than treating "online" as permanent profile data. Search, durable profile information, and temporary presence have different access patterns, so they shouldn't all be one unbounded query.

## Correct output is not the whole test

I also started looking more closely at the code agents generate. Suppose an agent needs to retrieve one database item. A query can return the right result and pass a happy-path test. But if the item ID and partition key are already known, a point read is the more appropriate operation. Correct data is one check; correct access pattern and request-unit cost are two more. In production, the extra query work accumulates.

For generated agent applications, I looked at memory the same way: not as invisible text appended to a prompt, but as data with tenant, user, thread, retention, and provenance fields. A retrieval should be inspectable: which record was selected, under whose identity, with which embedding version? Changing the user should return no one else's memories. That small test verifies the boundary across authentication, partitioning, storage, and retrieval—not just whether the chat answer sounds plausible.

In the coding-agent talk I used this distinction to make a broader point: tests can pass while the implementation is still wrong. If the model misunderstands the requirement, it can write a test that repeats the same misunderstanding. Acceptance criteria need to check the behavior we care about, including operation choice, permissions, and cost—not only whether the demo returned an answer.

## Taking the work to developers

I shared different parts of this work throughout the year. At FOSSASIA in Bangkok, I demonstrated an MCP workflow for database operations. In September, I spoke in Bengaluru about MCP trust and consent, then in Chennai about building an agent-first database experience. In July, I walked through the work on the Azure Developers Show with Scott Hanselman; in November, I spoke in Bengaluru about making coding agents follow engineering practices the first time. Explaining the designs to different audiences helped reveal which parts were obvious to me only because I had been working on them.

Our team's expert-networking prototype also took first place in the Microsoft Global Hackathon Executive Challenge. The challenge was to help people find colleagues with relevant expertise. That recognition was a highlight, but the technical question stayed the same as in my other prototypes: what evidence makes a recommendation useful, and what should the system do when it isn't confident enough to make one?

## Context is also a product decision

I spent time making documentation easier for both people and agents to use. A focused Markdown index can help an assistant move from a setup guide to the right reference page, but only if it can discover the index. Supplying the URL tests the quality of the index; it does not test discovery. Those are separate parts of the workflow.

When I compared documentation before and after a refresh, a group of focused guides went from 54 to 381 page views across equal 28-day periods. Page views with a copy interaction rose from 2 to 32, but that started from a small base, and copy interactions across all pages actually fell. That was encouraging, but it still didn't tell me whether the copied material worked in an agent or helped someone finish a task. I had to be precise about what the measurement showed and what it could not show. The same discipline applies to model evaluations: a visible signal is useful, but it is not automatically the outcome we care about.

## The models I actually used

I mostly used the GPT Sol models for work that took more than a few turns: tracing a bug across several files, building a prototype, or getting a conference demo ready. Late in the year, GPT-6.1 Sol became the one I reached for first on those tasks. What mattered to me was that I could try an approach, back out of it, and keep working without having to explain the problem from scratch.

I used Claude Sonnet and Opus more often as reviewers. I'd bring a draft or a plan and ask, "What am I missing?" A second opinion was most useful when it challenged an assumption, not when it just rewrote what I already had. For small edits, I used lighter models. There's no point waiting for a big model to rename a variable. Of course, I'd switch to a bigger model for one hard problem and then forget to switch back for the next ten easy ones.

## What Copilot Fusion changed for me

[GitHub Copilot Fusion](https://docs.github.com/en/copilot/concepts/models/copilot-fusion) changes what I pick: instead of choosing a model, I choose how much effort the task warrants. Standard routes the turn to one model. High and Max can still use one model, but they can also start with a faster model and escalate if a review finds the answer lacking, or have separate models critique a draft before it gets revised. That's different from sending every request to the biggest model or asking several models to do every task.

I saw the value of that while writing this post. Different models worked on different drafts, and one review pointed out that my Fusion section was still a placeholder. I'd literally written "add your experience here" and moved on. It was a small catch, but it was exactly the kind of second pass I tend to skip when I'm focused on getting the draft out.

I'd still compare Fusion with a single-model baseline on the same tasks. Did the extra review catch a real mistake? Did it save me enough rework to justify the extra time or credits? And the boundary I care about most doesn't change: whichever model handles the request, it gets only the permissions the application allows.

## Build the smallest thing that works for a person

For a short conference demo, the idea was to scan a QR code and get matched with another developer. Then I kept adding fields, personalization, and a 3D view. Every feature was easy to prototype, so I kept going until I pictured someone in the audience trying to finish the flow on their phone while I had two minutes on stage. I cut most of it. The demo got better.

That question—what's the smallest version someone can try and understand right away?—also helped me decide what not to build. A bigger model, a longer skill, or another feature is not automatically an improvement. In 2026, my most useful technical shift was learning to evaluate the whole experience: what information the agent sees, what it is allowed to do, what its work costs, and whether a real person can use the result.

That's what I want to take into 2027: build the right context and boundaries around the model, measure what happens when the request gets messy, and keep the human workflow as the thing I'm actually optimizing.
