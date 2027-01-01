# Changelog

All notable changes to `@supstack/cli` are documented here. The format is based
on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.20.0] (January 2027): medicine advice for a pair, retraction notice links, no rating beside a conflicting warning

Safety wording ruled by the pharmacist since 0.19.2, and the API fields the CLI
and the MCP server now show. One thing changes in how commands are called: a
flag that takes one value, such as `--medication`, is refused when it is given
twice with different values (see Changed).
Upgrade with `npm i -g @supstack/cli@latest` or `brew upgrade supstack`.

### Added

- **The medicine advice for a pair.** `supstack interactions --medication`
  prints the rows of the curated medicine table for a supplement and a
  medicine, with the grade where the row has one, the sentence to read first,
  the description, the recommendation and a route question where the medicine
  comes in more than one form. A row with no grade says "not graded", a row
  whose grade is not validated says so. For 373 of 844 table pairs
  (magnesium with levothyroxine) this was the only place with a row, and the
  command printed "not assessed" for them. The rows are also in `--json` and
  over MCP as `medicationWarnings`, each marked as `pair` or `enzyme` in
  `basis`.
- **"SupStack does not recommend this supplement to someone who takes this
  medicine."** `supstack interactions --medication` prints this line when the
  API sends `withheld`, the case where the site keeps a supplement from
  somebody on that medicine (no recommendation, no experiment). A reply
  without `withheld` is not a clearance, and the CLI says nothing about it.
- **A link to the retraction notice.** `supstack studies` prints the doi.org
  link of the notice beneath a retraction notice when the API has one. The
  notice kind (`retraction` or `expression_of_concern`) is in `--json` and over
  MCP as `retractionNoticeType`. An older API that omits both fields still
  works.
- **Medicine warnings when an experiment starts.** `supstack experiments start`
  prints the warnings the site shows about the product and your medicines,
  below the safety screen.
- **Your own medicines that must not be taken together.** `supstack profile`
  and the profile tools of the MCP server show the server's notice about two
  of your saved medicines.
- **Medicines passed to `supstack rate`.** A medicine among the supplements is
  named as a medicine, with its warnings above the grade, and is no longer
  listed as "Skipped unknown".
- **Conditions nothing checks are named.** The cloud stack commands and
  `track` print which of your saved conditions no check reads, with the
  server's sentence about them.
- **"Does not apply" in a check-in.** `supstack experiments` shows the answer
  a scale question accepts besides a number, where the server offers one.
- **Licence terms in the README.** The CLI and MCP server code is MIT. The
  SupStack data they retrieve is free for personal, research and
  non-commercial use, and commercial use needs a licence (Terms of Service
  section 8).

### Changed

- **No "high" safety rating beside a warning that conflicts with it.** For
  creatine, nicotinamide riboside, spearmint and vitamin D3 the API now sends
  `checkFirst`, the sentence to read first. Every command shows that sentence
  and leaves the rating word out, also in `--json` and over MCP. This covers
  `search`, `compare`, `research`, `export`, `interactions` and `recommend`.
  `compare` prints the API's note when there is no safety winner, never "tied".
- **A refusal because of a medicine lists every medicine.** When starting or
  restarting an experiment is refused because of a medicine, the CLI prints
  every paragraph the server sends, in the order it sends them: the reason,
  the note that a restart counts as a start, and the advice for each blocking
  medicine.
- **A repeated flag no longer loses a value.** Until now the last one won
  without a word. `--medication`, `--supplement`, `--route` and
  `--formulation` given twice with different values are refused, with the
  advice to run the command once for each. The list flags `--medications`,
  `--conditions`, `--goals` and `--current-supplements` add up. A script that
  repeats a single-value flag needs a change.
- **Updated packages.** `@modelcontextprotocol/sdk` 1.32 and `zod` 4.6, among
  others.
- **"No severity grade" instead of "awaiting review" where nothing is awaited.**
  `supstack recommend` labels an ungraded row with the review status
  `product-precaution`, `assessment-note` or `uncertain-significance` as "no
  severity grade". A held grade, or an older API without `reviewStatus`, keeps
  "not graded, awaiting review".
