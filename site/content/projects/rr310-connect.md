---
title: "RR310 Connect"
summary: "Android companion app for the TVS Apache RR 310, now in public beta"
category: "software"
discipline: "software"
tile: "wide"
order: 90
featured: true
draft: false
status: "Public beta"
role: ""
highlight: ""
cover: "/uploads/rr310-01_home.jpg"
tags: ["Embedded Systems", "BLE / GATT", "Reverse Engineering", "Android", "Kotlin", "Jetpack Compose", "IoT / Telemetry", "ESP32"]
links:
  - label: "Download the beta"
    url: "https://github.com/adarshrajendran0/RR310-Connect-releases/releases/latest"
  - label: "Install guide and screenshots"
    url: "https://github.com/adarshrajendran0/RR310-Connect-releases"
---
**Overview**

An **unofficial** Android companion app for the **TVS Apache RR 310 (2022–23)**, built as a lightweight alternative to the proprietary TVS SmartXonnect app. It began as **black-box reverse engineering of the motorcycle's Bluetooth Low Energy (BLE) and SPP protocol** and is now a public beta with more than thirty releases. Not affiliated with TVS Motor Company.

Pair the bike once. From then on, **switching the ignition on connects the app by itself**, with the phone in your pocket. It reconnects after a drop and keeps listening after the phone restarts or the app updates.

**What it does today**

- **Google Maps turn-by-turn on the cluster:** start navigation as usual and the arrows and distances appear on the dash.
- **Every ride recorded automatically:** a map coloured by speed, charts for speed, revs, throttle and temperature, fuel used and km/l, and a **ride score** that explains which factors earned it.
- **Bike health learned from your own rides:** it learns what is normal for your bike (cruising temperature, warm-up time, charging, braking) and flags when something drifts.
- **Maintenance and fuel:** service and chain/tyre reminders, and a fuel log with refuels found automatically.
- **Several bikes, documents on the bike's screen** (licence, RC, insurance), **bike warnings** and **call alerts** you can answer from the handlebar.
- **Seven dash styles**, light and dark themes, in-app updates, and backup and restore.
- **Handlebar camera control** for a DJI Osmo Action, including an **ESP32 camera bridge** that wakes the camera and starts recording even when it has gone to sleep.

![A recorded ride and its score](/uploads/rr310-07_ride.jpg)

![Ride score: the ring built from its factors](/uploads/rr310-08_score.jpg)

It runs on Android 7 and newer. The install guide, which uses Obtainium because Play Protect blocks sideloaded APKs that read notifications, is in the releases repository linked above. Beta software: set it up while parked.

**Reverse-Engineered Protocol & Packet Architecture**

- **20-Byte Scrambled Frame Specification:** Decoded the proprietary TVS cluster framing protocol. All frames use fixed 20-byte payloads with framing headers (`0x5A`, `0x5B`), trailer byte (`0xFF`), and a hardware-level `XOR 0xEA` payload scrambling mask across bytes 2..18.
- **Bi-Directional GATT Stream:** Communicates over custom TVS GATT service UUIDs (`00005352-0000-1000-8000-00805F9B34FB`) with sub-100ms connection handshake upon motorcycle ignition.
- **Two-Way Clock & Telemetry Sync:** Automatically broadcasts synchronized 12-hour clock packets, phone battery level (0–5 mapped scale), signal strength bars, and configurable speed thresholds every 2 seconds.

**Live Instrument Telemetry Decoding**

- **High-Frequency Vehicle Dynamics:** Decodes real-time sensor packets streamed from the bike ECU:
  - **Engine Speed:** High-resolution 16-bit big-endian engine RPM (0–11,000 RPM) tracked for shift warnings.
  - **Transmission & Speed:** 1:1 km/h wheel speed, gear position indicators (Neutral + 1–6), and Trip A/Odometer decameter parsing.
  - **Thermal & Electrical Health:** Real-time engine coolant temperature (Celsius scale offset calibration) and 10th-of-a-volt battery voltage monitoring.
  - **Dynamics & Fuel:** Fuel tank capacity percentage, calculated Distance-to-Empty (DTE), and active riding mode detection (Urban, Rain, Sport, Track).
- **Session Persistence:** Local Room DB (`AppDatabase`, `RideDao`) logging continuous ride telemetry summaries, top speed, peak RPM, and last parked GPS coordinates.

**Google Maps HUD Navigation Pipeline**

- **Zero-API Notification Interception:** Uses Android's `NotificationListenerService` to parse ongoing Google Maps navigation state without requiring costly or restrictive Maps SDK APIs.
- **Maneuver Translation Engine:** Maps complex natural navigation instructions into the TFT cluster's native hardware pictogram arrow IDs (straight, slight/hard turns, U-turns, and multi-exit roundabouts 1–6), packaging exact distance to turn and remaining ETA directly to the dashboard.

**Handlebar Switchgear & Action Cam Control**

- **Hardware Macro Detection:** Intercepting switchgear button bitmasks from the handlebar controls to trigger action camera gestures (e.g., `Down → Left → Down → Left` to start recording on a DJI Action 4 via BLE shutter).
- **Dashboard HUD Popups:** Feeding synthetic alert frames to show brief HUD confirmation banners (e.g. *"DJI Action 4: RECORDING"*) directly on the motorcycle TFT display while riding.

**Technical Stack**

- **Languages & UI:** Kotlin, Jetpack Compose, Material 3, Coroutines, StateFlow.
- **Connectivity & Hardware:** Android Bluetooth Low Energy (BLE), GATT Client, RFCOMM / Classic SPP, Android Notification Access.
- **Data & Persistence:** Room SQLite Database, Proto DataStore.
