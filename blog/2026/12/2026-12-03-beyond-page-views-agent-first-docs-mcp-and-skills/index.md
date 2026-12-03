---
title: "Beyond Page Views: My Experiment with Agent-First Docs, MCP, and Skills"
Date: "2026-12-03"
slug: beyond-page-views-agent-first-docs-mcp-and-skills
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
description: "My experiment with agent-first documentation, MCP, skills, and llms.txt: what I could measure, where analytics failed, and why page views alone aren't enough."
---

I wanted to test something I'd been wondering about: if we make documentation easier for AI assistants to find and use, does that bring more people to it?

I used October 28 as the rollout marker for a broader set of improvements across two sets of developer documentation: agent workflows, Model Context Protocol (MCP), skills, and discovery through `llms.txt`. I'm leaving the product names out because this is about the experiment and what I could actually measure.

I expected the changes to be the interesting part. Instead, I spent most of my time working out what I could reasonably call evidence.

<!-- truncate -->

## What I was trying to find out

The idea was simple. Developers increasingly ask an assistant for help instead of starting with a documentation search. If the assistant can find the right instructions, perhaps it gives a better answer, links to the source, and sends a more relevant visitor to the docs.

There are a few assumptions in that chain.

Publishing `llms.txt` doesn't mean an assistant reads it. Reading it doesn't mean the assistant uses it. And using the documentation doesn't necessarily produce a website visit - the developer might get everything they need in the answer.

Still, visits seemed like a sensible place to start. I already had documentation analytics, and I wanted to see whether anything changed after the rollout.

## This wasn't just a discovery-file experiment

`llms.txt` was one piece of the work, not the whole experiment.

The broader question was whether the documentation supported someone working through an agent. That includes discovering the right instructions, understanding how to connect tools through MCP, and knowing when and how to use a skill.

Those pieces have different jobs:

- **Agent documentation** explains the workflow: what someone can accomplish, what they need first, and how to get started.
- **MCP documentation** explains how an assistant connects to tools and what access or configuration those tools require.
- **Skills documentation** explains reusable task guidance, when it applies, and how to use it.
- **`llms.txt`** offers a machine-readable entry point to relevant documentation.

I wanted to evaluate that overall experience. Could a developer start with a task, find the relevant guidance, and use an assistant to make progress without getting stuck between setup instructions, tool configuration, and skill usage?

That is a bigger question than whether a crawler fetched a text file. It also needs more than a traffic chart to answer.

## The first number wasn't an answer

My first successful query returned 587 page views across nine pages in one of the documentation sets.

Useful, but not what I needed.

The query added up traffic from monthly metrics over a broader period. It couldn't tell me how much happened before October 28 and how much happened afterward.

I had asked, "Did visits grow?" The query had answered, "Here are some visits."

That sent me back to daily data.

For an initial comparison, I chose October 24-27 as the baseline and October 29-November 1 as the post-change period. Four days on either side, with rollout day left out because I didn't have an exact deployment time.

This was only a quick check. Those periods contain different weekdays, and four days is a small sample. A quiet weekend or a single shared link could move the numbers considerably. For a more useful comparison, I'd want several complete weeks with matching weekday coverage.

## Then I couldn't get the data

The daily queries kept failing.

The analytics backend reported that the shared compute capacity had exceeded its limits. I tried reducing the work: filtering earlier, using document identifiers instead of parsing URLs, and aggregating before joining metadata.

It still returned throttling errors.

So I had a change in production, an aggregate traffic count, and no verified before-and-after result.

That's where the result of this initial attempt stands. I can't give you a growth percentage, and I don't want to dress up the 587 page views as one.

I also wouldn't interpret missing results as flat traffic. The measurement failed; that tells me nothing about which way visits moved.

## What I'd do differently

I'd spend more time on the measurement plan before making the changes.

First, I'd save a daily baseline and check how long new traffic takes to appear in the analytics system. Comparing a fully loaded "before" period with a partially loaded "after" period is an easy way to produce a misleading chart.

I'd also keep a record of anything else happening around the rollout: releases, announcements, social posts, or other changes that might send people to the docs. If traffic rises after an update, the update isn't automatically the reason.

I'd also be explicit about what the experiment can isolate. Here, the scope includes agent workflows, MCP guidance, skills documentation, and `llms.txt`. Any eventual result would apply to the combined experience. It wouldn't tell me which part mattered most. If I wanted to answer that, I'd need to stage the changes separately.

## Visits are only part of the picture

The more I thought about the experiment, the less comfortable I felt using visits as the only measure.

Imagine an assistant retrieves the right page and helps someone finish a setup task without opening a browser. That could be a good outcome with no additional page view.

Or imagine traffic increases, but people arrive on the wrong page and leave immediately. The chart looks better; the documentation may not be helping more.

For a follow-up, I'd want to look at a few things alongside visits:

- **Retrieval:** where logs are available, are assistants requesting the relevant files and pages?
- **Referrals:** are identifiable assistant sources sending people to the documentation?
- **MCP setup:** can someone follow the guidance, connect the intended tools, and complete a first tool call with the appropriate permissions?
- **Skill usage:** can an assistant find the relevant skill and apply its guidance to the right task?
- **Task completion:** can an assistant use the docs to guide someone through a real developer task correctly?

Each has limits. A server request doesn't prove the content influenced an answer. Referrers aren't always preserved. A copy-button click doesn't prove the example worked. A tool call or skill invocation shows activity, but not necessarily a correct outcome.

But together, they would give me a much better picture than a page-view total.

I'd also choose a similar, unchanged documentation group as a comparison. If traffic goes up everywhere, I'd be less inclined to credit my changes. If the updated docs improve while the comparison group stays roughly steady, that would be more interesting - though still something to investigate rather than declare a win.

## Where that leaves the experiment

I started with a question about whether agent-friendly documentation could bring in more visits. I haven't answered it yet.

What I have is a clearer follow-up: longer comparison windows, verified data freshness, a comparison group, and practical tests that follow the whole journey from finding the docs to configuring an MCP connection, using a skill, and completing a task.

I'm still interested in the approach. I just don't have evidence of a traffic lift to share yet.

If you're trying something similar, my advice is to capture the baseline before you publish and test a real workflow, not just the discovery file. It's much easier to decide what success should look like before there's a number you're tempted to call a result.
