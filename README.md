# Dispatch · Support triage

A local support desk for merchants using AI agents and shipping integrations. Follow a ticket from a customer’s first description to a traceable engineering handoff, an editable reply and a prevention task.

I built Dispatch to practise a decision that comes up often in technical support. When a merchant says a label purchase failed, can they safely retry? A failed request alone doesn’t tell me whether the carrier created a label. I want the customer’s deadline, request ID, log and reply draft in front of me before I answer.

**Debugging exercise.** Three reproducible bugs remain open by design. [DEBUGGING.md](DEBUGGING.md) documents the symptoms, control cases, likely fixes and regression checks.

![Dispatch queue with priority filters and live response timers](docs/queue.png)

## Run locally

Use Node.js 22.12 or newer and npm. From the directory containing `package.json`, run both commands.

```sh
npm install
npm run dev
```

Open [Dispatch](http://127.0.0.1:5173). Vite proxies `/api` to Hono on [port 3000](http://127.0.0.1:3000/api/health). Both servers bind to loopback. Keep both ports free. Ctrl+C stops the processes.

All 18 tickets are fictional. Ages are relative to startup. Restarting the API restores [the JSON seed](server/tickets.json) and clears edits. Replies and platform tasks stay in memory. There is no authentication or external delivery. Use demo data only.

| Command | What it checks |
| --- | --- |
| `npm ci` | Clean dependency install from the committed lockfile |
| `npm test` | Vitest runs once against isolated stores and rendered UI output |
| `npm run build` | Strict TypeScript checks client, server and tests, then Vite bundles the client into `dist/` |

## Try a support shift

1. Select **P1** and open **T-1042**. Northline Goods has 83 parcels ready and a collection in 40 minutes.
2. Compare the customer report with the 503 log. Change the status to **Investigating**. Add a private note such as “Batch 842 returned 503. Carrier purchase state unknown. Check the carrier record before retrying.”
3. Choose **Customer reply → Insert saved reply → Label purchase**. Add the time of your next update and click **Log reply**. Only a logged customer reply stops the first-response clock for an open ticket.
4. Expand **Minimal repro builder**. Enter one step per line and an expected result. Review the log for private information before copying the Markdown. Keep suspected causes separate from observations.
5. To simulate a verified recovery, select **Resolved**. Enter “Check for an existing carrier label before offering a retry.” The platform follow-up appears on the ticket and in [the follow-up list](http://127.0.0.1:5173/api/follow-ups).

![Ticket evidence, correlation ID and an editable label-purchase reply](docs/ticket.png)

## First-response policy

| Severity | Example impact | Target |
| --- | --- | --- |
| P1 · Critical | All dispatch blocked or refunds falsely confirmed | 15 minutes |
| P2 · High | Partial imports or wrong prices quoted | 1 hour |
| P3 · Medium | Incorrect store hours or malformed exports | 4 hours |
| P4 · Low | Greeting or packing slip changes | 24 hours |

Targets use elapsed time continuously, including weekends. Red timers show overdue work. Severity cards count all tickets, including resolved ones. The table shows ten matching records per page. Sort by clicking a column heading. Age bands include their lower bound and exclude their upper bound. Refresh to fetch changes made through the API or reapply an age band as time passes.

## Bulk triage

The API matches keywords in the subject and customer description. It processes unanswered **New** tickets in **Intake** only. The first matching [rule](server/triage.ts) chooses Shipping, Agent, Integrations or Platform. Earlier rules cover more urgent impact. An existing higher severity wins. Unmatched reports stay in Intake for manual review.

Run this in the browser console on the local dashboard. The default request previews every ticket. A fresh seed returns 18 scanned, 13 matched and zero applied.

```js
async function triage(options = {}) {
  const response = await fetch('/api/triage/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options)
  })
  return response.json()
}
console.log(await triage())
```

Inspect the before and after assignments and reasons. To apply only the pricing escalation, run the following in the same console.

```js
console.log(await triage({ dryRun: false, ticketIds: ['T-1057'] }))
```

Refresh the queue. **T-1057** moves from P3 Intake to P2 Agent. The note records why. Repeating the request applies zero changes because that ticket has left Intake. A write recalculates the rules against current state. Preview results are not locked. Omitting `ticketIds` with `dryRun: false` applies all eligible changes.

## API reference

| Method and path | Input or result |
| --- | --- |
| GET `/api/health` | API status and ticket count |
| GET `/api/tickets` | Optional severity, status, customer, minAge and maxAge in minutes, sort, order, page and limit (1–50) |
| GET `/api/tickets/:id` | Description, environment, trace, activity and linked prevention task |
| POST `/api/tickets/:id/notes` | Private `text`, 1–5,000 characters |
| POST `/api/tickets/:id/replies` | Customer-facing `text`, 1–5,000 characters |
| PATCH `/api/tickets/:id/status` | `status` and required `prevention` on resolution |
| GET `/api/follow-ups` | In-memory platform tasks |
| POST `/api/triage/bulk` | Optional boolean `dryRun` and 1–500 `ticketIds` when supplied |

## Failure modes and trade-offs

- **Duplicate purchases.** The reply library prompts a carrier check before another label purchase. Dispatch has no carrier connection and cannot verify a charge.
- **Lost context.** Separate drafts keep internal notes out of replies. Closing the dialog discards unsaved drafts. Logged entries stay until the API restarts.
- **Stale results.** Changing filters cancels superseded requests. The [known age-reset defect](DEBUGGING.md) is a separate state update problem.
- **Misleading response metrics.** Internal notes leave the clock alone. Later replies preserve the original response time.
- **Accidental bulk writes.** Zod rejects unknown fields, string booleans and empty ID arrays. IDs are deduplicated and active tickets are skipped. Keyword rules can misunderstand negation, so review the preview.
- **Repeated resolution.** The server rejects blank prevention actions and duplicate closure. A successful closure creates one linked platform task.

## Writing samples

- [Public outage update](SAMPLES/status-update.md) · What merchants can do while label purchases are under investigation.
- [Reproduction template and CSV example](SAMPLES/repro-template.md) · How to narrow a report to one changed input.
- [Clipped shipping labels](SAMPLES/kb-article.md) · Customer steps followed by an internal engineering note.

## What I’d do next

First I’d turn the three debugging cases into regression tests and fix them. Then I’d measure routing errors on a larger set of reviewed reports, including negations and mixed symptoms. Before a shared deployment I’d add access controls, persistent audit history and version checks so two operators can’t overwrite each other’s decisions.

The client uses React, TypeScript, Vite and Tailwind. Hono handles HTTP on Node. The browser only requests summaries for the current page. The in-memory server still scans the collection for each query, so the demo doesn’t establish production throughput.
