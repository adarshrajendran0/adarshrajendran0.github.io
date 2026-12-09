---
title: "Personal Portfolio Website"
summary: "A Metro-style portfolio with its own editor for phone and laptop"
category: "software"
discipline: "software"
also: []
tile: "wide"
order: 140
featured: false
draft: false
status: "Live"
role: "Designed and built it"
highlight: ""
cover: ""
tags:
  - "Astro"
  - "JavaScript"
  - "GitHub Actions"
  - "Content Management"
  - "Web development"
links:
  - label: "Live site"
    url: "https://adarshrajendran0.github.io"
  - label: "View on GitHub"
    url: "https://github.com/adarshrajendran0/adarshrajendran0.github.io"
---

**Overview**

This website is a project in itself. It is a personal portfolio built as a system I can keep editing, not a page I rebuild every time something changes. The design takes its cues from the Windows Phone "Metro" interface: sideways panorama sections, large section headings that fade as you move away from them, and live tiles that flip to show a summary.

This is the second version. The first was a plain HTML site with a password-protected admin page and a hosted database. I rebuilt it so that everything is stored as ordinary files in one repository, with no database, no server and no running cost.

**Motivation**

A portfolio goes stale when updating it is a chore. I wanted to add a project, a design-log entry or an equation from my phone in a few minutes, and to see how it will look before it goes public.

**Design decisions**

- **Content apart from code.** Projects, design-log entries, posts and stories are Markdown files, and settings are small JSON files. The editor reads and writes only those.
- **Draft first.** Saving keeps a change hidden. Publishing is a separate step, so nothing reaches visitors by accident.
- **Free to run.** The site is built from the repository and hosted on GitHub Pages.
- **Few moving parts.** There are no passwords or user accounts. The editor uses a GitHub token limited to this one repository, and the token stays on the device that entered it.
- **Failures leave the site as it was.** Every change is tested and built before it is published. If something is wrong, the build fails and the live site keeps its last good version.

**What the site does**

- A sideways panorama of sections with one smooth heading row, and a separate panorama for work by discipline. A project can be listed under several disciplines.
- Design-log entries that belong to their project, a personal hub for reading notes and other writing, and stories that sit under each qualification.
- Every colour and tile can be changed from the editor, and drafts stay hidden from visitors.

**The editor**

I built the editor myself as a web app that works on a phone and on a laptop.

- It shows projects, posts and stories as the tiles they will be on the site, and the home page preview updates as I type.
- It has rich writing with a visual equation editor, so a design log can include proper mathematics, with a matrix and vector input for the layouts I use most.
- Pictures are resized and stripped of their location data before upload.
- It has a practice mode that runs entirely in the browser, which I used to test it without touching the real site.

**Technical implementation**

- **Site:** Astro, which builds static pages from the content files and checks them against a schema, so a bad edit fails the build rather than the site.
- **Editor:** plain JavaScript that saves and publishes through GitHub's Git Data API, working on a separate drafts branch and merging to the live branch only on Publish.
- **Writing and equations:** Milkdown for rich Markdown, MathLive for equations, KaTeX to draw them on the site.
- **Publishing:** a GitHub Actions workflow runs the tests, builds the site and deploys it to GitHub Pages on every change.
- **Safety:** the editor page runs under a strict content security policy, and there are automated tests for saving, publishing, conflicts and file handling.

**What this project demonstrates**

- Designing a small system around the way I actually work, and keeping it simple enough to maintain.
- Treating failure cases, such as conflicting edits and bad input, as part of the design.
- Rebuilding something that already worked when I understood its limits better.
