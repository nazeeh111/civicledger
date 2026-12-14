# CIVICLEDGER explorer

The browser reads four local evidence files. No account, API key, analytics or live procurement feed is involved. Fonts are bundled with their open licenses. To open the checked-in edition, run `python3 -m http.server 8080 --bind 127.0.0.1 --directory app/dist` from the repository root. Visit [Money explorer](http://127.0.0.1:8080/#explorer).

**Save investigation** captures the selected fiscal year, search, recipient or award, notes, one optional identity preview, exact transaction IDs and metrics. **Open investigation** recomputes the selection and refuses changed claims before replacing the draft. Saving and reopening work in two editions.

| Edition | File schema | Required evidence |
|---|---|---|
| Static release | `civicledger-snapshot-v1` | Same snapshot, CSV identifier and SHA-256 of each fetched JSON file, computed locally with [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest) over HTTPS or localhost |
| Verified warehouse | `civicledger-investigation-v1` | Same verified generation, source and query. Use `python -m civicledger.workspace --generation GENERATION_ID` for a retained generation. |

The two editions do not substitute for one another. A matching digest describes the files used. It cannot prove who published them. Keep the original edition alongside your save. Notes are plain text inside each save and explorer action dossier. The action dossier includes source rows for independent inspection and cannot be reopened as a saved selection.

For a new local generation with the installed Python dependencies, run

```sh
python -m civicledger.warehouse
python -m civicledger.workspace --port 8080
```

The warehouse supplies `data.json`, the linkage analysis supplies `linkage.json`, and the statistical report supplies `reports.json` and `cases.json`. The app does not fetch current USAspending records at runtime. Official evidence links open the public source record.

## Verification

```sh
node --check app/dist/app.js
node app/check-data.mjs
```

The aggregation check initializes the actual current app code against the published snapshot in a minimal DOM environment. It checks annual net obligations, HHI, top-four shares, competition classification, historical recipient attribution, fixed-scope case dossiers, and one-at-a-time conditional identity previews. It also reconciles all 4,683 running balances against DuckDB, checks two awards sharing a modification number, tests an empty scope, refuses changed source proofs and delayed imports, and compares the selected dossier to the saved IDs. The [browser check](../tests/investigation.browser.cjs) exercises both editions with keyboard navigation, downloads, file reopening, responsive layouts and axe checks. See the [workflow](../.github/workflows/verify.yml) for the pinned browser dependencies and server commands.

## Interpretation

Fiscal-year controls filter the transaction ledger and recipient totals. Fixed analytical cases, full-cohort statistical working papers, and the identifier-masked research experiment retain their explicitly labeled scopes. A case dossier always contains the complete case cohort, independently of hidden explorer filters, so its denominator and cited evidence can be reproduced.

A search identifies matching **awards** by any retained action in the chosen years. The signed ledger starts from zero at the window boundary. Within an action date, warehouse revision timestamp and transaction ID break ties. Those timestamps describe later source revisions and cannot establish the exact sequence of events. A timeline filter leaves the running balances, signed totals and exported selection intact.

A recipient ledger includes any award with an action attributed to that recipient. For awards that change recipient, the row shows attributed amounts and actions; the full award detail preserves the recipient reported on every transaction. Cumulative amounts begin at the retained window boundary, not award inception.

Identity controls preview one conditional pair decision at a time over the model's consistent partitions, with other components unresolved. Selecting another preview clears the first. Conditional HHI means and modal sampled review rankings are not additive pairwise effects or a joint adjudicated partition. The operational review queue remains empty when reliable source identifiers resolve the cohort; masked-identifier experiments remain visibly separate.

Public descriptions are the warehouse's minimized export. Full-field raw archives remain local; the release retains retrieval metadata, source checksums, and acquisition code.
