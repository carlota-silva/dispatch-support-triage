# Debugging Dispatch

Three defects are intentionally open. The passing suite covers neighboring behavior. Each case below ends with a proposed fix and a regression check to add when fixing it.

## How I investigate

1. **Reproduce.** Record the ticket ID, the time, the customer impact and the shortest path to the symptom.
2. **Isolate.** Compare what the screen shows with the browser’s Network panel, Hono request logs and stored ticket.
3. **Reduce.** Use one ticket and change one variable at a time.
4. **Hypothesise.** Name the failing layer and predict what evidence would disprove that explanation.
5. **Verify.** Run a control and compare the payloads or timestamps.
6. **Fix.** Change the smallest shared rule responsible for the failure.
7. **Prevent recurrence.** Write a failing regression check first, verify it passes after the fix and record the affected workflow.

Start with a fresh `npm run dev` for each case. Restarting the process discards changes. Browser refresh alone keeps the server state. Use the dashboard’s browser console for the snippets below. Open Network, filter for `tickets` and preserve the log.

There is no SQL layer. The detail endpoint reads the in-memory map directly. Compare its JSON against the UI. For a deeper check, set a breakpoint in the status handler in [server/app.ts](server/app.ts) and inspect `store.tickets.get('T-1042')` and `store.followUps`. Hono logs HTTP requests. The merchant log excerpt is a separate, simulated upstream event.

## 1. Clearing Age silently removes Severity

**Impact.** An operator working through critical requests suddenly sees lower-priority tickets.

1. Select **P1**, then **Under 1h** in Age.
2. Set Age back to **Age**. Leave the other controls alone.
3. Expect the three P1 results on the fresh seed. Instead the list returns to all 18 tickets across two pages.

**Isolate.** Inspect the last list request. Both age bounds and `severity=P1` disappeared. The server received a valid request for all severities. As a control, open [the P1-only request](http://127.0.0.1:5173/api/tickets?severity=P1) and check `total` and `items`. The `counts` object deliberately covers the whole queue.

**Cause.** The age reset branch in [Filters.tsx](src/Filters.tsx) writes two empty fields. It reproduces even with slow clicks. Network timing is irrelevant.

**Fix and prevention.** Send only the changed key through the common update path. Add a browser check that clears each filter independently, asserts the remaining query parameters and verifies that pagination returns to page one.

## 2. A resolved ticket keeps counting toward a first reply

**Impact.** A closed ticket can accrue a new breach after work ends.

1. Open **T-1042** and change **New** to **Investigating**. Click **Update status**. Do not log a reply.
2. Select **Resolved**, enter a prevention action and submit it.
3. Watch the timer for two seconds. It keeps changing in both the dialog and the list. The expected terminal label is **Closed without reply**.

Inspect the same ticket twice in the console.

```js
await fetch('/api/tickets/T-1042').then(r => r.json())
```

**Isolate.** The PATCH succeeded. The record has `status: "Resolved"`, a time-stamped resolution activity and a null `firstResponseAt`. The timer changes without another fetch. As a control, log a reply on another ticket before closing it. The displayed reply duration stays fixed.

**Cause.** [ResponseTimer.tsx](src/ResponseTimer.tsx) uses the current time whenever the reply timestamp is missing. Both views reuse this component.

**Fix and prevention.** Handle resolved, unanswered tickets before computing the live duration. Keep the missing reply explicit. If reporting elapsed time, store the resolution timestamp in the summary and preserve whether the deadline had already passed. Never manufacture a customer reply. Render an unanswered closed ticket at two clock values and assert an identical terminal label. Also retain the existing test for an actual reply.

## 3. New tickets can skip investigation

**Impact.** An operator can close a fresh report and create a platform follow-up without first investigating it. The intended workflow requires **New → Investigating** before resolution.

Open a fresh **T-1042**. The status menu already offers **Resolved**. To isolate the server, run this request instead of submitting the form. It changes the local demo.

```js
await fetch('/api/tickets/T-1042/status', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    status: 'Resolved',
    prevention: 'Alert on repeated label purchase errors.'
  })
}).then(async r => [r.status, await r.json()])
```

**Expected.** HTTP 409, unchanged ticket and no follow-up. **Observed.** HTTP 200, an activity entry reading `New → Resolved` and a new item at [the follow-up endpoint](http://127.0.0.1:5173/api/follow-ups). A blank prevention field would trigger a separate validation failure and mask this defect.

**Cause.** [shared/tickets.ts](shared/tickets.ts) includes Resolved in the New transition list. [StatusForm.tsx](src/detail/StatusForm.tsx) and the API both use it. Hiding an option in the browser would leave the direct write possible.

**Fix and prevention.** Remove Resolved from the New list. Test the direct request with valid prevention text and assert that neither the ticket nor the follow-up collection changed. Keep the successful two-step resolution test as a control.
