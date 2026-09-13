# GLIDE Design Blueprint

## 1. Brand Direction & Product Positioning

**GLIDE is an AI Career Intelligence and Market Intelligence platform.**
It is fundamentally positioned as a high-end, professional intelligence tool. It understands the user (skills, career options), the market, the future trajectory, and synthesizes this into actionable next steps.

**What GLIDE is NOT:**
- A generic resume analyzer
- A standard job portal or job board
- A typical SaaS analytics dashboard
- A basic consumer application

**Core Persona:**
The interface must feel like a precision instrument for ambitious professionals and strategists. It should project authority, extreme competence, and foresight.

---

## 2. Art Direction

The visual direction combines the aesthetics of a **premium AI product**, **editorial typography**, and **sophisticated data visualization**.

**Key Visual Tenets:**
- **Restrained Futurism:** Advanced capability conveyed through precision, not flash.
- **Editorial Polish:** Typography that reads like a high-end magazine or financial report.
- **Data as Interface:** The intelligence *is* the UI. Visualizations take center stage over chrome and containers.

**Strictly Avoid:**
- Cyberpunk tropes (excessive neon, glowing lines, hacker-aesthetic)
- Overused glassmorphism and heavy blur effects
- Generic template-like SaaS layouts (e.g., repeating 12-column equal-weight card grids)
- Decorative animation (if it doesn't reveal information hierarchy, don't animate it)
- Excessive roundness (pill shapes, heavy border radii)

---

## 3. Design Principles

1. **One Dominant Visual Idea per Screen:** Every page must have a clear, singular focal point that answers the user's primary question before they even read the data. Avoid flat hierarchies where 10 widgets compete for attention.
2. **Designed First, Animated Second:** The static composition must be flawless. Motion is applied only to emphasize state changes, introduce complex data, or guide the eye through an established hierarchy.
3. **Signal over Noise:** Remove unnecessary borders, backgrounds, and separators. Use negative space to group information.
4. **Contextual Disclosure:** Reveal complexity progressively. Don't overwhelm the user with raw data when an insight is more valuable.

---

## 4. Color System

The color palette is deep, sophisticated, and highly restrained, relying on exact monochromatic scales with purposeful accenting.

**Surface & Backgrounds (Zinc/Neutral Base)**
- **Primary Background:** `#09090B` (Deepest black, base canvas)
- **Secondary Background:** `#18181B` (Slightly lifted, for sidebars or distinct sections)
- **Elevated Surface:** `#27272A` (Cards, panels, floating elements)
- **Overlay Surface:** `#3F3F46` (Modals, popovers, dropdowns)

**Borders & Dividers**
- **Subtle Divider:** `#27272A`
- **Strong Border:** `#3F3F46`

**Typography**
- **Primary Text:** `#FAFAFA` (High contrast, readability)
- **Secondary Text:** `#A1A1AA` (Supporting information)
- **Muted / Micro Text:** `#71717A` (Labels, metadata)

**Semantic & Accent Colors**
- **Primary Accent (Intelligence Blue):** `#5E6AD2` (Used for primary actions and key data highlights)
- **Accent Subtle:** `rgba(94, 106, 210, 0.15)` (Backgrounds for active states)
- **Success / Positive Signal:** `#10B981`
- **Warning / Caution:** `#F59E0B`
- **Destructive / Negative Signal:** `#EF4444`

**Data Visualization (Categorical)**
- `Color 1:` `#5E6AD2` (Intelligence Blue)
- `Color 2:` `#14B8A6` (Teal)
- `Color 3:` `#8B5CF6` (Violet)
- `Color 4:` `#F43F5E` (Rose)
- `Color 5:` `#EAB308` (Yellow)

---

## 5. Typography

**Primary Typeface:** `Geist` (Sans-serif, clean, modern, neutral)
**Secondary Typeface:** `Geist Mono` (Strictly used for numerical data, system labels, and technical indicators)

