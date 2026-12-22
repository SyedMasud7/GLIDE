# Architecture Decisions

## ADR-001: Use a Monorepo

**Status:** Accepted  
**Decision:** Keep frontend, backend, ML, data, scripts, docs, and cross-service tests in one repository.  
**Reason:** A college-scale team can coordinate contracts, seeds, and a five-day demo with one change history while retaining clear runtime boundaries.

## ADR-002: Provider Interfaces Before Models

**Status:** Accepted  
**Decision:** Services depend on provider interfaces, with demo implementations first.  
**Reason:** The UI and API can be integrated now without pretending that models or live data already exist. Providers can later be replaced without changing product contracts.

## ADR-003: PostgreSQL as System of Record

**Status:** Accepted  
**Decision:** Use PostgreSQL with SQLAlchemy and Alembic for transactional entities and migrations.  
**Reason:** It is practical for relational student, role, skill, demand, and recommendation data and is suitable for a future hosted deployment.

## ADR-004: Versioned REST API

**Status:** Accepted  
**Decision:** Expose `/api/v1` endpoints with typed schemas and consistent error envelopes.  
**Reason:** This keeps frontend/backend evolution explicit and leaves room for incompatible future versions.

## ADR-005: Evidence-First Insights

**Status:** Accepted  
**Decision:** Predictions, scores, and recommendations carry source, confidence, explanation, and demo/live provenance where applicable.  
**Reason:** Career guidance is consequential; users must be able to distinguish evidence, estimates, and future model output.