- **Product precautions and bleeding wording from the API.** Eight
  product-precaution pairs now arrive as one ungraded notice, tamoxifen-only
  rows no longer reach aromatase inhibitors, and the bleeding line reads "May
  increase bleeding risk". Enzyme warnings the site shows now reach the
  `interactions` answer, so a pair the site warns about no longer comes back
  with nothing.

### Fixed

- **One sentence, one grade.** `supstack interactions --medication` printed the same sentence as "severe" and as "critical" for a few
  critical pairs. It is printed once, as critical. The JSON output keeps both fields.
- **"Not assessed" no longer comes with a wrong reason.** `supstack interactions --medication` printed "medication not recognised"
  for every medicine that was not assessed, also for one we know and do not cover (bisoprolol). It now prints "not assessed", and
  the API's notice below names the medicine and says why.
- **Notices about a pair are printed.** `supstack interactions a b`, with and without `--pathway`, prints the API's
  `coverageNotice` and `medicineNotices` below the result. In `--json` and over MCP they are in `notices`.
- **`supstack recommend` says when an interaction is major or critical.** It prints the API's new `grade` before the warning. Until
  now a major interaction looked like a moderate one. With an API that does not send `grade`, nothing changes.
- **A safety sentence that belongs with a benefit is printed.** `search`, `research`, `compare`, `export` and `rate`, and their
  MCP tools, print the API's `benefitWarning` (today kava's liver sentence). They dropped it before.
- **A critical or major pair says what to do.** `supstack interactions --pathway` prints the pair's advice, `supstack research`
  prints the text of every severe medicine row (also beyond the first five), and `supstack recommend` no longer hides a warning
  that names an emergency.
- **A failed read never empties your stack.** `stack pull`, `push` and `sync` stop with "Could not read your stack, so nothing was
  changed" when the server's answer is not a stack.
- **A medicine group with commas in brackets stays one entry** in your profile: "Blood thinners (warfarin, apixaban)" was cut in two.
- **Advice rows keep their link.** A medicine row that is the advice for another row carries `adviceFor` in the JSON output and over
  MCP. Two rows can have the same medicine name, both are listed.
- **No letter grade beside a critical pair.** `supstack rate` prints the goal coverage score alone when the API sends
  `letterWithheld`.
- Unscored supplements: the CLI prints "not scored" for `scored: false` (and for `score: null`). The API now leaves `score` and `level` out for them. Releases up to 0.19.2 rejected the `null` it sent before, so their filtered `search` failed on an unscored result. They work again, with no evidence figure shown (`research` prints "evidence ?").

## [0.19.2] (15 November 2026): evidence notes, start and check-in states

Safety wording ruled by the pharmacist since 0.19.1. Nothing changes in how
commands are called. Upgrade with `npm i -g @supstack/cli@latest` or `brew
upgrade supstack`.

### Added

- **Evidence and uncertainty notes.** `supstack research` prints the
  pharmacist's scoped evidence and uncertainty notes for an entry, under their
  own heading. They are not adverse events and carry no grade, and an entry
  with none says nothing.

### Changed

- **MCP experiment tools relay three more states word for word.** Starting an
  experiment: a 409 `start_in_progress` (a start of this product is already in
  progress, nothing was created, do not start another) and a 500 with
  `started: false`, whose message says what is and is not confirmed saved (do
  not retry). Checking in: a 409 `experiment_incomplete` (the experiment cannot
  take a check-in yet, nothing was saved).

## [0.19.1] (12 November 2026): side-effect labels, dose-limit sources, lost-connection texts

Safety wording ruled by the pharmacist since 0.19.0. Nothing changes in how
commands are called. Upgrade with `npm i -g @supstack/cli@latest` or `brew
upgrade supstack`.

### Added

- **Side-effect frequency and severity words.** `supstack research` prints each
  side effect with its severity and frequency. The API now sends `very-rare`
  (strontium ranelate SJS/TEN only, "Very rare (fewer than 1 in 10,000 people)")
  and a `not-established` severity ("Severity not established", with the
  explanation in `severityNote`). A value the client does not know prints as
  not established, never as rare or mild.
