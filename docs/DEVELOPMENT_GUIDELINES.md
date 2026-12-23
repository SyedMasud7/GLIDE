# Development guidelines

[CONTRIBUTING.md](../CONTRIBUTING.md) holds the full project rules. This is the short
version.

## Principles

- Make small changes and reuse existing services and components.
- Keep the current visual design unless a design change was requested.
- Show where a figure comes from, and label simulated data.
- Never fill gaps with invented skills, results or records.
- Do not favour one career. Careers belong in the database.

## Where code goes

| You are adding | Put it in |
| --- | --- |
| An endpoint | A router; keep it to validation, permissions and a service call |
| A rule or calculation | A service |
| A request or response | A schema, with length and range limits |
| A table or column | A model and an Alembic migration |
| An API call in the website | `lib/api/services` |
| A part used by one screen | `features/<area>` |
| A part used by several screens | `components` |

## Style

- Python: `snake_case`, type hints, formatted with Ruff.
- TypeScript: `camelCase` functions, `PascalCase` components, formatted with
  Prettier.
- Comments explain why, not what.

## Security

- Find the owner from the signed-in account, never from the request.
- Return 404 for records owned by someone else.
- Never commit `.env` files, resumes, logs or database dumps.
- Do not log personal data or return internal errors to the browser.

## Database changes

1. Back up any database that holds real data.
2. Edit the model and run `alembic revision --autogenerate -m "description"`.
3. Read the generated file. Prefer additions with safe defaults.
4. Test upgrade, downgrade and upgrade again on a copy.
5. Run `alembic check`.

## Before opening a pull request

Run the checks in the [testing guide](TESTING_GUIDE.md) and update the affected
documentation. API changes also belong in [API_CONTRACT.md](API_CONTRACT.md).
