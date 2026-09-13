# GLIDE API Contract

This document defines the API contract between the GLIDE frontend and the future FastAPI backend.

## Base URL
All API endpoints will be prefixed with `/api/v1`.

## Common Conventions
- **Authentication**: Endpoints requiring authentication expect a standard JWT Bearer token in the `Authorization` header (`Authorization: Bearer <token>`).
- **Response Format**: Responses will return standard JSON. Errors will follow a consistent format:
  ```json
  {
    "error": {
      "code": "ERROR_CODE",
      "message": "Human readable message"
    }
  }
  ```

---

## A. Authentication

### Individual Registration
- **Method**: `POST`
- **Route**: `/api/v1/auth/individual/register`
- **Auth**: None
- **Request**:
  ```json
  {
    "email": "user@example.com",
    "password": "securepassword",
    "firstName": "Jane",
    "lastName": "Doe"
  }
  ```
- **Response**:
  ```json
  {
    "token": "eyJhbGci...",
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "firstName": "Jane",
      "lastName": "Doe"
    }
  }
  ```

### Individual Login
- **Method**: `POST`
- **Route**: `/api/v1/auth/individual/login`
- **Auth**: None
- **Request**: `{ "email": "user@example.com", "password": "securepassword" }`
- **Response**: `{ "token": "...", "user": { ... } }`

### Individual Logout
- **Method**: `POST`
- **Route**: `/api/v1/auth/individual/logout`
- **Auth**: Required (Individual)
- **Request**: Empty
- **Response**: `{ "success": true }`

### Individual Session (Current User)
- **Method**: `GET`
- **Route**: `/api/v1/auth/individual/session`
- **Auth**: Required (Individual)
- **Response**: `{ "user": { ... } }`

### Organisation Registration
- **Method**: `POST`
- **Route**: `/api/v1/auth/organisation/register`
- **Auth**: None
- **Request**: `{ "email": "admin@org.com", "password": "...", "companyName": "Acme Corp" }`
- **Response**: `{ "token": "...", "organisation": { "id": "...", "companyName": "Acme Corp" } }`

### Organisation Login
- **Method**: `POST`
- **Route**: `/api/v1/auth/organisation/login`
- **Auth**: None
- **Request**: `{ "email": "admin@org.com", "password": "..." }`
- **Response**: `{ "token": "...", "organisation": { ... } }`

### Organisation Logout
- **Method**: `POST`
- **Route**: `/api/v1/auth/organisation/logout`
- **Auth**: Required (Organisation)
- **Request**: Empty
- **Response**: `{ "success": true }`

### Organisation Session
- **Method**: `GET`
- **Route**: `/api/v1/auth/organisation/session`
- **Auth**: Required (Organisation)
- **Response**: `{ "organisation": { ... } }`

---

## B. Individual Profile

All endpoints require Individual Authentication. Data is user-specific.

### Get Profile
- **Method**: `GET`
- **Route**: `/api/v1/individual/profile`
- **Response**: `{ "id": "...", "firstName": "...", "lastName": "...", "careerDomain": "...", "targetCareer": "...", "skills": [], "experience": [], "education": [] }`

### Update Profile
- **Method**: `PATCH`
- **Route**: `/api/v1/individual/profile`
- **Request**: `{ "firstName": "Janet" }`
- **Response**: `{ "success": true, "profile": { ... } }`

### Update Education / Experience / Skills / Certifications / Location
These can either be updated via `PATCH /api/v1/individual/profile` with arrays, or through dedicated endpoints. To match the UI, we'll provide dedicated endpoints:
- **Method**: `PUT`
- **Routes**:
  - `/api/v1/individual/profile/education`
  - `/api/v1/individual/profile/experience`
  - `/api/v1/individual/profile/skills`
  - `/api/v1/individual/profile/certifications`
  - `/api/v1/individual/profile/location`
- **Request**: `{ "data": [...] }` or for location `{ "location": "..." }`
- **Response**: `{ "success": true }`

---

## C. Resume Intelligence

### Upload Resume
- **Method**: `POST`
- **Route**: `/api/v1/intelligence/resume/upload`
- **Auth**: Required (Individual)
- **Request**: `multipart/form-data` with `file` field.
- **Response**:
  ```json
  {
    "success": true,
    "parsedData": {
      "extractedSkills": ["React", "TypeScript", "Project Management"],
      "qualifications": ["BSc Computer Science"],
      "experience": ["3 years at TechCorp"],
      "resumeInsights": "Strong technical background, missing cloud deployment experience."
    }
  }
  ```