- **Dose-limit source and scope.** Where the API sends them, `supstack
  research` prints the source of a dose-limit reference number and the
  pharmacist's sentence that the number is a reference, not a check of your
  own dose.

### Changed

- **A lost connection says what it means.** A timeout or network error on a
  read now prints "SupStack could not retrieve the current record. Refresh it
  before taking further action. Follow any safety advice already shown." On a
  submitted update (check-in, restart, correction) it prints "We could not
  confirm whether this update was saved. Refresh the record before trying
  again. Follow any safety advice already shown." Both in the CLI and in MCP
  tool errors.
- **`experiments list` on a product that cannot be restarted** shows the
  pharmacist's list-row text, which points to `experiments show` for the
  event-specific safety advice.

## [0.19.0] (10 November 2026): experiment safety, the safety screen, ungraded interactions

The first release since 0.18.2 (6 July 2026). It brings the CLI and MCP server
in line with the live API, which since then requires every safety question at
check-in and refuses a check-in that skips one, so **0.18.2 cannot complete a
check-in today**. Upgrade with `npm i -g @supstack/cli@latest` or `brew upgrade
supstack`.

### Added

- **New `experiments` commands**, also exposed as MCP tools where noted:
  - `experiments report <id>`: report a symptom or safety concern at any time,
    not only at a scheduled check-in (`supstack_experiment_report_safety`).
    `--clarify <reportNumber:questionId>` with `--kind` corrects one earlier
    saved answer.
  - `experiments restart <id>`: restart an experiment paused for safety, with
    the restart record the API requires (`--reviewer`, `--reviewed-on`,
    `--dose`, `--form`, `--plan`, and the safety screen answered again with
    `--screen`). Without `--screen` it prints what the restart needs
    (`supstack_experiment_restart`).
  - `experiments correct <id>`: correct a check-in answer chosen by mistake,
    submitted or not. It is not a clinical review
    (`supstack_experiment_correct`).
  - `experiments clarify-status <id>`: release a status hold with a definite
    pregnancy status.
- **The safety screen the server sends is printed** by `experiments start`,
  `check-in` and `list`, including a held restart and why it is held.
- **`profile set --smoking <never|former|current>`.** Smoking status is a
  population axis (it gates beta-carotene). Leaving it out keeps it unknown,
  and unknown is never read as a clean screen.
- **Provisional interaction grades.** A grade the API marks
  `gradeConfidence: 'provisional'` prints with its provisional note in text,
  JSON and MCP output, beside the unchanged severity.
- **Medicine notices and routes.** Interaction output carries the medicine's
  route and formulation, so tablet timing advice never prints for an injection.
- **Withheld and held entries say so.** The teen withheld-for-age notice, the
  dose-form gate's "held back" note with the profile link, and the pharmacist's
  notice where the API withholds a studied dose range.
- **A lost response is reported as unknown, never as saved or failed.** When
  a check-in, restart, correction or `track` dose log times out or loses its
  connection, the CLI prints the original error and then "We could not confirm
  whether this update was saved" (or the dose-entry version), and the JSON and
  MCP output carry `outcome: 'unknown'` with a read-back of what was sent.
- **`track` relays experiment holds.** A dose log for a supplement in a held
  experiment prints the hold, or says the hold state could not be read. Until
  this release the client dropped that part of the response.
- **Hidden dose sentences.** `research` accepts a `null` recommended dose
  where the pharmacist's ruling hides the legacy sentence, and prints the
  separate caveat or the "no dose assessment can be made" statement instead.
- **The MCP server identifies itself.** Requests from `supstack mcp` send
  `User-Agent: @supstack/cli/<version> (mcp)`, so API usage counts MCP and
  terminal use separately. Older versions report both as the CLI.
- **Check-in safety actions.** `experiments check-in` and `experiments show`
  print the API's new `safetyAction` first, before the routine "check-in
  recorded" line: an emergency instruction, an urgent same-day assessment, a
  pause to contact a clinician, or a monitoring note, depending on the answer.
  A pausing action means the experiment is paused, with no next check-in and
  no next dose. The MCP check-in tool tells the model to relay it first.
