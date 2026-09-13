# GLIDE High-Fidelity Figma Specification

This document serves as the absolute visual source of truth for the GLIDE application. It provides exact tokens, spatial relationships, and layout specifications required to reproduce the interface in Figma.

## 1. Design Philosophy

- **Precision & Clarity:** Data is the primary UI. Every pixel must serve the communication of intelligence.
- **Foresight & Confidence:** The UI should feel like a forecasting tool used by experts, not a social media app or a generic job board.
- **Progress:** Visual momentum is achieved through strong horizontal and vertical typographic alignment, not bouncy animations.

---

## 2. Brand Direction & Product Character

GLIDE sits at the intersection of **AI Career Intelligence** and **Market Intelligence**.

**Emotional Qualities:**
- Precision
- Clarity
- Foresight
- Confidence
- Progress

**Strictly Avoid:**
- Cyberpunk motifs (no glowing grids, no neon pinks on pure black).
- Neon overload (gradients should be subtle, not aggressive).
- Generic SaaS dashboard cards (equal width/height widget grids).
- Excessive glassmorphism (no heavy background blurs that reduce contrast).
- Template aesthetics (no standard Bootstrap/Tailwind blocky layouts).
- Decorative effects without information value.

---

## 3. Exact Color Tokens (HEX)

The palette is a highly sophisticated, deep monochromatic system with sharp, singular accents.

### Surfaces (Zinc Base)
- `bg-primary`: `#09090B` (Main application canvas)
- `bg-secondary`: `#18181B` (Sidebars, secondary panels)
- `surface`: `#27272A` (Elevated cards, main content areas)
- `surface-hover`: `#3F3F46` (Interactive element hover states)

### Borders & Dividers
- `border-subtle`: `#27272A` (Structural lines, grid lines)
- `border-strong`: `#3F3F46` (Active borders, focused inputs)

### Typography
- `text-primary`: `#FAFAFA` (High-contrast reading text, H1/H2)
- `text-secondary`: `#A1A1AA` (Supporting body, standard labels)
- `text-muted`: `#71717A` (Placeholder text, micro-labels)

### Semantic & Accent
- `accent-primary`: `#5E6AD2` (Intelligence Blue - Primary CTA, active states, key data)
- `accent-subtle`: `rgba(94, 106, 210, 0.15)` (Active backgrounds, selected row highlights)
- `status-success`: `#10B981` (Positive growth, acquired skills, high match)
- `status-warning`: `#F59E0B` (Stagnant growth, partial match, attention needed)
- `status-danger`: `#EF4444` (Declining demand, missing critical skills)

---

## 4. Typography System

**Primary:** `Geist`
**Secondary:** `Geist Mono`

### Geist (Content & Headings)
- **Display:** 64px / Medium / LH: 72px / Tracking: -0.02em
- **H1:** 48px / Medium / LH: 56px / Tracking: -0.02em
- **H2:** 32px / Medium / LH: 40px / Tracking: -0.01em
- **H3:** 24px / Medium / LH: 32px / Tracking: 0em
- **Body (Base):** 16px / Regular / LH: 24px / Tracking: 0em
- **Label (Small):** 14px / Medium / LH: 20px / Tracking: 0em
- **Caption (Micro):** 12px / Medium / LH: 16px / Tracking: 0.02em / Uppercase

### Geist Mono (Data, Code, Metrics, System)
- **Data Display:** 48px / Medium / LH: 56px / Tracking: -0.02em (e.g., `87%`)
- **Metric Large:** 32px / Medium / LH: 40px / Tracking: -0.01em
- **Metric Standard:** 16px / Regular / LH: 24px / Tracking: 0em (Tables, scores)
- **System Label:** 12px / Medium / LH: 16px / Tracking: 0.02em / Uppercase (e.g., `SYS_READY`, `V 1.4`)

---

## 5. Grid System

- **Max Content Width:** `1440px`
- **Desktop Columns:** 12 columns
- **Desktop Gutters:** `24px`
- **Desktop Margins:** `48px`
- **Tablet (768px-1023px):** 8 columns, `16px` gutters, `32px` margins
- **Mobile (<768px):** 4 columns, `16px` gutters, `16px` margins