**Typographic Scale:**
- **Display:** 64px / 1.1 LH / -0.02em tracking / Medium (Hero headlines)
- **H1:** 48px / 1.15 LH / -0.02em tracking / Medium (Page titles)
- **H2:** 32px / 1.2 LH / -0.01em tracking / Medium (Section headers)
- **H3:** 24px / 1.3 LH / 0em tracking / Medium (Card headers, component titles)
- **Body:** 16px / 1.5 LH / 0em tracking / Regular (Main reading text)
- **Small:** 14px / 1.5 LH / 0em tracking / Regular (Supporting text)
- **Micro:** 12px / 1.5 LH / +0.02em tracking / Medium / Uppercase (Overlines, meta labels)

**Mono Scale (Geist Mono):**
- **Data Large:** 32px / 1.2 LH / Medium (Key metrics)
- **Data Standard:** 16px / 1.5 LH / Regular (Table data, coordinates, scores)
- **Data Micro:** 12px / 1.5 LH / Medium (System timestamps, tags, badges)

---

## 6. Spacing

A strict 4px baseline grid ensures vertical and horizontal rhythm.
- **Micro:** `4px`, `8px` (Icon to text, list items)
- **Component:** `12px`, `16px`, `24px` (Padding inside cards, buttons)
- **Layout:** `32px`, `48px`, `64px` (Spacing between adjacent sections)
- **Macro:** `96px`, `128px` (Major page sections, hero padding)

---

## 7. Grid & Layout

- **Max Width:** `1440px` (Main content area)
- **Columns (Desktop):** 12 columns
- **Columns (Tablet):** 8 columns
- **Columns (Mobile):** 4 columns
- **Gutters:** `24px` (Desktop/Tablet), `16px` (Mobile)
- **Page Margins:** `48px` (Desktop), `24px` (Tablet), `16px` (Mobile)

---

## 8. Surfaces & Depth

Avoid deep, blurry drop shadows. Depth is communicated through background lightness and crisp, subtle borders.

- **Level 0 (Base):** `#09090B` (Canvas)
- **Level 1 (Elevated):** `#27272A` with a `1px` inner border of `rgba(255,255,255,0.05)`. No shadow.
- **Level 2 (Overlay/Floating):** `#3F3F46` with a `1px` solid border `#52525B` and a sharp, tight shadow: `0px 8px 24px rgba(0,0,0,0.4)`.

**Corner Radius:**
- **Structural panels/layouts:** `0px` (Sharp corners for major screen divisions)
- **Small interactive elements (Tags, Checkboxes):** `4px`
- **Standard components (Buttons, Inputs, Cards):** `8px`
- **Large Modals / Overlays:** `12px`
- *Strictly avoid pill-shaped buttons unless used for transient badges.*

---

## 9. Design Component Library

### Navigation
- **Purpose:** Global orientation and tool switching.
- **Visual Anatomy:** Slim vertical left rail or extremely minimal top bar. Geist Mono used for section numbering (e.g., `01 / EXPLORER`).
- **States:** Default (Muted), Hover (Text Brightens), Active (Primary Text + Accent Left Border).
- **Responsive Behavior:** Converts to a highly efficient bottom bar or side drawer on mobile.

### Readiness Insight (Metric)
- **Purpose:** Display a highly critical calculated score (e.g., Match Score).
- **Visual Anatomy:** Large Geist Mono typography (e.g., `87%`), accompanied by a micro-chart (sparkline or radial segment), and a brief text insight.
- **States:** Color-coded based on threshold (Success/Warning/Destructive).

### Skill Node
- **Purpose:** Represent a single skill within a constellation or list.
- **Visual Anatomy:** Text label with an adjacent status indicator (dot or subtle underline). When in graph view, a small precise circle connected by 1px solid lines.
- **States:** Acquired (Solid Accent), Missing (Hollow/Dashed border), Recommended (Pulsing micro-animation).

