# TODO.md

Dashboard phase is **complete**. What remains belongs to the hardware phase and polish.
Priority: **P0** blocks hardware · **P1** needed for a convincing hardware demo · **P2** nice to have.

## A. Before your evaluation (do these yourself)
- [ ] Run the 10-minute checklist in `docs/PROJECT_COMPLETION_REPORT.md` section 9 (real browser, phone, Supabase project).
- [ ] Rehearse `docs/DEMO_SCRIPT.md` twice, including the contingency steps.
- [ ] Deploy (`docs/DEPLOYMENT_GUIDE.md`) and test the link on your phone.
- [ ] Take screenshots of each page for the report and slides.
- [ ] Commit to Git; never commit `.env.local`.

## B. Hardware integration (next phase)
**Backend**
- [ ] (P0) Supabase Edge Function `ingest`: verify device token, validate JSON, insert `security_events` / update `device_status`.
- [ ] (P0) `device_tokens` table (hashed token, revoked_at); `device_seq` column + unique `(device_id, device_seq)` for safe retries.
- [ ] (P0) Test with a fake-ESP32 script (`curl` or Python) before using real hardware.
- [ ] (P1) `device_commands` table for arm/disarm/silence from the dashboard.
- [ ] (P2) Scheduled job to mark a silent device offline.

**Dashboard**
- [ ] (P0) Supabase Realtime subscription (or polling) in `supabaseSource`.
- [ ] (P0) Live-device mode in `DeviceEngine` (disable simulation/firmware; build device from `device_status`).
- [ ] (P0) Set `HARDWARE_CONNECTED = true` when real data flows.
- [ ] (P1) Offline detection from `last_seen`.
- [ ] (P1) Device selector (currently one device per account).

**Firmware**
- [ ] (P0) Wi-Fi + HTTPS (certificate validation) + heartbeat.
- [ ] (P0) Reed switch: interrupt + debounce -> events.
- [ ] (P0) MPU6050: sampling, gravity removal, thresholds; port `runFirmware`.
- [ ] (P0) Buzzer logic that works without Wi-Fi.
- [ ] (P1) Offline ring buffer, retry/backoff, `seq`, `age_ms`.
- [ ] (P1) Battery measurement; low-battery event.
- [ ] (P1) Read settings from `device_settings`.
- [ ] (P2) Deep sleep with wake-on-motion / reed wake.
- [ ] Keep Wi-Fi credentials and token in a git-ignored `config.h`.

## C. Features not built (documented limitations)
- [ ] Phone alerts (Telegram bot or push) from a server-side function.
- [ ] GPS module + map on the Last Known Status page.
- [ ] Sign-up and password-reset pages (users are created in Supabase).
- [ ] Event retention policy (delete after N days).

## D. Testing for the hardware phase
- [ ] Re-tune thresholds on the real bag (walking, running, bus, table, zipper vibration); record false-positive rate per sensitivity.
- [ ] Offline test: unplug Wi-Fi, trigger 3 events, reconnect, confirm all arrive once, in order.
- [ ] Latency test: reed trigger to dashboard.
- [ ] Battery run-down test.
- [ ] Two-user RLS re-test on the live Supabase project.

## E. Housekeeping
- [ ] Update `PROJECT_CONTEXT.md` and `DEVELOPMENT_LOG.md` after each work session.
