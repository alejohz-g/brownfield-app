# shoot-scheduling-api (Python)

FastAPI scaffold that mirrors the **POST `/bookings`** contract from
`src/routes/bookings.ts`. The TypeScript service remains the primary API; this lives
alongside it for comparison and migration experiments.

## Run it

```bash
cd python-api
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 3001
```

Try it (same payload as the Node service, different port):

```bash
curl -X POST localhost:3001/bookings \
  -H 'content-type: application/json' \
  -d '{"production":"stranger-things-s5","stage":"stage-a","slot":"2026-07-04T09","crewSize":3}'
```

Default port is **3001** so it can run next to `npm run dev` on 3000.

## POST `/bookings` contract (mirrored)

| Condition | Status | Body |
|-----------|--------|------|
| Missing/blank `production` | 400 | `{ "error": "production required", "code": "production_required" }` |
| Missing/falsy `stage` | **200** | `{ "error": "stage missing" }` |
| Unknown `stage` | 400 | `{ "error": "unknown stage" }` |
| Slot over capacity | 409 | `{ "error": "stage full", "capacity": N, "taken": M }` |
| Success | 201 | Booking object with `id`, `production`, `stage`, `slot`, `crewSize`, `ratePaid`, `createdAt` |

Pricing follows the same order as `src/legacy/rates.js`: base × crew → surge (1.25 on peak)
→ volume discount (0.92 for crew ≥ 5) → large-crew discount (0.85 for crew > 8).

## Parity gaps

These are intentional or environmental differences between the Python scaffold and the
TypeScript API. They are **not** bugs to fix silently without an explicit migration task.

### Process and data

| Gap | TypeScript (`src/`) | Python (`python-api/`) |
|-----|---------------------|------------------------|
| **Separate in-memory store** | `src/db.ts` | `app/db.py` | Bookings created in one process are invisible to the other. |
| **Independent ID counter** | Starts at `BKG-1001` | Same starting counter | IDs can collide across services if both are used. |
| **Default port** | 3000 | 3001 | Different ports by design so both can run locally. |

### POST behavior (contract-aligned quirks preserved)

| Gap | Notes |
|-----|-------|
| **`stage missing` returns HTTP 200** | Both services preserve the legacy shape; Python does not “fix” this to 400. |
| **Three error shapes** | Plain `{error}`, `{error, code}`, and `{error, capacity, taken}` — mirrored, not normalized. |
| **`crewSize` falsy default** | Omitted, `null`, or `0` all default to `1`, matching `body.crewSize ? body.crewSize : 1`. |
| **No request-schema validation** | Neither service rejects non-JSON bodies with a structured app error; FastAPI/Starlette may return 422 for malformed JSON where Express behavior differs. |
| **`createdAt` timestamp format** | Node uses `new Date().toISOString()` (UTC with `Z`). Python emits UTC ISO-8601 with a `Z` suffix; sub-second precision may differ. |

### Rate card

| Gap | Notes |
|-----|-------|
| **Peak weekday calculation** | Both parse the date portion of `slot` and treat Sat/Sun plus Jul/Dec as peak. Python uses `datetime.date.weekday()`; Node uses `Date.getDay()`. Same calendar date, same result for valid `YYYY-MM-DD` slots. |
| **Invalid/missing `slot` strings** | Neither service validates slot format before pricing; malformed slots can raise in `isPeak` / `is_peak` (Node silently produces `NaN` paths in edge cases). |
| **Unknown stage pricing** | Only reached if capacity check is bypassed; known stages are validated first. Floor rate `119` lives in `rates.py` for parity with `rates.js` but is not exercised on the POST happy path. |
| **Cent rounding on ties** | `rates.py` uses `floor(x * 100 + 0.5) / 100` to mirror JS `Math.round`; native Python `round()` uses banker's rounding and can differ by $0.01 on half-cent ties (e.g. crew 10 peak on stage-a). |

### Out of scope for POST parity (included for local dev only)

| Endpoint | Gap |
|----------|-----|
| `GET /bookings` | Listed for convenience; not part of the POST contract. |
| `GET /bookings/:id` | 404 body is plain text `"not found"` (mirrored); success JSON matches. |
| `GET /health` | Mirrored at repo root; unrelated to booking writes. |

### Not ported

- Waitlist feature (`specs/001-stage-waitlist/`) — not implemented in either service yet.
- Persistence, transactions, or concurrency control — both remain in-memory only.
- TypeScript build pipeline, Express middleware stack, and workshop MCP/agent wiring.
