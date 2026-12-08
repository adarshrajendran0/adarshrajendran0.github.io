---
title: "RR310 Connect"
summary: "Reverse-Engineered BLE Motorcycle Telemetry & HUD Navigation"
category: "software"
discipline: "software"
tile: "wide"
order: 90
featured: true
draft: false
status: "Prototype"
role: ""
highlight: ""
cover: "/uploads/1000228244.png"
tags:
  - "Embedded Systems"
  - "BLE / GATT"
  - "Reverse Engineering"
  - "Android"
  - "Kotlin"
  - "Jetpack Compose"
  - "IoT / Telemetry"
links:
  - label: "View on GitHub"
    url: "https://github.com/adarshrajendran0/RR310-Connect"
---

**Overview**

A native Android system built as a lightweight, performant alternative to the proprietary TVS SmartXonnect app for the **TVS Apache RR 310 / BMW G310 platform (U400 TFT Cluster)**. Developed through **black-box reverse engineering of the motorcycle's proprietary Bluetooth Low Energy (BLE) and SPP protocol** to deliver instant HUD navigation, live high-frequency engine telemetry, and handlebar hardware integration without OEM bloat.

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