### AI Message (Copilot)
- **Purpose:** Contextual intelligence delivery.
- **Visual Anatomy:** Distinct typographic treatment (perhaps a slight left indent and accent colored vertical 1px line). No "chat bubbles". Text flows directly onto the surface. Actions are presented as inline command buttons.

---

## 10. Landing Page Specification

**Dominant Visual Idea:** The Career Intelligence Graph.
This page acts as a premium product launch, emphasizing capability over marketing fluff.

1. **Navigation:** Transparent, minimal, disappearing on scroll.
2. **Hero:** 
   - **Headline:** Left-aligned, Display scale. High contrast.
   - **Supporting Text:** H3, Muted.
   - **CTA:** Primary accent button, sharp 8px radius.
   - **Visual Centerpiece (The Graph):** Occupies the right 60% of the viewport. A sprawling, beautifully rendered node-graph connecting PROFILE → SKILLS → CAREER → MARKET → FORECAST. Nodes are connected by crisp 1px lines. It must feel expansive, bleeding off the right edge, not confined to a small bounding box.
3. **Capabilities:** Grid of stark, high-contrast panels highlighting data extraction, matching, and forecasting.
4. **Final CTA:** Centered, surrounded by massive negative space (128px top/bottom).

---

## 11. Dashboard Specification

**Dominant Visual Idea:** Career Readiness Command Center.
Avoid standard 12-card layouts.

- **Central Focal Point (The Command Center):** A large, central visualization (taking up ~60% of the central real estate) showing the user's "Career Readiness Score" mapped against a timeline or trajectory. 
- **Peripheral Modules (Anchored around the center):**
  - *Top Left:* Career Signal (Overall trajectory indicator).
  - *Bottom Left:* Skill Gap (Immediate missing proficiencies).
  - *Top Right:* Market Pulse (Live data on chosen roles).
  - *Bottom Right:* Forecast & Next Best Action (What to do *today*).
- **Composition:** The central element commands attention, while peripheral data is accessible but visually subordinate.

---

## 12. Career Explorer

**Dominant Visual Idea:** Professional Comparison Workspace.

- **Left Panel (Career List):** 30% width. A dense, scannable list of roles. Geist Mono for demand metrics beside role names.
- **Center/Right Panel (Selected Career & Intelligence):** 70% width.
  - **Header:** Role Title (H1) + Match Score (Huge Metric).
  - **Comparison View:** A side-by-side or radar visualization showing "Your Profile" vs. "Role Requirements".
  - **Market Demand & Forecast:** Line charts showing 5-year trajectory, rendered with minimal axes (only data lines and endpoints).
  - **Skill Alignment:** Categorized lists showing Exact Matches, Transferable, and Missing skills.

---

## 13. Skill Intelligence

**Dominant Visual Idea:** Skill Constellation.

- **Primary Canvas:** A massive interactive graph/constellation occupying the majority of the screen. Skills are nodes; relationships are edges. Clusters represent domains (e.g., "Frontend", "Data Engineering").
- **Secondary Panel (Detail Panel):** Slides in from the right upon node selection.
  - Displays: Proficiency level, confidence score, roles requiring this skill, and recommended learning actions.
- **Interaction:** Hovering a node highlights all connected paths and dims unrelated nodes.

---

## 14. Market Intelligence

**Dominant Visual Idea:** Opportunity Intelligence Map / Heatmap.

- **Primary Visual:** A stylized, data-driven map or heavily structured heatmap showing geographical or sector-based demand. Dark mode map tiles with data points glowing softly (the *only* acceptable use of glow, used sparingly for data density).
- **Supporting Information:**
  - **Market Pulse:** Ticker-style or concise trend indicators (Rising/Declining skills).
  - **Information Architecture:** The map acts as the background/canvas for the entire view, with UI panels floating on top (Level 2 surfaces) containing the detailed metrics and forecasts.

---

