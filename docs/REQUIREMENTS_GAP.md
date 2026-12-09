# CentraFX — Requirements gap analysis (IB Portal spec v. 32 pp.)

Date: 2026-12-07. Method: graphify merged graph (api, www, chat, notify, jobs — 2,690 nodes) + direct route/DAO/migration
reading in all 6 services + the 167-screenshot walk (`qa-audit/2026-12-07/walk2`). Runtime: 138 page loads, 0 unexpected errors.

Legend: ✅ done · 🟡 partial · ❌ missing · ⏸ deferred by spec (do not build)

## Progress on branch `feature/ib-portal-gaps-redesign`

Fixed (api + www): #1 TP2/TP3/expiry persisted · #2 `POST /signals/:id/actions` (move_sl, move_tp, activate,
close_half, close_full, cancel, tp_reached, sl_reached) with old→new history, row lock and terminal-state guard ·
#3 notify on signal publish/update/note (dedupe key per event+user, opens `/signals/:id`) · #4 `client_request_id`
idempotency + migration `008_signal_idempotency.sql` · #7 `GET /signals/providers` + `feed=ib|following` ·
**new P0 found:** signal list/detail were visible to every user → now scoped like the Main card (own IB + followed) ·
**new P0 found:** desk "Publish" only created drafts → now sends `publish: true` · misleading "prices are checked" copy removed.
Tests: `tests/signalActions.test.js` (8) + existing validation (7) pass. Run migration 008 before deploying.

Still open: #5 IB suspend cascade, #6 announcement recipient preview/pin/edit + announcement notifications, P1 #8–#16, www UI for actions/following.

## P0 — Breaks a stated requirement or loses data

| # | Spec § | Gap | Where |
|---|---|---|---|
| 1 | 07 | **TP2/TP3 and expiry are validated but never saved.** `insertSignal` writes only `take_profit`; columns `take_profit_2/3`, `expiry_at`, `remaining_portion` exist (migration 003) but are dropped. Main card reads TP2/TP3 → always empty for real data. | api `daos/signalDao.js` |
| 2 | 08 | **No structured signal updates.** Only free-text `POST /signals/:id/updates`. Missing: SL/TP change with old→new values, close 50 %, close full (with remaining-portion guard so it can't close twice), cancel pending, TP/SL reached. `PATCH /signals/:id` silently overwrites SL/TP with no history. | api signals route + dao |
| 3 | 07/08 | **No notifications on signal publish/update or announcement publish.** API only calls notify for admin system notifications. Recipients never get alerted. | api → notify `/internal/enqueue` |
| 4 | 07 | No duplicate-publish guard (repeated taps). | api signals POST (idempotency key) |
| 5 | 03/10 | **Suspend IB + their clients** (with affected-accounts preview) and **restore** are missing. Only single-user suspend exists. Admin IBs page has no suspend action, subscription status or expiry. | api ibs route, www `IbsPage` |
| 6 | 04 | Admin announcement **recipient-count preview** before publish missing; no pin/unpin or edit after publish. | api announcements |

## P1 — Missing feature, spec is explicit

| # | Spec § | Gap |
|---|---|---|
| 7 | 07 | Provider discovery list + Following feed + follow/unfollow UI (API follow endpoints exist; www has no UI). |
| 8 | 03 | Unlink client from IB (only reassign exists). |
| 9 | 03 | Manual client record without email (cannot sign in until invited). |
| 10 | 03 | Admin filters: IBs/clients by broker, account status, subscription status. |
| 11 | 03 | Brokers: delete/archive broker. |
| 12 | 05 | Calendar reminder cancel (no DELETE). |
| 13 | 10 | Support ticket status change (open → resolved) + unread badge for requester. |
| 14 | 09 | Telegram link: setting exists (`community.telegram_url`) but is never surfaced in www Community. |
| 15 | 02 | Settings: display username for chat + notification preferences UI wired to notify `/notification-preferences`. |
| 16 | 11 | Push permission state ("disabled") surfaced in Notifications/Settings. |

## P2 — UX defects from the reality check

- Mobile Signals desk: sticky "Publish" bar stacks on top of the floating tab bar and covers TP2; preview sits ~2 screens below the form.
- Signals desk copy claims "Prices are checked before they go out" — quote checks are deferred (§07). Misleading.
- Preview text shows "Not set | Not set" placeholders instead of guiding the user.
- Desktop rail is 50 px for client (labels break: "Calen/dar", "Analy/sis", "Signa/ls", "Gam/es") vs 88 px for admin.
- Main is a vertical stack of equal cards; signal, countdown and IB compete at the same weight. Mobile Main needs ~4 screens.

## Done / verified

Invitation-only signup + email verification + reset (✅), role/IB from invitation (✅), token_version session kill on suspend (✅),
strict announcement visibility by assigned IB (✅), brokers + client-broker links (✅), economic calendar + reminders job (✅),
breaking-news ingest (✅), analysis drafts at Beirut slots + draft→publish (✅), signal expiry job (✅ — needs #1 to have data),
private IB chat + SSE + members (✅), notify: in-app, unread count, read-all, preferences, web push + VAPID (✅ backend),
PWA manifest + service worker + offline page (✅), Asia/Beirut scheduling (✅).

## Deferred by spec — not gaps

MT5 Manager, live quotes/charts, price alerts, auto TP/SL detection, PIPs competition, wallet, AI Marketing Studio.
