# Changelog

All notable changes to Eijex MCP are documented here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Versioning follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.4.4] — 2026-12-05

- Job 778 (HarnessTax optimization): added dynamic MCP tool scoping via `?scope=all|cds|bio|research|prd_b` on `GET`/`POST /api/mcp` so clients can attach minimal tool sets (e.g., 4 core CDS tools via `?scope=cds`) and reduce per-turn prefix token overhead.
- Automatically omit unconfigured local `prd_b_*` AgentOps tools from public `tools/list` when `EIJEX_AGENTOPS_TOKEN` is unset (reducing default public `tools/list` from 20 to 12 tools without changing local governed deployments).
- Compacted JSON responses across `factorforge_cds_slate`, `factorforge_cds_optimize` (`dual_compare`), `query_interpro`, and AgentOps adapters; added optional `format: "summary" | "full"` on `factorforge_cds_slate` (default `summary` table) and `factorforge_cds_optimize` (default `full` for backward compatibility).
- Added zero-PII stateless response headers (`X-Eijex-MCP-Scope`, `X-Eijex-MCP-Tools-Count`, `X-Eijex-MCP-Est-Tokens`) and regression tests (`tests/mcp-harness.test.mjs`).
- Aligned `README.md` tool table with registered MCP handlers and synced `.claude-plugin/plugin.json` version to `1.4.4`.

## [1.4.3] — 2026-10-21

- Job 389: describe direct stateless FactorForge 3DP browser testing; retain a clear boundary that public MCP tools do not expose this mode. ResearchOS governance is deferred in the direct test path.

- Replace the Agents heading with CDS design tools. Add distinct 1DP/3DP mode cards, local approval/evidence flow, explicit local-only 3DP status and paused-watermark notice. No new MCP tool or server added.

- Align homepage with registered tools; remove two unregistered catalog entries and distinguish public lookups from local approved 1DP/3DP testing.

- Mitigate the development-only braces nesting advisory with a maintained local
  MIT fork that rejects excessive AST depth. Retain normal glob semantics and
  Next.js ESLint rules. Added attack-pattern and dependency-resolution checks.
- npm audit does not apply upstream advisory matching to a local file dependency;
  zero reported advisories must be read with vendor/braces/PATCH.md and regression evidence.

## [1.4.2] — 2026-10-08

- Refresh the runtime source-map dependency after production verification. Runtime dependency audit is clean; development-tool advisories remain tracked separately.

## [1.4.1] — 2026-10-08

- Replace the deployment-dependent Python optimization bridge with the public HTTP API; preserve engine selection, report upstream provenance and signal tool failures with isError.
- Add synthetic routing/error regression tests. Public optimization rejects save_db; private persistence remains a separate permissioned adapter.

- Removed stale FactorForge product labels; successful tool responses report upstream provenance; engine versions,
  gateway protocol behavior, and research-preview boundaries are unchanged.
- Updated Next.js within the supported 16.x line and refreshed dependency locks;
  runtime dependencies were audited; development tooling requires separate review.

## [1.4.0] — 2026-09-19

- Synchronized public descriptions with FactorForge 3.6.0, DP v2.1.1 2.1.1,
  sLLM 0.2.0-preview.1, and adaptive partial-DP rescue 1.0.0.
- Added `factorforge_cds_slate` for bounded Top-K computational research slates.

- Added explicit `engine=dp_v2_1_1` proxy routing for FactorForge `2.1.1`,
  including 45-nt initiation-GC, homopolymer, and guard-status summaries. The
  prior `dp_v2_1` route remains available for comparison compatibility.

### Changed
- Added explicit `engine=dp_v2_1` routing for the FactorForge 2.1.0-dev
  development candidate. Stable DP v2 2.0.1 remains a separate selectable path;
  no biological-performance claim is made.
- Aligned FactorForge MCP/tool public copy with FactorForge CDS v3.3.0 and the N. benthamiana NbeV1.1 high-confidence CDS-derived active default.
- Tightened public claim-boundary language so FactorForge outputs are framed as in-silico design-review artifacts, not experimental validation or comparative biological-performance evidence.
- Removed unused build-time data generation from the production Vercel build command and corrected its repository-root resolution for manual/local use.

### Fixed
- **MCP `initialize`** — honor the client-requested `protocolVersion`: echo it back when the server supports it, otherwise return the latest supported revision, instead of always replying `2024-11-05`.
- **Homepage disclaimer legibility** — raised the research-use/claim-boundary disclaimer's text color from `zinc-600` (~2.6:1 contrast, below WCAG AA) to `zinc-400` (~7.8:1) so it's actually readable.

## [1.2.0] — 2026-06-17

### Fixed
- **Profile enum** — `factorforge_cds_optimize` and batch route now expose only the 4 API-validated profiles (`balanced`, `high_cai`, `gc_target`, `assembly_friendly`); non-public experimental profiles removed from enum.

### Changed
- `factorforge_cds_optimize` description updated to FactorForge v3.2.1.
- ⚠ `gc_target` profile now targets ~60% GC by default (breaking change from v3.1.7); pass `target_gc=42.5` for old behavior.

---

## [1.1.0] — 2026-05-31

### Added
- `factorforge_cds_compare` — compare multiple CDS design profiles side-by-side via `POST /api/optimize/compare`
- `factorforge_cds_batch` — process up to 20 sequences in a single request via `POST /api/optimize/batch`
- Experimental profile enum added for FactorForge v3.1.6, later removed from the public API surface.
- Sequence length guardrail: 2000 amino acids maximum per sequence
- Rate limiting: 60 requests per minute per IP
- Health endpoint: `GET /api/health`

### Changed
- `factorforge_optimize_cds` renamed to `factorforge_cds_optimize` for naming consistency
- Version string updated to FactorForge CDS v3.1.6

---

## [1.0.0] — 2026-05-23

### Added
- Initial public release
- `factorforge_cds_optimize` — CDS candidate generation via FactorForge CDS
- `factorforge_verify_parameter` — design constant research workflow
- `query_pubmed`, `query_pdb`, `query_ncbi`, `query_uniprot`, `query_alphafold`
- `query_kegg`, `query_clinicaltrials`, `query_opentargets`, `query_fda`, `query_reactome`, `query_chembl`
- MIT license
- Public endpoint: `https://mcp.eijex.com/api/mcp`