**Major Column Ratios (Desktop):**
- Asymmetric Split: `4 col` (Sidebar/Nav) + `8 col` (Main Content)
- Master/Detail: `3 col` (List) + `9 col` (Detail/Workspace)

---

## 6. Spacing Scale (8px/4px Basis)

- `sp-1`: 4px (Icon to label)
- `sp-2`: 8px (List items, dense component padding)
- `sp-3`: 12px (Standard button padding Y)
- `sp-4`: 16px (Standard card padding, component gap)
- `sp-6`: 24px (Section header to content)
- `sp-8`: 32px (Card to card layout gap)
- `sp-12`: 48px (Major structural divisions)
- `sp-16`: 64px (Page section spacing)
- `sp-24`: 96px (Hero spacing)

---

## 7. Surface System & Component Geometry

- **Radius:** 
  - Sharp `0px` for major structural panels.
  - Precise `4px` for tags, badges, checkboxes.
  - Standard `8px` for buttons, inputs, floating cards.
  - Maximum `12px` for large modals/dialogs.
- **Borders:** Strictly `1px solid border-subtle` or `border-strong`. No thick borders.
- **Elevation (Shadows):**
  - **Level 0 (Flat):** `bg-primary`, no shadow, no border.
  - **Level 1 (Card):** `surface`, 1px `border-subtle`, no shadow.
  - **Level 2 (Dropdown/Popover):** `surface-hover`, 1px `border-strong`, Shadow: `0px 12px 32px rgba(0, 0, 0, 0.4)`.
  - **Level 3 (Modal):** `surface-hover`, 1px `border-strong`, Shadow: `0px 24px 64px rgba(0, 0, 0, 0.6)`.

---

## 8. High-Fidelity Screens

### 01. Landing / Hero

**Navigation:**
- Height: `64px`
- Logo: Left-aligned, Geist Medium, 20px, `#FAFAFA`.
- Nav Items: Centered, 14px Geist, `#A1A1AA`, Hover: `#FAFAFA`.
- CTA: Right-aligned, `accent-primary` background, `8px` radius.
- Theme Control: Simple sun/moon icon vector right of CTA.

**Hero Composition (2-Column Asymmetric, 5/7 Split):**
- **Left (5 Cols):**
  - Headline: Display, `#FAFAFA`, "Intelligence for the modern career."
  - Supporting Statement: H3, `#A1A1AA`, max-width 480px.
  - Primary CTA: `accent-primary`, Geist Medium 16px, 48px height.
  - Secondary CTA: Transparent background, `1px border-subtle`, `#FAFAFA` text.
- **Right (7 Cols): Career Intelligence Visualization**
  - A precise vertical node-graph flowing downwards: `RESUME → SKILLS → CAREER → MARKET → FORECAST → ACTION`.
  - **Node Sizes:** 8px solid `accent-primary` dot.
  - **Lines:** 1px solid `border-strong`, extending vertically between nodes.
  - **Hover:** Hovering a node expands it to reveal a floating data card (Level 2 Elevation) containing Geist Mono stats.
- **Live Intelligence Preview (Bottom Full-Width Strip):**
  - Background: `bg-secondary`
  - Height: `120px`
  - 4 equal segments divided by 1px vertical `border-subtle`.
  - Content per segment: Caption label (e.g., `READINESS`), Geist Mono Data Large (e.g., `87%`), Status text (`status-success`).

### 02. AI Career Command Center

**Composition (Asymmetric, Not a Card Grid):**
- No background cards. The data sits directly on `bg-primary`. Divided by 1px lines.
- **Primary Focal Point (60% Width, Center/Left): CAREER READINESS**
  - Massive radial or semi-circle visualization. Geist Mono `Data Display` centered.
  - Surrounded by supporting dimension labels (Skills, Market, Trajectory).
- **Right Sidebar (40% Width, Stacked):**
  - **Career Signal:** H2 Metric + Sparkline chart (`accent-primary`).
  - **Skill Gap:** Dense list of top 3 missing skills with `status-danger` tags.
  - **Market Pulse:** Ticker of 2 rising roles in the user's domain.
