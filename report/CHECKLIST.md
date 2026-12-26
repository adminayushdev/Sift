# Sift open checklist

Only open tasks are listed here. Stages 0-12, the 3 code fixes, and the checked Stage 13 items are done. See git history and `report/issue.md`.

Mark a task `[x]` only after it is tested. Task IDs stay stable (`P7.4`, `M7.2`, ...). Use the ID in commits and notes.

## Stage 13: PWA and final mobile polish (open items) [FE]

- [ ] P7.4 Install on Android shows browser install prompt
- [ ] P7.5 Install on iOS from Share > Add to Home Screen
- [ ] P7.6 Installed app opens fullscreen
- [ ] P7.7 App shell loads without network
- [ ] M7.2 Final mobile check at 390x844 and 320x568; modal check at 768x1024 and 1440x900

## Stage 14: Final test and deploy (PRD Phase 8) [BE+FE]

- [ ] P8.1 Manual test: signup, email login, logout
- [ ] P8.2 Manual test: add video, playlist CRUD, progress/resume, notes
- [ ] P8.3 Manual test: same account on two devices shows same data
- [ ] P8.4 Check error shapes: 400, 401, 403, 404, 429, 500
- [ ] P8.5 Confirm `.env`, keys and secrets are not in git
- [ ] P8.6 P0.8: Add Vercel env vars before deploy
- [ ] P8.7 Deploy on Vercel
- [ ] P8.8 Check `GET /api/health` on production domain
- [ ] P8.9 Run full manual test on production

