---
title: "GridPlot"
summary: "Internal R&D Data Visualization Tool"
category: "software"
discipline: "software"
tile: "small"
order: 100
featured: true
draft: false
status: "Active"
role: ""
highlight: ""
cover: ""
tags: ["Python", "Data analysis", "AI tools"]
links: []
---

**Overview**

GridPlot is a custom Python-based data visualization and analysis tool developed to support R&D testing workflows involving large, heterogeneous datasets. It was built to reduce friction between data collection, analysis, and engineering decision making during rapid iteration cycles.

**Background and Motivation**

During R&D testing, data was generated across multiple test runs, sensors, locations, and configurations, typically stored in CSV or Excel files. Existing tools were either too rigid, required repetitive manual preprocessing, or were poorly suited for quick comparisons across datasets. As testing progressed, the lack of a flexible, repeatable analysis workflow became a bottleneck.

The need was not for another generic plotting script, but for a practical analysis workbench that allowed engineers to explore data, test hypotheses, and extract insights quickly without rewriting code for every new dataset.

**Design Goals**

The primary goals behind GridPlot were:

- Enable fast exploration of test data without heavy preprocessing
- Support multiple data sources and test runs in a single view
- Allow derived metrics and transformations without modifying raw data
- Make analysis repeatable and easy to revisit
- Keep the tool simple enough for daily use during testing cycles

**Key Capabilities**

GridPlot allows users to load multiple spreadsheet files simultaneously and treat each dataset as an independent layer. For each layer, users can:

- Plot direct columns or define derived expressions
- Apply scaling and offsets per dataset
- Compare multiple datasets on a common axis
- Visualize data spreads (min, max, median) to understand variation
- Perform spatial indexing and aggregation for survey-style datasets

To support real-world testing workflows, session persistence was implemented, allowing complete analysis states to be saved and restored. This significantly reduced setup time when revisiting past tests or comparing results across locations and iterations.

**Technical Implementation**

The application is built in Python with a desktop GUI using PyQt. Interactive visualizations are rendered using Plotly, enabling responsive exploration of large datasets. While AI-assisted tools were used to accelerate code development and refinement, the overall architecture, feature set, and workflows were driven entirely by observed engineering constraints and practical testing needs.

**Impact and Learnings**

GridPlot helped streamline data analysis during testing by making insights easier to access and comparisons faster to perform. More importantly, it reflects a broader engineering approach: identifying friction in workflows, abstracting the core problem, and building tools that improve clarity, learning speed, and decision quality.

Although initially developed as an internal utility, parts of the tool continue to support ongoing analysis workflows, reinforcing the value of building lightweight, purpose-driven engineering tools.
