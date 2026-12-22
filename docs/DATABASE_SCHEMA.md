# Database schema

PostgreSQL, 32 tables, managed by Alembic migrations in
`backend/migrations/versions`. Every table except the link
table `institution_programme_careers` has a UUID `id` plus `created_at` and
`updated_at`, which are left out below.

```mermaid
erDiagram
    career_domains ||--o{ careers : career_domain
    individual_accounts ||--o| individual_profiles : account
    career_domains ||--o{ individual_profiles : career_domain
    locations ||--o{ individual_profiles : location
    organisation_accounts ||--o| organisation_profiles : account
    locations ||--o{ organisation_profiles : location
    individual_profiles ||--o{ career_readiness_snapshots : profile
    careers ||--o{ career_readiness_snapshots : career
    careers ||--o{ career_skill_requirements : career
    skills ||--o{ career_skill_requirements : skill
    individual_profiles ||--o{ career_targets : profile
    careers ||--o{ career_targets : career
    individual_profiles ||--o{ educations : profile
    individual_profiles ||--o{ experiences : profile
    locations ||--o{ experiences : location
    individual_profiles ||--o{ individual_certifications : profile
    certifications ||--o{ individual_certifications : certification
    individual_profiles ||--o{ individual_skills : profile
    skills ||--o{ individual_skills : skill
    careers ||--o{ learning_items : career
    skills ||--o{ learning_items : skill
    career_domains ||--o{ market_signals : career_domain
    careers ||--o{ market_signals : career
    skills ||--o{ market_signals : skill
    locations ||--o{ market_signals : location
    individual_profiles ||--o{ portfolio_projects : profile
    individual_profiles ||--o| portfolios : profile
    individual_profiles ||--o{ resumes : profile
    individual_accounts ||--o{ simulator_scenarios : account
    careers ||--o{ simulator_scenarios : target_career
    individual_profiles ||--o{ skill_gaps : profile
    careers ||--o{ skill_gaps : career
    skills ||--o{ skill_gaps : skill
    individual_profiles ||--o{ recommendations : profile
    careers ||--o{ recommendations : career
    learning_items ||--o{ recommendations : learning_item
    skills ||--o{ recommendations : target_skill
    resumes ||--o| resume_analyses : resume
    individual_profiles ||--o{ individual_goals : profile
    organisation_profiles ||--o| institutions : profile
    institutions ||--o{ institution_programmes : institution
    institution_programmes ||--o{ institution_programme_careers : programme
    careers ||--o{ institution_programme_careers : career
    institution_programmes ||--o{ institution_cohorts : programme
    institution_programmes ||--o{ institution_placements : programme
    institution_cohorts ||--o{ institution_cohort_records : cohort
    skills ||--o{ institution_cohort_records : skill
```

## Rules

- Individual and organisation accounts share no tables except the catalogues.
- Deleting an account's profile deletes the records that belong to it.
- College tables hold group totals only: no student names, contact details or grades.
- `market_signals` rows marked `is_simulation` are reference data.
- `resumes` stores a storage key and content hash, not the file.

## Tables

### career_domains

Broad fields such as Healthcare or Finance.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `name` | varchar(150) | Yes | - |
| `slug` | varchar(180) | Yes | - |
| `description` | text | No | - |

### certifications

Certifications named by users.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `name` | varchar(255) | Yes | - |
| `issuer` | varchar(255) | Yes | - |
| `description` | text | No | - |
| `url` | varchar(2048) | No | - |

### individual_accounts

Sign-in details for individuals.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `email` | varchar(320) | Yes | - |
| `password_hash` | varchar(255) | No | - |
| `account_type` | varchar(30) | Yes | - |
| `is_active` | boolean | Yes | - |
| `token_version` | integer | Yes | - |
| `last_logout_at` | timestamp with time zone | No | - |

### locations

Cities.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `name` | varchar(255) | Yes | - |
| `country_code` | varchar(2) | No | - |
| `region` | varchar(150) | No | - |
| `latitude` | numeric(9, 6) | No | - |
| `longitude` | numeric(9, 6) | No | - |

### organisation_accounts

Sign-in details for organisations.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `email` | varchar(320) | Yes | - |
| `password_hash` | varchar(255) | No | - |
| `organisation_type` | varchar(30) | Yes | - |
| `is_active` | boolean | Yes | - |
| `token_version` | integer | Yes | - |
| `last_logout_at` | timestamp with time zone | No | - |

### skills

Skill catalogue.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `name` | varchar(150) | Yes | - |
| `slug` | varchar(180) | Yes | - |
| `category` | varchar(80) | Yes | - |
| `description` | text | No | - |

### careers

Career catalogue.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `career_domain_id` | uuid | Yes | `career_domains.id` |
| `name` | varchar(255) | Yes | - |
| `slug` | varchar(280) | Yes | - |
| `description` | text | No | - |
| `subdomain` | varchar(150) | No | - |
| `typical_experience_level` | varchar(50) | No | - |
| `education_signals` | jsonb | No | - |

### individual_profiles

