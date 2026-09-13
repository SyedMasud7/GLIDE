# GLIDE Design Review

## 1. Design Direction
The visual direction pursues a **premium AI career intelligence product** aesthetic combined with an **advanced data visualization platform**. The design deliberately avoids generic SaaS dashboard layouts, cyberpunk tropes, and excessive glassmorphism. It anchors on a deep neutral background (`#09090B`) with highly intentional use of an intelligence blue accent (`#5E6AD2`) and semantic feedback colors. The interface feels like a high-end forecasting tool.

## 2. Key Visual Decisions
- **Dark Mode Hero:** The primary presentation is dark mode, utilizing a precise zinc scale for surface depths (Level 0, 1, 2).
- **Asymmetric Hierarchy:** Dashboards avoid 12-column equal-weight card grids in favor of strong focal points (e.g., the massive central Readiness radial).
- **Data as Interface:** Heavy reliance on bespoke data visualizations (Skill Constellation, Opportunity Heatmap, Career Radar) rather than tables of text.
- **Editorial Typography:** Geist and Geist Mono are used to establish a technical yet readable tone, with monospace reserved strictly for data points and system labels.
- **Restrained Borders:** Crisp 1px subtle borders (`#27272A`) replace drop shadows to create structure without visual noise.

## 3. Interaction Principles
- **Contextual Disclosure:** Detail panels slide in upon selection (e.g., Skill node selection) rather than forcing page loads, keeping the user anchored in the primary context.
- **Master/Detail Workspaces:** The Career Explorer uses split panels to instantly compare role requirements without losing the main navigation list.
- **Fast, Intentional Motion:** UI states rely on instantaneous feedback (background flashes) rather than bouncy scale animations.
- **Integrated AI:** The Copilot is an inline contextual overlay that injects actual UI components (like Skill Cards) into its stream, not just conversational text.

## 4. Unresolved Visual Questions
- **MapLibre Dark Tile Sourcing:** Do we have a preferred provider (e.g., Stadia, Mapbox) for the dark map tiles to ensure the exact visual match with the #09090B background?
- **Graph Library Capabilities:** Can our chosen visualization library handle the force-directed 'Skill Constellation' layout smoothly with >200 nodes on mobile?
- **Responsive Copilot:** On mobile, does the Copilot command palette take over the entire screen, or act as a bottom sheet overlay?
- **Resume Parsing States:** The mockups show a linear progression. If extraction fails on a specific entity, how is that error state visually reconciled within the pipeline timeline?
