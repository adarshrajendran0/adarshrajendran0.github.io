---
title: "Sift"
summary: "Zero-Latency GTD Thought Capture & Triage System"
category: "software"
discipline: "software"
tile: "small"
order: 110
featured: false
draft: false
status: "Prototype"
role: ""
highlight: ""
cover: ""
tags: ["Android", "Kotlin", "Jetpack Compose", "GTD", "Room DB", "Event Sourcing"]
links: [{"label": "View on GitHub", "url": "https://github.com/adarshrajendran0/Sift"}]
---

**Overview**

An opinionated, zero-friction Android implementation of David Allen's *Getting Things Done* (GTD) methodology. Designed under a single uncompromising constraint: **getting a thought out of your head and into a trusted, offline-first local store in under three seconds** before working memory fades.

**Sub-Three-Second Capture Vectors**

- **Floating Capture Activity:** A lightweight, transparent dialog activity (`CaptureActivity`) that pops immediately with an auto-focused keyboard and dismisses upon sending without opening the full application window.
- **System-Wide Entry Points:** Accessible anywhere in Android via a Quick Settings Tile (`SiftTileService`), Launcher App Widget (`SiftWidget`), Android Global Share Sheet receiver, and Process Text context menus.
- **Haptic Feedback Engine:** Integrated subtle haptic responses (`HapticsService`) confirming capture without requiring visual verification.

**Deterministic GTD Processing Engine**

- **State Machine Triage:** A structured interactive triage flow (`ProcessingStateMachine`) guiding the user through classic GTD inquiry: *Is it actionable?* → *Will it take less than 2 minutes?* → *Next Action vs. Project vs. Someday vs. Reference*.
- **Contextual Categorization:** Filterable by custom execution contexts (e.g. `@desk`, `@calls`, `@errands`) and project associations.
- **Event-Sourced Audit & Undo:** An immutable `events` journal table paired with Room DB, enabling instant one-tap undo across state transitions without data corruption.

**Technical Stack & Architecture**

- **UI & Toolkit:** 100% Kotlin with Jetpack Compose, Material 3 design tokens, and edge-to-edge drawing.
- **Architecture:** Unidirectional Data Flow (UDF) / MVVM with Kotlin Coroutines and `StateFlow`.
- **Local Storage:** Room Database with multi-schema migrations (`AppDatabase`, `ItemDao`, `ContextDao`).

**Project Status**

Developed as an experimental productivity prototype to validate rapid-capture mobile primitives and state-machine-driven task triage.
