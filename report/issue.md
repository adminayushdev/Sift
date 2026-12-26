# Sift open work

Updated: 2026-12-26

No open code issues. The remaining work needs a real phone, a final browser pass, or the deploy.

## Open checks (need a real phone or final browser pass)

- P7.4 Android install prompt on a real phone.
- P7.5 iOS Safari: Share > Add to Home Screen.
- P7.6 Installed app opens fullscreen on a phone.
- P7.7 App shell loads without network on a phone.
- M7.2 Final browser check at 390x844, 320x568, 768x1024, and 1440x900.
- Real phone: iOS Safari safe-area, cookie, and service worker behavior.
- Live check of auto-mark watched at 95% (unit tests cover it).
- Speed on real mobile data.

## Open deploy tasks (Stage 14)

- P0.8 Vercel env vars before deploy.
- P8.1-P8.9 manual tests, error shape check, secrets check, deploy, production health check, production manual test. See `report/CHECKLIST.md`.

## Notes for local testing

- `npm run dev:client` has no service worker. Test offline on `npm run build` + `npx vite preview` (port 4173). The preview server has no `/api` proxy.
