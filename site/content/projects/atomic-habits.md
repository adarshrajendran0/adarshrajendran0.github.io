---
title: "Atomic Habits"
summary: "Context-Aware Android Habit System"
category: "software"
discipline: "software"
tile: "small"
order: 120
featured: false
draft: false
status: "Prototype"
role: ""
highlight: ""
cover: ""
tags: ["Android", "Kotlin", "Jetpack Compose", "Room DB", "Geofencing", "Behavioral UX"]
links: [{"label": "View on GitHub", "url": "https://github.com/adarshrajendran0/Atomic-Habits"}]
---

**Overview**

An experimental native Android habit system designed around the behavioral psychology principles of James Clear's *Atomic Habits*. Rather than functioning as a passive checklist, the app explores how mobile operating system capabilities—specifically contextual location awareness and home-screen widgets—can reduce psychological friction in habit formation.

**Core Behavioral Concepts & Features**

- **Location-Triggered Cues (Geofencing):** Habits are heavily influenced by environment. Using Android's `LocationServices` and `GeofenceBroadcastReceiver`, the app delivers contextual nudges when entering specific physical environments (e.g., gym, office, library).
- **Frictionless Home Screen Widget:** Built custom Android app widgets (`HabitWidgetProvider` & `StackView`) allowing instant glanceability and single-tap completions directly from the launcher without opening the full app.
- **Daily Focus & Reflection:** Replaces guilt-inducing streak breaks with a structured *Today* queue and a reflection journal interface to diagnose why habits stall.

**Technical Stack & Architecture**

- **Language & UI:** 100% Kotlin with modern declarative Jetpack Compose and Material 3 design tokens.
- **Architecture:** Unidirectional Data Flow (UDF) / MVVM with `HabitViewModel` and Kotlin Coroutines/Flow.
- **Local Persistence:** Offline-first architecture using Room database (`AppDatabase`, `HabitDao`, `HabitRepository`).
- **AI Integration:** Integrated with the Gemini API for adaptive reflection prompts and habit coaching insights.

**Project Status & Learnings**

Kept as an experimental architectural prototype to validate geofence-triggered intent and widget-first UX. Serves as a direct exploration of translating behavioral psychology into native mobile software.
