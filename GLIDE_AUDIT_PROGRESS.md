# GLIDE completion progress

| Step | Status |
| --- | --- |
| 1. Backup and safety checks | Done; backup restored and compared |
| 2. Safe Stop launcher | Done |
| 3. Code organisation | Done |
| 4. Accent colours | Done; broader neutral colours left for approval |
| 5. ATS resume export | Done |
| 6. Individual portal | Done |
| 7. Organisation portal | Done, with simulated reference data |
| 8. Portfolio publishing | Done; migration applied |
| 9. Remaining buttons, wording and certifications | Done |
| 10. GitHub readiness and documentation | Done; nothing uploaded |
| 11. Final review of code, documents, privacy and backups | Done; bugs found were fixed |
| 12. Full regression | Passed; repeated at step 16 |
| 13. Final report and [mentor checklist](docs/MENTOR_REVIEW_CHECKLIST.md) | Done |
| 14. College support, saved goals, free courses, engineering careers | Done; second migration applied |
| 15. [Synthetic accounts and resumes](docs/SYNTHETIC_TEST_REPORT.md) | Done: five people, three organisations, 18 resume files |
| 16. Full regression | 180 backend, 6 unit and 41 browser tests passed |
| 17. Review of the owner's Individual account | Approved corrections saved; some details wait for the owner's answers |
| 18. Setup of the college account | Done: ten programmes, 40 year groups, labelled demonstration figures |
| 19. Final regression after the account changes | 180 backend, 6 unit and 41 browser tests passed |
| 20. Education scoring corrected | 189 backend, 6 unit and 41 browser tests passed |
| 21. Experience scoring corrected | 207 backend, 6 unit and 41 browser tests passed |
| 22. Calm colour, skill levels, certifications and careers for all fields | Done; third migration applied |
| 23. Indian hiring data, real progress, saved simulations, conversational Copilot, college names and placements | Done; fourth migration applied |
| 24. Real forecast, programme lengths, sign-in limits, security headers, backup script | Done; fifth migration applied |

Open decisions are in section G of the [report](GLIDE_AUDIT_REPORT.md).

## Mistakes made and corrected along the way

- The first migration rehearsal did not run because of a shell quoting error. It
  was repeated correctly before the real database was changed.
- One backend test failed when a migration check used the same test database at
  the same time. Run alone, the suite passed.
- The first page test could not detect cut-off content. After it was improved,
  it found the portfolio editor's Save button off-screen on phones, which was
  then fixed.
- The ATS export was reported as finished while it could still show wrongly
  detected jobs for a resume without a work section. The final review found and
  fixed this.
- The first "Example data" label was partly hidden by a floating card. It was
  moved.
- An organisation could finish onboarding without an industry and then could not save
  its settings. The first synthetic run of all three organisations found this.