- **Safety questions are required, with a "not sure" answer.** `experiments
  check-in <id>` marks every safety question `(required)` and lists
  `not-sure` among its answers (`[yes | no | not-sure]`). The API refuses a
  check-in that skips one, and the CLI prints the missing questions. A
  `not-sure` answer prints that question's instruction as a precaution, under
  "Not sure: as a precaution (the experiment is not paused)". The MCP
  check-in tool tells the model to ask every safety question and never to
  answer one for the user.
- **Pharmacist ruling 198.** `experiments start` prints the safety
  instruction when a baseline answer stops the start (`409 start_blocked`), and
  baseline safety questions are now `(required)`. A `not-sure` answer follows
  the question: on a red flag it is an emergency, on an urgent sign a pause.
  Every pause prints the note that it applies to the optional supplement
  experiment only, and what a restart needs (`restartRequires`).

### Fixed

- **The anonymous key survives a read-only home.** On a home directory that
  cannot be written (a container, a sandboxed MCP host) the CLI minted an
  anonymous key, failed to save it, discarded it and sent the request without
  it, then minted again on the next request. The key is now kept for the life
  of the process, and concurrent first requests share one mint.
- **Ungraded interactions carry no grade.** A row the API marks ungraded or
  unassessed prints as such and never with a severity colour, and a missing
  assessment is never shown as an all-clear.
- **Experiment reads fail closed.** A safety read the CLI cannot parse is an
  error, not an empty result, and refusals print their text rather than raw
  problem codes.
- **Synergy cards print "not graded".** `interactions --supplements` no
  longer colours a synergy card `positive`. The API sends a card with
  `severity: null` and `reviewStatus: ungraded` since 10 October 2026
  (pharmacist ruling 379: nothing in those pairs is individually graded), and
  the schema accepts the null instead of throwing on every pair with a card.
- **`search --evidence` uses the site's evidence tiers.** It mapped
  `moderate` / `strong` / `very-strong` to `minEvidence` 4 / 6 / 8, while
  supstack.me labels ≥5 Moderate, ≥7 Strong, ≥8.5 Very Strong, so
  `--evidence strong` returned Moderate entries. It now sends 5 / 7 / 8.5.
  `emerging` still applies no filter, so it returns everything, unscored
  entries included, as before. The boundaries live once in
  `src/evidence-tiers.ts`, and the text output colours scores on the same tiers.

## [0.18.2] — MCP Registry namespace casing

### Fixed

- `mcpName` / `server.json` name is now `io.github.DrBaher/supstack` — the
  registry's GitHub-auth namespace grant is case-sensitive on the username
  (`io.github.DrBaher/*`), so the lowercase form 403'd on publish.

## [0.18.1] — MCP Registry metadata

### Added

- **`mcpName` field** (`io.github.drbaher/supstack`) in `package.json` — the
  official MCP Registry's npm-ownership proof — plus `server.json` (registry
  manifest, description ≤100 chars per registry validation) and `smithery.yaml`.
  No code changes; this release exists so the published npm package carries the
  registry metadata.

## [0.18.0] — `experiments abandon`

### Added

- **`supstack experiments abandon <id>`** — stop an in-progress experiment (sets it
  to `abandoned`, no verdict). A completed or already-abandoned one is rejected.
  Closes the experiment lifecycle (you could start but not stop one).
- **MCP tool `supstack_experiment_abandon`** — the same for agents. Server now
  exposes 21 tools.

Backed by `POST /me/experiments/[id]/abandon`.

## [0.17.0] — Stack metadata (dose / timing / brand)

### Added

- **`supstack stack add <slug> --dose --timing --brand`** — the local stack now
  carries per-supplement metadata, shown in `stack list` (e.g. `magnesium  400mg ·
  bedtime · Acme`). Re-adding a supplement merges new metadata without clobbering
  the rest.
- **`pull` / `push` / `sync` preserve metadata** both ways — local dose/timing/brand
  map to the cloud's dosage/timing/brandName and back.
- The `supstack_stack` MCP tool gains the same `dose`/`timing`/`brand` on `add`.

### Changed

- The local stack file format is now `{ supplements: [{ slug, dosage?, timing?,
  brand? }] }`. **Legacy slug-only files (`["magnesium", …]`) still read** and are
  upgraded in place on the next write — no migration needed.
