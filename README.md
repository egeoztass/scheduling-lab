# Scheduling lab

A patient asks to move a visit from 10 AM to 2 PM. The calendar saves the change, but the reply never arrives. One recovery policy books the visit twice. Another books it once. The patient sees the same confirmation either way.

**[Walk through a request](https://egeoztass.github.io/scheduling-lab/)** · **[Compare three recovery policies](https://egeoztass.github.io/scheduling-lab/compare.html)**

In the walkthrough, select **Reply lost** and **Replay**. Pause or jump to any step to inspect the two calendars. Expand **Request history and staff notes** for the event sequence. In the comparison, select **Still pending** to see why checking the final message alone can miss a second live request. The pages remember the selected case when you switch between them.

## What counts as success?

Each fictional case is worth one point. Until the final decision, the original visit must stay booked and the patient must see only the progress message. At the end, the booking, the message and the follow-up must all match the expected outcome. A staff handoff costs a point when the scheduler could have resolved the request automatically.

| First attempt | Retry with a new key | Defer on timeout | Check status first |
| --- | --- | --- | --- |
| Saved, reply lost | Duplicate booking | Avoidable review | Pass |
| Closed without a booking | Pass | Avoidable review | Pass |
| Still pending | Extra live request | Pass | Pass |
| Slot taken | Pass | Pass | Pass |
| **Cases passed** | **2 / 4** | **2 / 4** | **4 / 4** |
| Booking requests | 7 | 4 | 5 |
| Status lookups | 0 | 0 | 3 |
| Staff reviews | 1 | 3 | 1 |

The two tied policies create different work. Retrying adds a duplicate and a second pending request in separate cases. Sending every timeout to staff adds two reviews. In this simulation, checking the original request costs three status lookups and leaves just one outstanding request for staff.

## Assumptions and limits

- A request key identifies an operation. A fresh key can create a second booking. A closed attempt cannot take effect later.
- The checked policy can read a reliable status. It retries once under the original key only after a definitive failure. Pending requests stay open for staff review.
- The policies vary both key reuse and status checks. The table compares complete policies. It cannot isolate the contribution of either choice.
- Releasing the original time always succeeds in these examples. Concurrent changes, conflicting updates, failed releases and delayed processing after handoff are outside the simulation.
- All cases are fictional and deterministic. No real patients, clinical systems, AI models, external APIs or analytics are involved. The counts describe these four examples only.

## Run locally

Open [docs/index.html](docs/index.html) or [docs/compare.html](docs/compare.html) in a browser. Both pages run offline once downloaded. Keep both files in the same folder to use the navigation links.

For tests and a rebuild, use Node.js 24 with npm. There are no package dependencies.

```sh
npm test
npm run build
npm run check
```

[The simulator](src/scheduler.ts) owns the booking state. [The evaluator](src/compare.ts) scores each result independently of the policy name. [Scheduler tests](src/scheduler.test.ts) trace the calendar through each step. [Evaluation tests](src/compare.test.ts) check the totals and inject failures such as incorrect messages and duplicate requests.