## 15. Resume Intelligence

**Dominant Visual Idea:** Document Intelligence Pipeline.

- **Upload State:** Not a generic dashed box. A sleek dropzone with a micro-animation of a scanning laser or data parsing.
- **Pipeline Visualization:** A stepped, horizontal or vertical timeline showing real-time extraction:
  `UPLOAD → READ → EXTRACT → CLASSIFY → MAP → PROFILE`
- **Results View:** Shows the original document on the left (shrunken, annotated with bounding boxes where data was found), and the structured, extracted intelligence on the right. Shows the AI *working*.

---

## 16. AI Copilot

**Dominant Visual Idea:** Contextual Workspace Overlay.

- **Integration:** Triggered via keyboard shortcut (`Cmd+K`) or a floating, non-intrusive action button. Appears as a sleek side-panel or a spotlight modal.
- **Contextual Awareness:** The UI explicitly states what it is looking at (e.g., `Micro label: ANALYZING CURRENT SKILL GAP`).
- **Prompt Suggestions:** Displayed as subtle, clickable tags (Geist Mono).
- **Output:** Structured data, not just paragraphs of text. If the copilot recommends a career, it renders a mini "Career Card" component directly in the stream.

---

## 17. Responsive System

- **Desktop/Large Desktop (1024px+):** Full layouts, expansive graphs, multi-panel workspaces (e.g., List + Detail side-by-side).
- **Tablet (768px - 1023px):** Side panels convert to slide-over drawers. Constellations/graphs become touch-optimized (larger hit areas).
- **Mobile (< 768px):** 
  - Complex graphs (Constellation/Command Center) degrade gracefully into vertically stacked, high-density data lists or simplified summary cards.
  - Navigation moves to a bottom bar or a highly efficient hamburger menu.
  - "One dominant visual idea" remains: The most critical piece of data is placed at the top of the viewport.

---

## 18. Motion Principles

Motion in GLIDE is **fast, intentional, quiet, and responsive**.

- **Speed:** Transitions should be quick (150ms - 250ms). Easing should be snappy (e.g., `cubic-bezier(0.16, 1, 0.3, 1)`).
- **Entrance:** Elements slide up slightly and fade in (`translateY(10px)` to `0`, `opacity 0` to `1`).
- **Data Update / Chart Reveal:** Lines in charts draw themselves from left to right. Numbers tick rapidly to their final value (no slow rolling counters).
- **Focus/Hover:** Instant feedback. A change in background color or border brightness, not a physical scale-up (avoid bouncing UI).
- **Hierarchy Reinforcement:** When a user drills down (e.g., selecting a career), the surrounding UI should elegantly recede (fade/scale down slightly) while the new detail panel slides in, maintaining spatial awareness.

---

## 19. Accessibility

- **Contrast:** Ensure all text, especially Secondary and Muted text, meets WCAG AA standards (minimum 4.5:1 ratio against backgrounds).
- **Focus States:** Every interactive element must have a visible focus ring (using the Accent color) for keyboard navigation. No `outline: none` without a fallback.
- **Screen Readers:** All charts and visualizations must be accompanied by visually hidden, screen-reader-accessible tabular data or descriptive `aria-labels`.

---

## 20. Visual QA Checklist (For Implementation)

- [ ] Does the page have exactly ONE dominant visual idea?
- [ ] Is the typography scale strictly adhered to (no custom font sizes)?
- [ ] Is Geist Mono used exclusively for data, numbers, and labels?
- [ ] Are the hex codes exact? (Check for stray `#000000` or `#FFFFFF`).
- [ ] Are paddings and margins conforming to the 4px baseline grid?
- [ ] Are borders crisp (`1px`) without unnecessary blurring or depth?
- [ ] Do charts use the defined categorical palette without arbitrary colors?
- [ ] Are animations serving a purpose, running at <= 250ms?
- [ ] Does the layout hold together when scaled down to mobile dimensions?