- `stack list --json` (and the `supstack_stack` result) now returns objects
  (`{ slug, dosage?, … }`) instead of bare slug strings.

## [0.16.0] — Experiments: run the full N-of-1 loop

### Added

- **`supstack experiments start <supplement> <goal>`** — start an N-of-1
  experiment. With no `--answer`, it prints the baseline questions to answer; with
  `--answer id=value` flags it creates the experiment (and reports any still-missing
  required answers).
- **`supstack experiments check-in <id>`** — submit a check-in (`--answer id=value`,
  repeatable). With no answers it shows that check-in's questions. On the final
  check-in it prints the computed **verdict**.
- **`supstack experiments protocol <supplement> <goal>`** — preview the dosing,
  schedule, and baseline + check-in questions without starting anything.
- **MCP tools** `supstack_experiment_protocol`, `supstack_experiment_start`,
  `supstack_experiment_check_in` — agents can now drive the whole loop (preview →
  start with baseline → check in → verdict). Server now exposes 20 tools.

Backed by new public write endpoints (`POST /me/experiments`,
`/me/experiments/[id]/check-in`, `GET /me/experiments/protocol`).

## [0.15.0] — `interactions --medication`: supplement × drug checks

### Added

- **`supstack interactions <supplements...> --medication <drug>`** — checks **each**
  supplement against a medication and lists the matching drug-interaction warnings
  with clinical severity (red = major/severe/contraindicated). Answers "does my
  stack interact with lisinopril?". Works with a single supplement too.
- The `supstack_interactions` MCP tool gains the same `medication` mode (agents can
  now do supplement×drug safety checks).

## [0.14.0] — One-step completion install + Homebrew

### Added

- **`supstack completion install`** — detects your shell from `$SHELL`, writes the
  completion script, and wires your rc file with a single marked, idempotent
  `source` block (fish needs no rc edit — it auto-loads). **`completion uninstall`**
  removes it cleanly, preserving the rest of your rc file.

### Distribution

- **Homebrew** — `brew install drbaher/supstack/supstack` (tap
  [DrBaher/homebrew-supstack](https://github.com/DrBaher/homebrew-supstack)). The
  formula is bumped automatically on each release.

## [0.13.0] — `goals`: discover goal ids

### Added

- **`supstack goals [query] [--category <id>]`** — list the health goal ids (with
  names, grouped by category) that `rate` and `recommend` expect. Filter by a
  free-text query or a category.
- **MCP tool `supstack_goals`** — lets an agent map a user's plain-language goal
  ("sleep better") to the correct id before calling `supstack_rate_stack` /
  `supstack_recommend`. The `rate` tool description now points agents to it.

## [0.12.0] — Clearer `rate` output: what the grade means + inferred-goal flag

### Changed

- **`rate` now explains the grade.** The headline reads e.g. `Stack grade: D ·
  41/100 · weak match for your goals` instead of a bare `D (41/100)` — so the
  letter and number are meaningful on their own. (User feedback: an agent relayed
  "41/D" and the meaning was unclear.)
- **Inferred goals are flagged at the score and made actionable.** When goals
  weren't given, the headline says "…match for **inferred** goals", and a `⚠`
  block names the inferred goals and shows how to pass `--goals` for a tailored
  score.
- The grade response now carries `ratingLabel` (Excellent | Strong | Fair | Weak |
  Poor) and a self-contained `summary` sentence. The `supstack_rate_stack` MCP
  tool description now instructs agents to relay the `summary` (not the bare
  score/letter) and to state whether goals were given or inferred.

Backed by the `/api/v1/stack/grade` `ratingLabel`/`summary` fields.

## [0.11.1] — Docs: list `supstack_rate_stack` in the MCP toolset

### Docs

- README's MCP read-only tool list now includes `supstack_rate_stack` (added in
  0.11.0). No code change.

## [0.11.0] — `rate`: grade your stack

### Added

- **`supstack rate [supplements...]`** — grade a stack **A–F** (and 0–100) by how
  well it covers your goals, with a per-goal coverage bar and the gaps. Supplements
  default to your local stack (`--cloud` for your synced stack, or pass slugs
  explicitly). Goals come from `--goals`, else your account goals when signed in,
  else they're inferred from the stack itself.
- **MCP tool `supstack_rate_stack`** — the same grading exposed to agents (pass
  `supplements` and/or `goals`, or omit to grade the local stack / infer goals).
- Shell completion for `rate` — supplement slugs as positionals and goal ids
  after `--goals`.

Backed by the new public `GET /api/v1/stack/grade` endpoint, so the CLI grade
matches the website's StackGradeCard exactly (one shared coverage algorithm).

## [0.10.1] — Consistent exit codes for CLI-usage errors

### Fixed

- Commander's own usage errors (unknown command, unknown/missing option, missing
  or excess arguments) now exit with **`6` (invalid input)** — the same code as a
  schema validation error — instead of a generic `1`. `--help` / `--version` still
  exit `0`, and bare `supstack` (no command) still shows help and exits `1`. Closes
  a gap where a script branching on exit codes saw `6` for some bad-input cases and
  `1` for others.