Personal details and interests.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `account_id` | uuid | Yes | `individual_accounts.id` |
| `first_name` | varchar(100) | Yes | - |
| `last_name` | varchar(100) | Yes | - |
| `phone` | varchar(32) | No | - |
| `headline` | varchar(255) | No | - |
| `interests` | jsonb | Yes | - |
| `career_domain_id` | uuid | No | `career_domains.id` |
| `location_id` | uuid | No | `locations.id` |

### organisation_profiles

Company details and settings.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `account_id` | uuid | Yes | `organisation_accounts.id` |
| `company_name` | varchar(255) | Yes | - |
| `industry` | varchar(150) | No | - |
| `size` | varchar(50) | No | - |
| `location_id` | uuid | No | `locations.id` |
| `settings` | jsonb | Yes | - |

### career_readiness_snapshots

Readiness results over time.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `career_id` | uuid | Yes | `careers.id` |
| `overall_score` | numeric(5, 2) | No | - |
| `skill_level` | numeric(5, 2) | No | - |
| `skill_gaps` | jsonb | No | - |
| `model_version` | varchar(100) | No | - |
| `captured_at` | timestamp with time zone | Yes | - |

### career_skill_requirements

Skills each career needs, with target level and importance.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `career_id` | uuid | Yes | `careers.id` |
| `skill_id` | uuid | Yes | `skills.id` |
| `importance` | varchar(50) | No | - |
| `requirement_type` | varchar(30) | Yes | - |
| `target_level` | varchar(50) | No | - |
| `priority` | integer | No | - |

### career_targets

Careers a person is aiming for.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `career_id` | uuid | Yes | `careers.id` |
| `priority` | integer | Yes | - |
| `status` | varchar(50) | Yes | - |
| `target_date` | date | No | - |

### educations

Education entries.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `institution` | varchar(255) | Yes | - |
| `degree` | varchar(150) | No | - |
| `field_of_study` | varchar(150) | No | - |
| `start_date` | date | No | - |
| `end_date` | date | No | - |
| `description` | text | No | - |

### experiences

Work and internship entries.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `company_name` | varchar(255) | Yes | - |
| `title` | varchar(255) | Yes | - |
| `location_id` | uuid | No | `locations.id` |
| `start_date` | date | No | - |
| `end_date` | date | No | - |
| `is_current` | boolean | Yes | - |
| `description` | text | No | - |

### individual_certifications

Certifications a person holds.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `certification_id` | uuid | Yes | `certifications.id` |
| `credential_id` | varchar(255) | No | - |
| `issued_at` | date | No | - |
| `expires_at` | date | No | - |

### individual_skills

A person's skills, with level, source and evidence.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `skill_id` | uuid | Yes | `skills.id` |
| `proficiency_level` | varchar(50) | No | - |
| `years_experience` | integer | No | - |
| `source` | varchar(100) | No | - |
| `confidence` | float | No | - |
| `evidence` | text | No | - |

### learning_items

Learning resources.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `career_id` | uuid | No | `careers.id` |
| `skill_id` | uuid | No | `skills.id` |
| `title` | varchar(255) | Yes | - |
| `provider` | varchar(255) | No | - |
| `item_type` | varchar(50) | Yes | - |
| `url` | varchar(2048) | No | - |
| `description` | text | No | - |
| `difficulty` | varchar(50) | No | - |
| `estimated_hours` | integer | No | - |

### market_signals

Demand history by role, skill and city, with its source.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `career_domain_id` | uuid | No | `career_domains.id` |
| `career_id` | uuid | No | `careers.id` |
| `skill_id` | uuid | No | `skills.id` |
| `location_id` | uuid | No | `locations.id` |
| `signal_type` | varchar(100) | Yes | - |
| `period_start` | date | Yes | - |
| `period_end` | date | No | - |
| `numeric_value` | numeric(18, 4) | Yes | - |
| `unit` | varchar(50) | No | - |
| `source` | varchar(255) | No | - |
| `source_url` | varchar(2048) | No | - |
| `external_id` | varchar(255) | No | - |
| `retrieved_at` | timestamp with time zone | No | - |
| `freshness` | varchar(50) | No | - |
| `employment_type` | varchar(100) | No | - |
| `openings_count` | integer | No | - |
| `source_type` | varchar(50) | Yes | - |
| `trend_direction` | varchar(20) | No | - |
| `confidence` | float | No | - |
| `is_simulation` | boolean | Yes | - |
| `horizon` | varchar(50) | No | - |
| `provenance` | jsonb | No | - |

### portfolio_projects

Portfolio items.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `title` | varchar(255) | Yes | - |
| `description` | text | No | - |
| `url` | varchar(2048) | No | - |
| `repository_url` | varchar(2048) | No | - |
| `started_at` | date | No | - |
| `completed_at` | date | No | - |
| `content` | text | No | - |
| `outcomes` | text | No | - |
| `category` | varchar(100) | No | - |
| `role` | varchar(150) | No | - |
| `date_label` | varchar(100) | No | - |
| `skills` | jsonb | Yes | - |
| `image_urls` | jsonb | Yes | - |
| `extra_sections` | jsonb | Yes | - |
| `is_public` | boolean | Yes | - |

