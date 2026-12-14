# 75 Steady wire protocol (SPEC §5)

Implemented by `Code.gs` (Apps Script) and `mock-server.mjs` (in-memory, for e2e). Both pass the same tests.

Request: POST, `text/plain;charset=utf-8` (no CORS preflight), body `{"key": "<passphrase>", "action": "...", ...}`. Max body 1 MB.
Response: `{ok:true,...}` or `{ok:false,error,message}`. `error` is one of `unauthorized`, `locked`, `bad_request`, `server`. Messages never echo input.
GET returns `{ok:true}` and nothing else. 10 wrong keys within an hour lock every request for an hour (`locked`).

| action | request | response |
| --- | --- | --- |
| `auth.check` | | `{ok}` |
| `ping` | | `{ok, server_time, version}` |
| `pull` | `since` ISO string or null | `{ok, server_time, habits, logs, days, workouts, body, journal, notes, letters, settings}` |
| `push` | `ops` (max 100) | `{ok, server_time, applied, rejected}` |
| `calendar.sync` | `startDate` (yyyy-mm-dd), `reminderMorning`, `reminderEvening` (HH:mm, blank = off), `remindersOn` | `{ok, created, removed}` |

## pull
- Rows whose `server_updated_at > since` (all rows when `since` is null). Soft-deleted rows are included (`deleted:true`).
- `letters` are always returned whole, sorted by `unlock_day`. `settings` is `{key: stringValue}` for keys changed since.
- Rows come back typed: booleans, numbers (`null` when a nullable number is empty), JSON columns parsed (`journal.gratitude`, `null` if the cell is unreadable), dates as `yyyy-mm-dd` strings.
- Rows typed by hand in the `Notes` tab are stamped (id, from, created_at, flags, timestamps) by `onEdit`, or on the next pull when pasted.

## push
- Op: `{kind:'habit'|'log'|'day'|'workout'|'body'|'journal'|'note', row}` or `{kind:'setting', key, value}`.
- Identity: `id` for habit/log/workout/body/note, `date` for day/journal. Log id is `${date}:${habitId}`.
- Last write wins on `updated_at`; equal wins for the incoming row. Older rows count as `rejected`.
- The server stamps `server_updated_at` (its own clock, never the phone's). Pull uses `>`, so clients should pull with the `server_time` of their previous pull.
- Unknown fields in `row` are ignored; unknown columns in the Sheet are never touched. Malformed batches (bad kind, missing identity, >100 ops) are rejected as a whole with `bad_request` and write nothing.
- Settings values are stored as text (objects/arrays as JSON, booleans as `true`/`false`).

## calendar.sync
Calendar "75 Steady", two timed 15-minute events per day (morning, evening) for today through the next 6 days, only on days 1..75, popup at event time. Idempotent: matching events are kept, others of ours are deleted. `remindersOn:false`, a blank time, or day 76+ removes the matching events. Only events tagged by this script are touched. A daily trigger (about 1am) refreshes from the last payload received, so reminders continue without opening the app and stop after day 75.

## Mock server (e2e)
`MOCK_PORT=8787 APP_KEY=<24+ chars> node apps-script/mock-server.mjs` (127.0.0.1 only; default key `steady-test-key-0123456789abcdef`). Extra mock-only actions: `debug.state`, `debug.addNote {text}` (same as typing a row in Notes), `debug.reset`. CORS is open.
