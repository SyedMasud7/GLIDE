# GLIDE Project Specification

## Vision

GLIDE is an AI-driven career and local business intelligence platform. It connects a student’s academic and resume evidence to career readiness insights, skill-gap analysis, recommendations, and local workforce demand signals.

## Stage 1 Scope

This stage establishes architecture and documentation only. It does not deliver a complete React interface, trained ML models, production authentication, live business data, or claims of AI functionality.

## Product Flow

Student profile and resume → skill extraction → career prediction → readiness score → skill gaps → local demand analysis → forecasting → personalized recommendations → explainable dashboard.

## Primary Users

- Students: understand readiness, gaps, and next actions.
- Educators/career staff: review aggregated readiness and demand trends.
- Future administrators: manage reference roles, skills, and data quality.

## Product Principles

Evidence before assertion; every insight should show its source and confidence. Demo providers must implement the same contracts as future real providers. The product should be useful with seeded data while making the boundary to live data explicit. Accessibility, responsive behavior, privacy, and explainability are first-class requirements.

## Initial Delivery Target

Within five implementation days, deliver a demonstrable vertical slice using seeded data: profile view, resume upload boundary, readiness/skill-gap summary, demand chart, recommendations, and documented API contracts. Seeded providers are placeholders for later pipelines, not trained intelligence.

## Non-Goals for Stage 1

No full UI implementation, model training, scraping, production deployment, payment system, or irreversible data migration is planned here.
