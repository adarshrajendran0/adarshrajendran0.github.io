---
title: "Spend Tracker"
summary: "Frictionless Android Expense Logging System"
category: "software"
discipline: "software"
tile: "small"
order: 130
featured: false
draft: false
status: "Prototype"
role: ""
highlight: ""
cover: ""
tags: ["Android", "Google AI Studio", "Vibe Coding", "System UX", "Privacy-First"]
links: []
---

**Overview**

An experimental Android utility engineered to solve the primary failure mode of personal finance tools: **logging friction**. Built as a personal daily driver through rapid prototyping with Google AI Studio ("vibe coding"), the app focuses entirely on minimizing the interaction cost of recording expenses.

**The Problem**

Most expense trackers fail because manual logging demands too many steps: unlocking the phone, launching an app, navigating menus, and filling out multiple form fields. Over time, tracking fatigue leads to abandoned consistency.

**System Architecture & Key Features**

To test different friction-reduction mechanics, two distinct modes were implemented:

- **Passive Event-Driven Capture:** Monitors payment notifications to trigger an instant floating confirmation overlay, or automatically parses vendor and transaction amounts directly from notification data.
- **Hardware-Triggered Privacy Mode (Assist Intent):** For users who prefer complete privacy without granting notification-reading permissions, the app hooks into the Android Assist intent. Long-pressing the power button (or assistant gesture) immediately summons a lightweight 2-field popup (amount + category) that dismisses in under two seconds.

**Rapid Prototyping with Google AI Studio**

Rather than hand-writing boilerplate Android scaffolding, I leveraged Google AI Studio for rapid "vibe coding" iteration:

- Iteratively explored Android system hooks (`NotificationListenerService`, Assist intents, and overlay window management).
- Focused effort on low-latency UI ergonomics and instant-entry popups rather than distribution overhead.

**Key Takeaway**

Validated that reducing interaction cost from ~15 seconds to sub-2-seconds dramatically sustains habit tracking. Serves as a working demonstration of pragmatic UX and AI-augmented rapid tool building.
