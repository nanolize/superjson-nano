<p>
  <img src="https://raw.githubusercontent.com/flightcontrolhq/superjson/84d65e855e723f230d496e993611415d383ae9ab/docs/superjson-banner.png" alt="superjson" width="460" />
</p>

# superjson-nano

[![nanolized by nanolize](https://img.shields.io/badge/nanolized_by-nanolize-76B900?style=flat&labelColor=050607)](https://nanolize.github.io/nanolize-project-page/)
[![Upstream](https://img.shields.io/badge/upstream-flightcontrolhq%2Fsuperjson%4084d65e85-050607?style=flat&labelColor=16181B)](https://github.com/flightcontrolhq/superjson/tree/84d65e855e723f230d496e993611415d383ae9ab)
[![Source Tokens](https://img.shields.io/badge/source_tokens-%E2%88%9231.4%25-76B900?style=flat&labelColor=050607)](#2-size--scope-breakdown)
[![Behavior Checks](https://img.shields.io/badge/behavior_checks-10%2F10_pass-76B900?style=flat&labelColor=050607)](#3-verification--benchmarks)
[![License](https://img.shields.io/badge/license-MIT-4C7614?style=flat&labelColor=050607)](LICENSE)
[![Verification Demo](https://img.shields.io/badge/demo-verification_report-76B900?style=flat&labelColor=050607)](https://nanolize.github.io/nanolize-project-page/results/superjson/)

A [*nanolize*](https://nanolize.github.io/nanolize-project-page/) rewrite of [`flightcontrolhq/superjson`](https://github.com/flightcontrolhq/superjson/tree/84d65e855e723f230d496e993611415d383ae9ab) at commit `84d65e85` — **31.4% fewer source tokens** (`12,064 → 8,271`, `−41.1%` code lines), keeping all **9 / 9 capabilities** and passing all **10 / 10 frozen behavior checks** and **5 / 5 installation checks**.

> The original upstream README is preserved in [`README.md`](README.md). To inspect the exact rewrite diff against the upstream snapshot, run `git diff ad9ae4f5 b77a9117` (the upstream snapshot and the rewrite, the first two commits of this repository).

---

## 1. Nanolization Summary

| Field | Value |
|---|---|
| **Upstream Repository** | [`flightcontrolhq/superjson`](https://github.com/flightcontrolhq/superjson) |
| **Base Commit** | [`84d65e855e723f230d496e993611415d383ae9ab`](https://github.com/flightcontrolhq/superjson/tree/84d65e855e723f230d496e993611415d383ae9ab) (`84d65e85`) |
| **License** | MIT License ([`LICENSE`](LICENSE)) |
| **Domain / Language** | Extended JSON serialization (`Date`, `Set`, `Map`, `BigInt`, `RegExp`, typed arrays, cycles, custom classes) · TypeScript |
| **Scope** | `all` — **9 / 9** capabilities retained & verified (`0` dropped) |
| **Source-Only Size** | `12,064 → 8,271` tokens (**−31.4%**, 68.56% retained) · `1,906 → 1,123` lines (**−41.1%**) · `14 → 10` files |
| **Job-Reported Size (incl. JSON data fixture)** | `385,273 → 378,892` tokens (**−1.7%**, 98.34% retained — dominated by `src/non-deduped-cal.json`, `370,614` tokens, carried unchanged) |
| **Kept Verbatim** | `0` source files carried explicitly (`src/non-deduped-cal.json` data fixture unchanged) |
| **Behavior Checks** | **10 / 10 passed** (`99` test cases; verified against upstream Vitest suite & benchmark script) |
| **Installation Checks** | **5 / 5 passed** (TypeScript build, package exports, import) |
| **Performance Criteria** | Not measured (`performance=off`) |
| **Run Status** | `succeeded` (no gaps; see [Section 4](#4-verification-scope--known-gaps)) |
| **Harness & Agent** | *nanolize* (`main@e79de5dd`, v0.8.0) · Claude Fable 5.2 (`effort=high`, `scope=all`, `unattended=on`, `pair=on`, `parallel=on`, `untested=rewrite`) · `2026-12-02` |
| **Interactive Demo** | [nanolize.github.io/nanolize-project-page/results/superjson/](https://nanolize.github.io/nanolize-project-page/results/superjson/) |

---

## 2. Size & Scope Breakdown

Measured across source and configuration files (excluding tests; tiktoken `cl100k_base`):

| Category | Files (Orig → Nano) | Lines (Orig → Nano) | Tokens (Orig → Nano) | Token Change |
|---|---:|---:|---:|---:|
| **Rewritten source code (TS/JS)** | 14 → 10 | 1,906 → 1,123 | 12,064 → 8,271 | **−31.4%** |
| **Large JSON test/benchmark fixture** (`src/non-deduped-cal.json`) | 1 → 1 | — | 370,614 → 370,614 | 0.0% |
| **Job-reported total** (incl. JSON fixture & config) | — | — | 385,273 → 378,892 | **−1.7%** |

- Four helper/registry files (`src/class-registry.ts`, `src/custom-transformer-registry.ts`, `src/double-indexed-kv.ts`, `src/util.ts`) were consolidated into the remaining `10` source files (`src/` + `benchmark.js`).
- `src/non-deduped-cal.json` (`370,614` tokens, 96.2% of the raw job-reported denominator) is a benchmark JSON data fixture preserved identically in delivery; excluding it gives the **−31.4%** source-code reduction (`12,064 → 8,271` tokens).

---

## 3. Verification & Benchmarks

### 3.1 Run Verification Summary

| Verification Track | Result | Notes |
|---|---|---|
| **Frozen behavior checks** | **10 / 10 pass** | `99` Vitest test cases + benchmark output comparison |
| **Installation checks** | **5 / 5 pass** | `tsc` build and ESM module imports pass cleanly |
| **Performance criteria** | Not measured | `performance=off` for the 2026-12-02 benchmark batch |

### 3.2 Post-Delivery Equivalence Reference

- The interactive project-page demo at [nanolize.github.io/nanolize-project-page/results/superjson/](https://nanolize.github.io/nanolize-project-page/results/superjson/) verifies **6 / 6 byte-identical** outputs (Dates/Sets/Maps/BigInt, round-trip `stringify`/`parse`, `NaN`/`URL`/`Error`, cyclic references & deduplication, custom classes/transformers, and prototype-pollution refusals) and Node benchmarks (`0.90×`–`0.98×`) against commit `84d65e85`.

---

## 4. Verification Scope & Known Gaps

*nanolize* reports verification outcomes and boundaries explicitly rather than claiming complete equivalence:

- **Run status**: `succeeded` (`0` recorded gaps; all `9 / 9` capabilities verified).
- **Upstream skipped cases**: `2` upstream Vitest cases (`1` skipped, `1` todo) are skipped by upstream itself on both original and nano trees.
- **No performance checks**: Run executed with `performance=off`.
- **Advisory size target**: Not met (`68.56%` source-only retained vs 50% advisory target; raw ratio was `98.34%` due to `src/non-deduped-cal.json`).

---

## 5. Quick Start

### Installation

Requires Node.js and `npm`.

```bash
git clone https://github.com/nanolize/superjson-nano.git
cd superjson-nano

npm install
npm run build
```

### Basic Usage

```ts
import SuperJSON from './dist/index.js'

const payload = {
  at: new Date('2026-01-02T03:04:05.678Z'),
  tags: new Set(['a', 'b']),
  big: 12345678901234567890n,
}
const serialized = SuperJSON.stringify(payload)
const restored = SuperJSON.parse(serialized)
console.log(restored)
```

### Running Tests

```bash
npm test
```

---

## 6. Repository Layout & Differences from Upstream

### Layout

- `src/` — Rewritten TypeScript library (`index.ts`, `plainer.ts`, `transformer.ts`, `accessDeep.ts`, `is.ts`, `pathstringifier.ts`, `registry.ts`, `types.ts`, `copy.ts`, plus test files and `non-deduped-cal.json`)
- `benchmark.js` — Benchmark script
- `package.json`, `package-lock.json`, `tsconfig.json` — Build and TypeScript configuration

### Key Differences from Upstream (`84d65e85`)

- **Consolidated modules**: `src/class-registry.ts`, `src/custom-transformer-registry.ts`, `src/double-indexed-kv.ts`, and `src/util.ts` were merged into the remaining modules (`14 → 10` code files, `1,906 → 1,123` lines).
- **Non-functional repo files trimmed**: `.github/`, `.all-contributorsrc`, and `docs/` were removed during nanolization.
- **Preserved documentation**: Upstream [`README.md`](README.md) is kept at the repository root with a top notice linking here (and the banner image URL pointed at commit `84d65e85`), and [`LICENSE`](LICENSE) is preserved verbatim.
- **Inspecting exact changes**: Commit 1 (`ad9ae4f5`) is the unmodified upstream snapshot at `84d65e85`; Commit 2 (`b77a9117`) applies the nanolized rewrite and documentation. Later commits change this document only.

---

## 7. About *nanolize*, License & Citation

[*nanolize*](https://nanolize.github.io/nanolize-project-page/) rewrites a repository from scratch into a nano one — cutting code tokens while preserving selected behaviors under frozen verification.

- **Project Page**: [nanolize.github.io/nanolize-project-page/](https://nanolize.github.io/nanolize-project-page/)
- **Documentation**: [ggeeyyi.github.io/nanolize-docs/](https://ggeeyyi.github.io/nanolize-docs/)
- **Organization**: [github.com/nanolize](https://github.com/nanolize)

### License & Attribution

This repository is a derivative work of [SuperJSON](https://github.com/flightcontrolhq/superjson) and remains licensed under the **MIT License** (see [`LICENSE`](LICENSE)). All original copyrights belong to Simon Knott and superjson contributors.

### Citation

```bibtex
@misc{superjson,
  title        = {SuperJSON: Safely serialize JavaScript expressions to a superset of JSON},
  author       = {Simon Knott and superjson contributors},
  howpublished = {\url{https://github.com/flightcontrolhq/superjson}},
  year         = {2020}
}

@techreport{nanolize2026,
  title  = {nanolize Code with Agents},
  author = {{nanolize Contributors}},
  year   = {2026}
}
```