- **Bottom Strip:**
  - **Next Best Action:** Full width, elevated `surface` card. Actionable intelligence, not just passive data.

### 03. Career Explorer

**Composition (Master/Detail Workspace):**
- **Left (3 Cols): Career Navigation List**
  - Search input at top.
  - Scrollable list of roles.
  - Item Anatomy: Role title (14px), Match % (Geist Mono 12px).
  - Selected State: `bg-secondary`, left border `2px solid accent-primary`.
- **Center (6 Cols): Selected Career Details**
  - H1 Role Title.
  - Large Comparison Radar Chart (User Profile vs Role Requirements).
- **Right (3 Cols): Intelligence Panel**
  - Stacked data blocks: Market Demand (line chart, `accent-primary`), Growth Forecast (+XX%), Skill Alignment breakdown.
- **Interaction:** Selecting a new career in the Left panel instantly swaps the Center and Right panel data with no page reload.

### 04. Skill Intelligence

**Composition:**
- **Primary Canvas (9 Cols): SKILL CONSTELLATION**
  - Full height interactive node-link graph on `bg-primary`.
  - **Node Layout:** Force-directed graph clustered by domain.
  - **Node Size:** Varies by proficiency (e.g., 8px to 24px diameter).
  - **Node Labels:** Geist Mono 12px, floating beside node.
  - **Connections:** 1px solid `border-subtle` lines.
  - **States:** Inactive (opacity 30%), Hover (100% opacity, highlights connected paths), Selected (Pulsing `accent-primary` ring).
  - **Proficiency Indication:** Fill color intensity.
- **Secondary Panel (3 Cols, Right-aligned): Intelligence Details**
  - Slides in when a node is selected.
  - Shows: Skill Name (H2), Proficiency bar chart, Confidence Score, Required Roles list, Priority Action button.

### 05. Market Intelligence

**Composition:**
- **Primary Visual: OPPORTUNITY MAP (MapLibre)**
  - Full-bleed map acting as the background for the entire route.
  - Map Style: Custom dark mode (`bg-primary` base, `#18181B` landmasses, `border-strong` outlines).
  - Data points: Heatmap glow using `accent-primary` to `status-warning`.
- **Surrounding Interface (Floating Panels, Level 2 Elevation):**
  - **Top Left (Search & Filters):** Role search, location toggle.
  - **Right Panel (Market Pulse):** Stacked blocks for Regional Demand (bar chart), Rising Skills (list with `status-success` arrows), Declining Skills (`status-danger` arrows), 5-year Forecast.

### 06. Resume Intelligence

**Composition:**
- **Pipeline Interface (Centralized Flow):**
  - Horizontal timeline at the top: `DROP → READ → EXTRACT → CLASSIFY → MAP → READY`.
  - **Progress Treatment:** Active step highlighted in `accent-primary`, previous steps `status-success`, future steps `text-muted`.
- **Upload State (DROP):** 
  - Massive 600x400px dropzone on `bg-primary`. 1px `border-subtle` dashed. Central icon. No generic file inputs.
- **Analysis State:** 
  - Split screen. Left: Document visualization (blurred/wireframed resume). Right: Real-time Geist Mono terminal-style text output showing extraction happening (e.g., `> EXTRACTING_NODE_SKILL: [React]... OK`).
- **Result Layout (READY):** 
  - Master/Detail. Left: Annotated document. Right: Extracted JSON/Structured data mapped to UI fields.

### 07. AI Career Copilot

**Composition (Floating Workspace, Not a chat clone):**
- Triggered as a sliding panel from the right (400px wide) or a large centered Command Palette overlay.
- **User Context Header:** Micro-labels showing current context (`CONTEXT: SOFTWARE_ENGINEER | MARKET: US_EAST`).
- **Input:** Bottom-anchored, multi-line auto-expanding textarea. Sharp 4px radius. No generic send arrow (use 'Enter to submit' hint).
- **AI Responses:** 
  - Text: Geist 14px, `text-primary`.
  - Metric: Inline Geist Mono callouts.
  - Component Injection: If the AI recommends a skill, it renders the actual "Skill Node" UI component inside the chat stream, not just text.