### portfolios

Published page: address, headline, bio and status.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `slug` | varchar(60) | Yes | - |
| `headline` | varchar(255) | No | - |
| `bio` | text | No | - |
| `is_published` | boolean | Yes | - |
| `published_at` | timestamp with time zone | No | - |

### resumes

Uploaded file details; the file itself is in private storage.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `file_name` | varchar(255) | Yes | - |
| `storage_key` | varchar(1024) | Yes | - |
| `content_hash` | varchar(64) | Yes | - |
| `content_type` | varchar(100) | No | - |
| `file_size_bytes` | bigint | No | - |
| `status` | varchar(50) | Yes | - |
| `uploaded_at` | timestamp with time zone | Yes | - |
| `processed_at` | timestamp with time zone | No | - |

### simulator_scenarios

Saved simulator inputs and the result they gave.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `account_id` | uuid | Yes | `individual_accounts.id` |
| `target_career_id` | uuid | Yes | `careers.id` |
| `name` | varchar(255) | Yes | - |
| `horizon_months` | integer | Yes | - |
| `hypothetical_skill_ids` | jsonb | Yes | - |
| `hypothetical_skill_levels` | jsonb | Yes | - |
| `experience_months` | integer | Yes | - |
| `result` | jsonb | No | - |

### skill_gaps

Stored gaps for a target career.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `career_id` | uuid | Yes | `careers.id` |
| `skill_id` | uuid | Yes | `skills.id` |
| `importance` | varchar(50) | No | - |
| `current_level` | varchar(50) | No | - |
| `target_level` | varchar(50) | No | - |
| `status` | varchar(50) | Yes | - |

### recommendations

Saved recommendations and their progress.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `career_id` | uuid | No | `careers.id` |
| `learning_item_id` | uuid | No | `learning_items.id` |
| `target_skill_id` | uuid | No | `skills.id` |
| `recommendation_type` | varchar(50) | Yes | - |
| `title` | varchar(255) | Yes | - |
| `rationale` | text | No | - |
| `status` | varchar(50) | Yes | - |
| `priority` | integer | No | - |

### resume_analyses

Extracted text, sections and findings.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `resume_id` | uuid | Yes | `resumes.id` |
| `status` | varchar(50) | Yes | - |
| `provider` | varchar(100) | No | - |
| `model_version` | varchar(100) | No | - |
| `extracted_text` | text | No | - |
| `sections` | jsonb | No | - |
| `error_message` | text | No | - |
| `extracted_data` | jsonb | No | - |
| `insights` | jsonb | No | - |

### individual_goals

Goals with a target date and milestones.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `individual_profiles.id` |
| `title` | varchar(200) | Yes | - |
| `description` | text | Yes | - |
| `target_date` | date | Yes | - |
| `status` | varchar(20) | Yes | - |
| `milestones` | jsonb | Yes | - |

### institutions

A college's setup: short name and approximate student total.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `profile_id` | uuid | Yes | `organisation_profiles.id` |
| `short_name` | varchar(30) | No | - |
| `approximate_students` | integer | Yes | - |
| `placement_source_url` | varchar(2048) | No | - |

### institution_programmes

Study programmes of one college.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `institution_id` | uuid | Yes | `institutions.id` |
| `name` | varchar(150) | Yes | - |
| `code` | varchar(20) | Yes | - |
| `position` | integer | Yes | - |
| `approved_seats` | integer | No | - |
| `duration_years` | integer | Yes | - |

### institution_programme_careers

Example careers linked to each programme. Has no `id` or timestamps.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `programme_id` | uuid | Yes | `institution_programmes.id` |
| `career_id` | uuid | Yes | `careers.id` |

### institution_cohorts

One academic year of one programme. `count_source` is `provided`,
`seats` or `demonstration`.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `programme_id` | uuid | Yes | `institution_programmes.id` |
| `year` | integer | Yes | - |
| `student_count` | integer | Yes | - |
| `count_source` | varchar(20) | Yes | - |

### institution_placements

Placement totals of one programme and academic year, as published by the college.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `programme_id` | uuid | Yes | `institution_programmes.id` |
| `academic_year` | varchar(9) | Yes | - |
| `eligible` | integer | Yes | - |
| `placed` | integer | Yes | - |
| `offers` | integer | No | - |
| `companies` | integer | No | - |
| `highest_lakh` | float | No | - |
| `median_lakh` | float | No | - |

### institution_cohort_records

Group totals uploaded by the college. No student is identified.

| Column | Type | Required | References |
| --- | --- | --- | --- |
| `cohort_id` | uuid | Yes | `institution_cohorts.id` |
| `measure` | varchar(20) | Yes | - |
| `skill_id` | uuid | No | `skills.id` |
| `students_assessed` | integer | Yes | - |
| `students_meeting` | integer | Yes | - |
| `average_level` | float | No | - |
