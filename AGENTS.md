# Repository Guidelines

## Project Structure & Module Organization

GLIDE is organized as a frontend/backend/ML monorepo. Keep browser code in `frontend/`, API code in `backend/`, model and pipeline code in `ml/`, shared datasets in `data/`, scripts in `scripts/`, documentation in `docs/`, and cross-service tests in `tests/`. Group implementation modules by feature or responsibility.

## Build, Test, and Development Commands

No package manifests or executable tooling exist yet. When implementation begins, document canonical commands in `README.md` and expose them through each package’s task runner (for example:

```sh
npm run dev      # start the local development server
npm test         # run the complete test suite
npm run build    # create a production build
```

Contributors should run the documented formatter, linter, tests, and build before opening a pull request.

## Coding Style & Naming Conventions

Use the configured formatter and linter once added. Prefer two-space indentation for TypeScript, JSON, and YAML. Use `PascalCase` for React components/classes, `camelCase` for functions and variables, `snake_case` for Python functions/modules where idiomatic, and `kebab-case` for feature directories and route names. Keep modules focused and avoid generated output or local environment files.

## Testing Guidelines

Add tests with each behavior change. Name tests after the behavior they verify (for example, `tests/auth-login.test.ts`) and include success, failure, and boundary cases where relevant. Once a framework is selected, define the supported runtime and any coverage threshold in the repository configuration; do not treat an untested build as complete.

## Commit & Pull Request Guidelines

There is no Git history yet, so no existing commit convention can be inferred. Use short, imperative commit subjects such as `Add initial project structure` or `Fix validation for empty input`; keep unrelated changes in separate commits. Pull requests should explain the motivation, summarize implementation details, list verification commands and results, link related issues, and include screenshots or recordings for visible UI changes. Keep the scope focused and call out follow-up work explicitly.

## Configuration & Security

Never commit secrets, credentials, tokens, or machine-specific configuration. Provide safe defaults through tracked example files such as `.env.example`, keep real values local, and document required setup steps. Review dependency and generated-file changes carefully before committing.