---

## D. Career Intelligence

All endpoints require Individual Authentication. They must accept a `CareerContext` to remain agnostic.
Context can be passed via Query Parameters `?domain=...&targetCareer=...` or inferred from the user's profile if omitted.

### Career Recommendations
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/recommendations`
- **Query Params**: `domain` (optional), `targetCareer` (optional)
- **Response**: `{ "recommendations": [ { "id": "...", "role": "...", "matchScore": 92, "demand": "High", "missingSkills": [], "matchedSkills": [], "pathway": [] } ] }`

### Career Pathways
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/pathways`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "title": "...", "steps": [ { "phase": "...", "title": "...", "milestones": [] } ] }`

### Career Readiness & Skill Gaps
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/readiness`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "overallScore": 75, "skillGaps": [ { "skill": "...", "importance": "High", "currentLevel": "Beginner", "targetLevel": "Advanced" } ] }`

### Learning Roadmap
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/roadmap`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "phases": [ { "title": "...", "duration": "...", "modules": [] } ] }`

### Certifications
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/certifications`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "certifications": [ { "name": "...", "issuer": "...", "difficulty": "...", "timeToComplete": "..." } ] }`

### Next Best Moves
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/next-best-moves`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "moves": [ { "type": "skill", "title": "...", "impact": "High" } ] }`

### Portfolio/Project Recommendations
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/projects`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "projects": [ { "title": "...", "description": "...", "tech": [] } ] }`

### Career Simulation
- **Method**: `POST`
- **Route**: `/api/v1/intelligence/career/simulate`
- **Request**: `{ "domain": "...", "targetCareer": "...", "addedSkills": ["GraphQL"] }`
- **Response**: `{ "newMatchScore": 85, "salaryImpact": "+10%", "projectedReadiness": "High" }`

---

## E. Market Intelligence

These endpoints can be used by both Individual and Organisation portals.
Authentication is required (Either type).

### Market Pulse & Opportunity Demand
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/market/pulse`
- **Query Params**: `domain`, `location` (optional)
- **Response**: `{ "activeOpportunities": 1250, "averageSalary": "$120k", "demandLevel": "High" }`

### Demand Trends
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/market/trends`
- **Query Params**: `domain`, `timeframe` (e.g., "6m", "1y")
- **Response**: `{ "trends": [ { "month": "Jan", "roles": 800 } ] }`

### Future Skill Signals & Forecasts
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/market/future-signals`
- **Query Params**: `domain`
- **Response**: `{ "emergingSkills": [ { "skill": "...", "growthRate": "+45%", "timeToMainstream": "12 months" } ] }`

---

## F. Organisation Intelligence

All endpoints require Organisation Authentication. Data is organisation-specific.

### Organisation Profile
- **Method**: `GET`
- **Route**: `/api/v1/organisation/profile`
- **Response**: `{ "id": "...", "companyName": "...", "industry": "...", "size": "...", "settings": {} }`

### Workforce Overview
- **Method**: `GET`
- **Route**: `/api/v1/organisation/workforce/overview`
- **Response**: `{ "totalEmployees": 500, "activeRoles": 45, "departments": [] }`

### Talent Intelligence (Skill Inventory)
- **Method**: `GET`
- **Route**: `/api/v1/organisation/intelligence/talent`
- **Response**: `{ "topSkills": [ { "name": "...", "count": 150 } ], "skillDistribution": [] }`

### Role & Skill Demand
- **Method**: `GET`
- **Route**: `/api/v1/organisation/intelligence/demand`
- **Response**: `{ "openRoles": [], "criticalSkillGaps": [] }`

### Workforce Insights
- **Method**: `GET`
- **Route**: `/api/v1/organisation/intelligence/insights`
- **Response**: `{ "turnoverRisk": "Low", "internalMobility": "High", "keyMetrics": {} }`

### Talent Gap Radar
- **Method**: `GET`
- **Route**: `/api/v1/organisation/intelligence/gap-radar`
- **Response**: `{ "radarData": [ { "skillCategory": "...", "currentCapacity": 60, "requiredCapacity": 90 } ] }`