## [0.10.0] — Authenticated MCP tools + colour polish

### Added

- **Account-scoped MCP tools.** The MCP server now exposes the authenticated
  operations to agents, alongside the 8 read-only tools: `supstack_recommend`,
  `supstack_profile_get` / `supstack_profile_set`, `supstack_experiments_list` /
  `supstack_experiments_get`, `supstack_track_log`, `supstack_track_adherence`
  (cloud stack pull/push/sync was already reachable via `supstack_stack`). They
  require the user to be signed in (`supstack login` / `SUPSTACK_TOKEN`) and
  return a clear "not logged in" error otherwise. Mutating tools (`profile_set`,
  `track_log`) carry `readOnlyHint: false`.
- **`--color` / `--no-color` flags** (in addition to `NO_COLOR` / `FORCE_COLOR`)
  to force colour on through a pipe or off in a TTY. Resolved before any output
  and position-independent.
- A **404 hint** in error output pointing at `supstack search` to find valid slugs.

### Changed

- The "good" tier now renders in **green** (aligning with the web app's
  evidence colours): strong evidence (≥8/10) in `search`, positive interactions,
  and ≥90% adherence (overall + per-supplement).

## [0.9.0] — CLI polish: dynamic completion, exit codes, help examples

### Added

- **Dynamic shell completion.** The bash/zsh/fish scripts now forward the typed
  line to a hidden `supstack __complete`, which offers context-aware candidates:
  top-level commands, sub-actions (`stack <TAB>` → `add remove …`), **supplement
  slugs** where a slug is expected (`research`/`compare`/`interactions`/`stack
  add`/`track log`), and **goal ids** after `search --goal`. Slug/goal lists are
  fetched once and cached under `~/.supstack/completion/` (24h TTL).
- **`supstack completion refresh`** — pre-warm / refresh the completion value cache.
- **Semantic exit codes.** Failures now exit with a code by kind: `2` auth, `3`
  not-found, `4` rate-limited, `5` network/timeout, `6` invalid input (`1`
  otherwise). Documented in the README; applied to every command path.
- **Usage examples in `--help`** for the major commands (`search`, `stack`,
  `interactions`, `compare`, `research`, `studies`, `recommend`, `profile set`,
  `track log`, `experiments list`, …).

### Fixed

- Completion scripts are robust on **macOS's bash 3.2**: the bash script reads
  candidates via a `read` loop so a non-default `IFS` can't corrupt the quoted
  `"${COMP_WORDS[@]:…}"` array-slice expansion (a bash 3.2 quirk that previously
  mangled the forwarded tokens).

### Notes

