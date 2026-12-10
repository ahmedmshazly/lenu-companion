# Demo API — the four business patterns

The demo routes are the server side of the same rules the pattern screens run
in the browser. Both callers use `packages/presets`, so a slot cannot be
double-booked in one place and not the other.

- Mounted at `/v1/demo` in `apps/api/index.mjs`, before the `/v1` auth
  middleware: a demo that needs an account is not a demo.
- The store is in memory and per process. It holds no personal data, moves no
  money, and forgets everything on restart. Every response carries
  `simulated: true`.
- No route here writes to Firestore, sends a message, or calls a payment
  provider.

## Routes

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/sectors` | the fifteen presets, with pattern and line count |
| GET | `/sectors/:slug` | one preset with its sections and deal value |
| GET | `/booking/:slug/calendar?from=YYYY-MM-DD&days=10` | per-day `free` and `openSlots`, so a date strip is one request |
| GET | `/booking/:slug/availability?date=YYYY-MM-DD&party=1&service=id` | slots with `taken`, `capacity`, `free`, `ok`, `reason`, plus the price for the party |
| POST | `/booking/:slug/bookings` | `{date,start,party,serviceId}` → 201 booking, or 409 `full` / `lead-time` / `closing` |
| POST | `/booking/:slug/bookings/:id/transition` | `{to}` → 200 booking, or 409 when the step is not allowed |
| GET | `/ordering/:slug/menu` | the menu in sections |
| POST | `/ordering/:slug/orders` | `{lines:[{id,quantity}],fulfilment}` → 201 order with subtotal, VAT and total |
| POST | `/ordering/:slug/orders/:id/transition` | `{to}` → 200 order, or 409 when the step is not allowed |
| GET | `/catalogue/:slug` | stock with derived `available`, open holds, low-stock ids, stock value |
| POST | `/catalogue/:slug/reserve` | `{id,quantity}` → 201 `{stock,hold}`, or 409 when there is not enough available |
| POST | `/catalogue/:slug/holds/:holdId/release` | returns the quantity to available |
| POST | `/catalogue/:slug/sell` | `{id,quantity}` → decrements on hand, or 409 |
| GET | `/pipeline/:slug` | leads with `daysInStage`, `stale`, and the open pipeline value |
| POST | `/pipeline/:slug/leads/:id/advance` | `{to}` → 200 lead, or 409 when the stage cannot be reached in one step |
| POST | `/reset` | `{slug}` or nothing, clears the in-memory store |

## Rules that the routes enforce, and the tests that pin them

`tests/api.test.mjs` boots the router on a bare Express app, with no Firebase
credentials, and asserts:

- a capacity-one slot cannot be booked twice, and the second attempt is 409 `full`;
- a party larger than the capacity is refused, and a malformed date is 400;
- a booking cannot jump from `requested` to `attended`, and cancelling inside
  24 hours retains the deposit;
- an order totals to the piastre (`subtotal + VAT = total`) and cannot skip
  `preparing`;
- a reservation lowers `available`, releasing restores it, and selling lowers
  on hand;
- a lead cannot jump to `won`, and every seeded lead carries a real deal value;
- a pattern route refuses a preset of another pattern, and an unknown id is 404.

## Pointing a screen at the routes

The booking screen is wired and is the reference for the other three. It reads
and writes through the routes when `VITE_API` is set, and through the local
engine when it is not, so the static demo keeps working with no server.

```sh
# terminal 1: the API, with the demo origin allowed
cd apps/api && ALLOWED_ORIGINS=http://localhost:5182 PORT=8791 node local.mjs

# terminal 2: the screens, pointed at it
VITE_API=http://localhost:8791 npm run dev:demos
```

The CORS allow-list is not optional: `apps/api/index.mjs` rejects an origin it
was not told about, so an unlisted demo origin fails before it reaches a route.
The screen says which side it is on: a green line under the booking summary
names the server, and the same line turns grey and says it fell back to the
local engine if a call fails.

Verified against the running API: the date strip's counts come from
`/calendar`, a booked 09:00 slot comes back from the route with the server's
own id (`BK-20261211-101`), the slot then reads `ممتلئ` on the next
availability read, and the transition buttons move it through the route.

Ordering, catalogue and pipeline still run the engine locally. They follow the
same shape: local first paint, route when `VITE_API` is set, identical payloads
from both.
