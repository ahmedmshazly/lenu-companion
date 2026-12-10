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

## Not done yet

The screens still run the engine locally so the demos work with no server.
Pointing them at these routes is the next step; the contract above is what
they will call.