- Completion runs side-effect-free: it never mints/persists an anonymous API key,
  and a cold-cache fetch is bounded (TAB stays responsive; degrades to "no
  suggestions" offline).

## [0.8.2] — Audit-deferred hardening

### Fixed

- **`track adherence` timezone alignment** — the CLI now sends its local calendar
  date (`&today=YYYY-MM-DD`) so the server's adherence window and streak line up
  with the local dates `track log` writes, avoiding a TZ-boundary off-by-one.
- **Adherence bar no longer throws** on a rate slightly above 1.0 (e.g. a
  post-backfill `takenDays` briefly exceeding the window): the filled-cell count
  is clamped to `[0,12]` so `'░'.repeat()` can't get a negative count.
- **Anonymous instant-token mint backs off instead of latching** — a failed mint
  (offline) now retries after a 60s cooldown rather than disabling anon-token
  minting for the life of the process, so a long-lived `mcp` server that regains
  connectivity mints on a later request.

### Internal

- Added formatter tests (`runAdherence`, `runTrackLog`, `runProfileShow`,
  `runExperimentsList`) covering empty/populated/null rendering paths.

## [0.8.1] — Error-handling fix

### Fixed

- Account commands (login/logout/whoami/profile/recommend/experiments/track) now
  route errors through the shared formatter: a clean message + the 401 "run
  supstack login" hint, and — importantly — **machine-readable `{ error }` output
  in `--json` mode** (previously these 7 commands printed a bare line on error,
  bypassing the structured-error contract).
- `experiments show --json` now wraps its object as `{ experiment }` (consistent
  with `experiments list`).

## [0.8.0] — Adherence tracking (Phase 2)

### Added

- **`supstack track log [supplement]`** — log a dose (today/taken by default).
  No supplement = log your whole stack for the day. `--block`, `--date`, `--skip`.
- **`supstack track adherence`** — your adherence rate, current streak, and a
  per-supplement breakdown over the last `--days` (default 30). Implicit-miss:
  un-logged scheduled doses count as missed.

## [0.7.0] — Experiments (read)

### Added

- **`supstack experiments list`** — list your N-of-1 experiments (supplement × goal,
  status, check-in progress, verdict). `-s/--status` to filter, `--json`.
- **`supstack experiments show <id>`** — one experiment in detail: status, verdict
  + summary, and your check-in responses.

## [0.6.0] — Personalized recommendations (Phase 2)

### Added

- **`supstack recommend`** — personalized supplement recommendations computed
  from your **saved goals + cloud stack** (no arguments needed; requires
  `supstack login`). Shows a composite score, the driving goal, evidence, and
  any safety/interaction warnings. `-n/--limit` and `--json` supported.

## [0.5.0] — Profile (Phase 2, Increment C)

### Added

- **`supstack profile`** — view your health profile (age, sex, weight,
  conditions, medications, goals). Requires `supstack login`.
- **`supstack profile set`** — update profile fields:
  `--age`, `--sex`, `--weight`, `--weight-unit`, `--conditions`, `--medications`,
  `--goals` (comma-separated lists). Only the flags you pass change; the rest are
  left as-is. `--json` supported on both.
- **`supstack profile clear`** — delete your health profile.

## [0.4.0] — Cloud stack sync (Phase 2, Increment B)

### Added

- **`supstack stack pull | push | sync`** — sync your supplement stack with your
  account (requires `supstack login`):
  - `pull` — replace the local stack with your account's stack.
  - `push` — make your account's membership match local (keeps existing dosage/
    timing/brand for supplements that stay; drops those not in local).
  - `sync` — additive merge: union of local + cloud, saved to both. **Never drops
    or flattens** — existing cloud metadata (dosage/timing/brand) is preserved.
- Exposed through the MCP `supstack_stack` tool too, so an agent can sync a
  logged-in user's stack.

## [0.3.0] — Accounts (Phase 2, Increment A)

### Added

- **`supstack login`** — sign in to your SupStack account via a device-code flow
  (gh-style): the CLI shows a one-time code, opens the browser to `/activate`,
  and finishes automatically once you approve. The token is stored in
  `~/.supstack/config.json` (`0600`) and sent as `Authorization: Bearer`.
- **`supstack logout`** — revoke this device's token server-side and clear it.
- **`supstack whoami`** — show the signed-in account (`--json` supported).
- **Anonymous instant-token** — on the first read with no key configured, the
  CLI mints an anonymous token and persists it, so reads carry a stable per-key
  identity (better rate limits) with zero friction. Opt out with
  `SUPSTACK_NO_UPDATE_CHECK`'s sibling `SUPSTACK_NO_ANON_TOKEN`.

### Configuration

- `SUPSTACK_TOKEN` — override the stored account token.
- `SUPSTACK_NO_ANON_TOKEN` — disable auto-minting of the anonymous token.