### 08. Learning Roadmap

**Composition (Interactive Timeline):**
- Horizontal or vertical scrolling timeline on `bg-primary`.
- **Progression:** `CURRENT → SKILL → PROJECT → CERTIFICATION → TARGET CAREER`.
- **Milestone Geometry:** 
  - Sharp 4px radius boxes (`surface`) sitting on a continuous 2px track (`border-subtle`).
- **States:** 
  - Completed: `status-success` border, check icon.
  - Current: `accent-primary` solid border, slightly elevated.
  - Locked/Future: `border-subtle` dashed, `text-muted`, opacity 50%.

---

## 9. Motion Design System

Motion is fast, precise, quiet, and responsive.

- **Duration:** 150ms for micro-interactions, 300ms for layout shifts.
- **Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` (Snappy out, smooth decelerate).
- **Enter (Panels/Cards):** Fade in + slide up (`translateY(8px)` to `0`, `opacity: 0` to `1`).
- **Exit:** Fade out + slide down instantly (100ms).
- **Hover (Interactive):** `bg-secondary` to `surface-hover`. No scale transforms (no bouncing).
- **Active/Click:** Instant background flash of `accent-subtle`.
- **Data Update:** Numbers tick (count up/down). Charts draw left-to-right.
- **Loading:** Linear, high-speed indeterminate progress bar (2px high, `accent-primary`) at the very top of the viewport. No spinning circles.
- **Reduced Motion:** Fallback to simple opacity crossfades.

---

## 10. Responsive Design Specifications

- **1440px+ (Large Desktop):** Full grid, master/detail panels side-by-side, expansive graphs. Constellations show maximum node count.
- **1024px (Desktop/Laptop):** 12-column grid scales down. Padding reduces. All side-by-side layouts maintained.
- **768px (Tablet):** 
  - 8-column grid.
  - Asymmetric columns stack (e.g., Hero left panel goes full width above the visualization).
  - Career Explorer Right Intelligence Panel becomes a bottom-sheet or hidden behind a "View Intelligence" toggle.
- **375px (Mobile):** 
  - 4-column grid.
  - **Navigation:** Collapses to a slim bottom app bar (Home, Explorer, Copilot, Profile).
  - **Constellations/Maps:** Degrade into vertical, ordered lists. (e.g., Skill Constellation becomes a categorized, searchable list).
  - **Copilot:** Becomes full-screen overlay when active.

---

## 11. Figma-Ready Component Anatomy

### Button
- **Dimensions:** Height: `32px` (Small), `40px` (Default), `48px` (Large).
- **Anatomy:** 8px radius. Geist Medium.
- **Variants:** Primary (`accent-primary` bg), Secondary (`surface` bg, `border-subtle`), Ghost (No bg, hover `bg-secondary`).

### Readiness Insight
- **Dimensions:** 200px width min.
- **Anatomy:** Top left Caption label (`text-muted`). Center left Data Display (`Geist Mono`). Right side Sparkline SVG.
- **Spacing:** `16px` internal padding.

### Career Card (List View)
- **Dimensions:** 100% width of container, 64px height.
- **Anatomy:** Left icon/avatar (32x32px), Center Role Title (14px) + Company/Sector (12px muted), Right Match Metric (Geist Mono 14px, `status-success`).
- **States:** Hover (`surface-hover`), Active (`border-l-2 accent-primary`).

### Command Palette (Search/Action)
- **Dimensions:** 600px width, max 400px height. Centered overlay.
- **Anatomy:** Top 48px height input area. Bottom scrollable list of actions/results.
- **Spacing:** 12px radius, Level 3 Elevation shadow.

---

## 12. Accessibility & Visual QA

- **Contrast:** Ensure `#71717A` (Muted) on `#09090B` (Primary bg) passes WCAG AA for normal text.
- **Focus Rings:** Absolute requirement. 2px solid `accent-primary` offset by 2px from the element edge.
- **QA Checklist:**
  - Are all metrics using Geist Mono?
  - Are borders strictly 1px?
  - Is there exactly one dominant visual idea per screen?
  - Have all cyberpunk/glow effects been removed in favor of precise opacity and border treatments?
