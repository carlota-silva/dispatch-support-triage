# Minimal reproduction for an engineering handoff

Copy this block into the issue. Replace the bracketed prompts and remove anything that identifies a shopper. Use a test store for actions that could issue refunds or buy labels.

```markdown
### [Ticket ID] — [Action and observed failure]

**Impact** [Who is blocked, how many orders, deadline and available workaround]
**Environment** [Channel, integration, region, relevant setting and build if known]
**Observed at** [UTC timestamp]
**Precondition** [Smallest dataset or account state needed]

**Steps to reproduce**
1. [Start from a known state.]
2. [Perform one action.]
3. [Inspect one observable result.]

**Expected** [Specific result]
**Actual** [Exact error or output]
**Frequency** [Failures / attempts]
**Control** [Change one variable and record the outcome]

**Correlation ID** [Trace identifier]
**Evidence** [Redacted request, response code and relevant log line]
**Next check** [One question the evidence has not answered]
```

## Worked example · T-1052

**Impact** A warehouse import shifts the fields after the business name. Staff must correct the file before importing.

**Environment** Orders export, CSV, UTF-8. Use a test store with one order and 12 export columns.

1. Set the order’s business name to `Moss, Studio`.
2. Export that order as CSV.
3. Read the header and data row with a CSV parser using the same delimiter and quote settings.

**Expected** Both rows have 12 fields. The business name occupies one field.

**Reported** The data row has 13 fields. The header has 12.

**Control to run** Repeat with `Moss Studio`. Compare the raw exported lines before opening a spreadsheet.

**Evidence** `req_1052_dispatch` · `export.row expected_columns=12 actual=13`

**Next check** Does the raw export quote the name containing the comma? The field counts alone don’t establish where the extra split occurred.