## [0.2.1] — Polish

### Fixed

- **`stack` slug normalization** — `stack add` now lowercases and trims slugs
  (the API rejects non-lowercase slugs with HTTP 400). Previously
  `stack add Magnesium` stored an unusable slug that `export` then silently
  dropped; case variants also created duplicate entries.

### Changed

- **Evidence-score display** — `research`, `search`, and `compare` now show the
  score as `X/10` (matching `export`), instead of a bare, scale-ambiguous number.
- **`--json` errors are machine-readable** — in `--json` mode, failures emit a
  structured `{ "error": { type, message, ... } }` to stderr instead of prose, so
  scripts and agents can parse them. stdout remains the data channel.

## [0.2.0] — Hardening release

### Added

- **`--timeout <seconds>`** global flag (and `SUPSTACK_TIMEOUT`) to tune the
  per-request deadline.
- **`-q, --quiet`** global flag to silence the update notice.
- **`supstack completion <bash|zsh|fish>`** — prints a shell completion script.
  The command list is generated from the capability registry, so it can't drift.
- **Update notice** — a once-a-day, time-boxed "newer version available" nudge
  with zero new dependencies. Silent for non-TTY, `--json`, `--quiet`, `mcp`,
  CI, and opt-out via `SUPSTACK_NO_UPDATE_CHECK` / `NO_UPDATE_NOTIFIER`.

### Fixed

- **Request timeout** — `fetch` had no timeout; a hung connection could block
  the CLI (and an MCP agent's tool call) indefinitely. Each attempt now runs
  under a 20s abort deadline and is retried like a network error.
- **Cache-key identity** — cache keys now fold in an identity segment (`anon`
  vs a one-way key fingerprint) so anonymous and per-key responses can never
  share a slot. Prevents cross-account cache bleed once authenticated responses
  exist.
- **`Retry-After`** — now honours both the delay-seconds and HTTP-date forms
  per RFC 7231.
- **MCP errors** — invalid tool arguments return a readable
  `Invalid arguments: <path>: <message>` instead of a raw `ZodError` JSON blob.

### Changed

- **Bounded response cache** — the on-disk cache is capped; the oldest entries
  are pruned on write so it can't grow without limit.
- **Directory permissions** — `~/.supstack` (and subdirectories) are created
  `0700`; existing `0755` directories are repaired best-effort. The API-key file
  was already `0600`.
- **Engines** — minimum Node bumped to `>=20` (Node 18 is end-of-life). CI now
  tests on Node 20, 22, and 24.

### Infrastructure

- Releases are published from CI with **npm provenance** (verifiable supply-chain
  attestation) on a `v*` tag.

## [0.1.0] — Initial public release

- Evidence-based supplement intelligence as a CLI and an MCP server, built on one
  capability registry so both surfaces stay in sync. Thin client over the public,
  read-only SupStack API (no account required).
- Capabilities: `research`, `search`, `compare`, `studies`, `interactions`
  (`--pathway`), `stack` (local), `export`, `define` — plus an stdio MCP server
  exposing the same eight as tools, and `auth` / `cache` maintenance commands.

[0.8.1]: https://github.com/DrBaher/supstack-cli/releases/tag/v0.8.1
[0.8.0]: https://github.com/DrBaher/supstack-cli/releases/tag/v0.8.0
[0.7.0]: https://github.com/DrBaher/supstack-cli/releases/tag/v0.7.0
[0.6.0]: https://github.com/DrBaher/supstack-cli/releases/tag/v0.6.0
[0.5.0]: https://github.com/DrBaher/supstack-cli/releases/tag/v0.5.0
[0.4.0]: https://github.com/DrBaher/supstack-cli/releases/tag/v0.4.0
[0.3.0]: https://github.com/DrBaher/supstack-cli/releases/tag/v0.3.0
[0.2.1]: https://github.com/DrBaher/supstack-cli/releases/tag/v0.2.1
[0.2.0]: https://github.com/DrBaher/supstack-cli/releases/tag/v0.2.0
[0.1.0]: https://github.com/DrBaher/supstack-cli/releases/tag/v0.1.0
