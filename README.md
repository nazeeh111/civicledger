# CivicLedger

Trace U.S. federal contract actions from an agency to an award, recipient and source record. CivicLedger combines a public explorer, a reproducible DuckDB/dbt warehouse and a separate entity-linkage review study.

[Open the explorer](https://civicledger.nazeeh1.chatgpt.site) · [Analytical findings](docs/EDA.md) · [Three case studies](docs/CASE_STUDIES.md) · [Linkage research](docs/LINKAGE.md) · [SQL cookbook](docs/SQL_COOKBOOK.md)

The released Nuclear Regulatory Commission snapshot covers **4,683 contract actions across FY2022–FY2024**. Its net obligations are **$548,751,367.35**, which records commitments rather than cash paid.

<picture>
  <source media="(max-width: 600px)" srcset="docs/presentation/ledger-mobile.png">
  <img src="docs/presentation/ledger.png" alt="All 37 retained actions for one NRC award contribute to an in-window cumulative commitment ledger. P00050 is a negative 1,335,317.53 dollar adjustment. Positive commitments plus signed reductions reconcile to 53,852,868.10 dollars; these are not cash payments or evidence of wrongdoing.">
</picture>

**Keep the reduction in the sum.** Follow a real signed modification to its award, recipient and retained source record, then reopen the actual filtered investigation and independently recompute all 37 actions. [Complete worked artifact](docs/presentation/worked-example.zip) · [Source, SQL, accounting and limits](docs/presentation/README.md).

[Earlier explorer overview](docs/screenshots/overview.jpg) remains separate. The worked ZIP preserves the earlier explorer, its own reader and its pinned warehouse. Open its investigation in that bundled reader. The instructions below use the current source tree.

## Explore a conclusion, then inspect its evidence

The snapshot contains 1,588 awards and 537 legal recipient identifiers. Recorded negative adjustments total **−$17,977,335.52**. The three annual net totals reconcile to USAspending's transaction-level aggregate to the cent using identical agency, award-type and action-date filters.

Follow the agency to an award and its recipient. Inspect signed modifications, source links and cumulative in-window commitments. Compare industry peers, read every denominator and open the SQL behind the measures. Export a case dossier or a short decision memo. No account or API key is needed for the public explorer.

### Check an adjustment in the current explorer

From the repository root, serve the [static release](app/README.md) with `python3 -m http.server 8080 --bind 127.0.0.1 --directory app/dist`. Open [Money explorer](http://127.0.0.1:8080/#explorer) and leave all three years selected.

1. Search for `P00050`. Two awards contain that modification number. Open **31310018F0052** to restrict the selection to one award.
2. In **Signed action ledger**, show **Reductions**. The two rows retain their surrounding balances. On 25 May 2023 a reduction of **$1,335,317.53** took the running commitment from $35,130,691.72 to $33,795,374.19.
3. Use **Go to notes**, write a question, then **Save investigation**. Reload the page and **Open investigation**. The browser checks the source and recomputes all **37** actions totaling **$53,852,868.10**. The reductions filter only changed the timeline display.
4. For the signed source rows, use **Export 37 actions and notes**. That dossier includes your notes. Check for private material before sharing. A fixed case study still exports the full cohort supporting its denominator.

Static saves need HTTPS or localhost and the exact same four published evidence files. Local warehouse saves require their own pinned generation. The separately hosted site may serve an earlier edition.

Entity ambiguity is handled explicitly. All released transactions have UEIs, so the live data require no speculative name merges. Same-name records with different identifiers stay separate. A separate masked-identifier experiment evaluates exact matching, normalized matching, a Splink/Fellegi–Sunter baseline, calibration and review allocation. Synthetic spelling perturbations are labeled separately from observed-data results.

The original workflow prioritizes identity reviews by the expected change in a downstream concentration or ranking decision. It samples valid whole-cluster partitions and conditions those scenarios on review answers. It does not independently flip pairwise matches into inconsistent clusters. Experiments compare random, uncertainty-only and decision-sensitive review under equal budgets. See the research report for results and limits, including the small number of natural positive test pairs.

## Rebuild the released snapshot

Current source is an unreleased `1.0.1.dev0` generation; the published v1.0.0 release retains its own behavior and evidence. Requirements: Python 3.12 or 3.13, Node.js 20+, and the free [uv](https://docs.astral.sh/uv/) package manager. No billed APIs or credentials.

```sh
git clone https://github.com/nazeeh111/civicledger.git
cd civicledger
uv sync --frozen --extra test
uv run python -m civicledger.reproduce --test
uv run python -m civicledger.workspace --port 8000
```

Open `http://localhost:8000`. The default command stages the minimized CSV and its SHA-256 manifest, rebuilds SQL tables and dbt models, reruns EDA and linkage experiments, regenerates explorer projections, and runs tests before atomically publishing one local generation. It refuses a CSV whose hash differs from its manifest. No network data retrieval is needed for this path after installing dependencies.

To retrieve a **new** source snapshot:

```sh
uv run python -m civicledger.reproduce --refresh --test
```

Historical records can be revised by the source, so a fresh retrieval can produce different totals. Each refresh retains a new raw directory, request body, retrieval timestamp, original ZIP/CSV hashes and source revision fields. The public CSV removes unnecessary addresses, telephone/fax fields, officer names/pay and whole descriptions containing contact details. Original full-field raw archives remain local and are excluded from Git and the public release. Their hashes and acquisition code are included. The source is public USAspending data; no personal credential is required.

The local workspace verifies and pins one generation for the entire browser session. Save a filtered investigation as JSON and reopen it in the same generation; its source, query identity, selected records and metrics are checked before restoring the view. The notes field records questions and conditional identity previews remain explicitly hypothetical. Reopening against a different generation is refused. To reopen a saved investigation after a newer build, use the generation ID in its `source` field: `uv run python -m civicledger.workspace --generation GENERATION_ID`. The workspace validates that retained generation and does not change the current pointer. To rebuild only the warehouse while reusing matching report and linkage evidence, run `uv run python -m civicledger.warehouse`. The previous complete generation remains available if a staged build fails. The workspace serves only declared files whose hashes match the verified generation; unexpected public files, symbolic links, or public files over 16 MiB stop publication. Older local generations lacking the complete public and case-evidence manifest are refused by this reader; inspect them only with their corresponding older reader rather than silently treating them as verified. Hashes detect changes but do not authenticate who created the data.

For a faster warehouse/report iteration, `--skip-linkage` retains the existing linkage evidence. Do not use that option when changing linkage inputs for a release. A full release uses the default complete rebuild.

## Warehouse and analysis

| Layer | Grain and purpose |
|---|---|
| `data/raw/<snapshot>/` | Local-only original response/archive receipts; never silently rewritten |
| `data/processed/transactions.csv` | One minimized source transaction in the retrieved snapshot |
| `fact_transactions` | Typed incremental obligations, dates, identifiers, competition, revisions and lineage |
| `dim_recipient_history` | Observed identifier/name/parent/location attribute bundles |
| `mart_awards` | Aggregated in-window flows plus a separately selected latest reported award stock |
| dbt analytical models | Recipient-year cohorts, one observation per award-year, peer rates and revision lags |
| `data/reports/` | Census EDA, award-cluster resampling and three source-traceable cases |
| `data/linkage/` | Identifier-masked features/labels, benchmark predictions, valid-partition experiments |
| `app/dist/` | Public static explorer and its exact projected evidence |

The SQL uses window functions, conditional aggregates, joins across grains, observed attribute histories, cumulative obligations, peer concentration and within-window recipient entry/exit. See [SQL_COOKBOOK.md](docs/SQL_COOKBOOK.md) and [DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md). The query profiles report actual local timings and plans on this bounded cohort. They do not establish large-scale performance.

HHI (Herfindahl–Hirschman index) is 10,000 times the sum of squared shares. This release uses nonnegative recipient-year **net balances** for concentration weights, while retaining every signed action in spending totals. Competition exposure and September shares use **gross positive action obligations**. These denominators answer different questions and are labeled in the explorer.

The independent EDA also compares reported-parent conventions and resamples whole awards to examine year-end composition sensitivity. The resampling ranges are not confidence intervals for the observed census and do not identify causal effects.

## What the data cannot establish

USAspending transactions are not OCDS tender/bid data. This release cannot calculate bid-price gaps, disqualified bids, late submissions or tender-window indicators. An offer count is only a reported field, not a full bidder register. [INDICATORS.md](docs/INDICATORS.md) documents the prerequisite audit against Cardinal and Open Contracting Partnership methods.

The source can revise prior transactions. Action-date histories in a current snapshot are not as-of historical database snapshots. First/last observation in FY2022–24 is not supplier formation/exit or full contract history. Reported parent attributes are not verified beneficial ownership. High spending, low competition and unusual timing can have lawful ordinary explanations.

There are no adjudicated misconduct labels. CivicLedger never reports fraud-detection accuracy, alleges corruption, or treats anomaly scores as proof of wrongdoing.

## Validation and release

See [RELEASE.md](docs/RELEASE.md) for the checked version, exact commands, limitations and release links. CI repeats the offline rebuild and checks from the minimized public snapshot. Raw-provenance checks run when the intentionally excluded originals are locally available and otherwise report an explicit skip.

## Foundations and license

DuckDB and dbt implement the warehouse; [Splink](https://github.com/moj-analytical-services/splink) executes the probabilistic baseline. The explorer renders the SQL outputs directly. [USAspending source contracts](https://github.com/fedspendingtransparency/usaspending-api) define the retrieved fields, and [OCP methodology](https://www.open-contracting.org/resources/red-flags-in-public-procurement-a-guide-to-using-data-to-detect-and-mitigate-risks/) informs the prerequisite audit. Exact inspected source revisions are recorded in `docs/source-revisions.json`.

Code: [MIT](LICENSE). USAspending source implementation is CC0; source data are attributed to the U.S. Department of the Treasury/USAspending. Upstream software and documentation retain their respective licenses. No upstream code or OCP narrative is represented as an original CivicLedger method.
