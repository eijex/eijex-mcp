# Eijex MCP

**Eijex MCP** is a public Model Context Protocol server that exposes Eijex bioinformatics, literature lookup, and FactorForge tools to MCP-compatible clients. FactorForge is a constraint-aware sequence design framework that formulates biological design problems as mathematical optimization problems and solves them using dynamic programming, while its integrated quality control layer provides computational characterization, verification, and traceability of the resulting sequences.

The gateway keeps product and engine versions separate. FactorForge optimization
uses its public HTTP API; product/engine provenance comes from the response.
No Python executable, local model path or shared database is required on Vercel.
Research modes remain subject to the upstream feature gate and return MCP tool
errors when unavailable. Public MCP requests do not persist designs.

Development checks: `npm test`, `npm run lint`, `npm run build` (Node.js 24).
MCP 1.4.2 was deployed on 2026-10-08. Public endpoint checks confirmed profile
and explicit DP v2.1.1 optimization, upstream provenance and save_db rejection.
These synthetic engineering checks do not establish experimental performance.

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-Donate-yellow?style=flat&logo=buy-me-a-coffee)](https://www.buymeacoffee.com/eijex)


## Connect

```json
{
  "mcpServers": {
    "eijex": {
      "type": "http",
      "url": "https://mcp.eijex.com/api/mcp"
    }
  }
}
```

### Lightweight Scoped Endpoints (Lower Token Overhead)

To minimize per-turn tool-schema tokens, append `?scope=` to the endpoint URL. Scope filters tool discovery. Tool calls are governed by their existing access checks independently of discovery scope.

- `https://mcp.eijex.com/api/mcp?scope=cds` — 4 core FactorForge CDS tools only (`optimize`, `slate`, `compare`, `batch`)
- `https://mcp.eijex.com/api/mcp?scope=bio` — 7 public bioinformatics lookup tools only (`pubmed`, `pdb`, `kegg`, `ncbi`, `uniprot`, `alphafold`, `interpro`)
- `https://mcp.eijex.com/api/mcp?scope=research` — all 12 public tools (CDS + bioinformatics + parameter verification)
- `https://mcp.eijex.com/api/mcp` (`all`, default) — all public tools on public deployments; local governed `prd_b_*` tools are exposed only when `EIJEX_AGENTOPS_TOKEN` is configured on a private server.

## Available Tools

| Tool | Scope | Description |
|------|-------|-------------|
| `factorforge_cds_optimize` | `cds` | Generate an in-silico synonymous CDS candidate with Rule, DP v2, or explicit DP v2.1.1 engine selection (`format: "full"` or `"summary"`) |
| `factorforge_cds_slate` | `cds` | Generate a research-only Top-K candidate slate (`format: "summary"` table by default, or `"full"` compact JSON) |
| `factorforge_cds_compare` | `cds` | Compare multiple public CDS design profiles side-by-side (CAI, GC%, score) |
| `factorforge_cds_batch` | `cds` | Generate CDS candidates for up to 20 sequences in a single request |
| `factorforge_verify_parameter` | `research` | Structured research workflow to verify or update a FactorForge design constant |
| `query_pubmed` | `bio` | Search PubMed for scientific literature |
| `query_pdb` | `bio` | Search RCSB PDB for 3D protein structures |
| `query_kegg` | `bio` | Search KEGG for biological pathways |
| `query_ncbi` | `bio` | Search NCBI for protein/nucleotide sequences |
| `query_uniprot` | `bio` | Search UniProt for protein sequences and annotations |
| `query_alphafold` | `bio` | Fetch AlphaFold predicted protein structures |
| `query_interpro` | `bio` | Search InterPro for protein domain architecture by UniProt accession |

## Safety & Privacy

Eijex MCP provides database lookup and in-silico workflow tools only. It does not provide medical, clinical, diagnostic, treatment, regulatory, or legal advice.

**Do not submit patient data, confidential partner data, proprietary sequences, or unpublished constructs to the public MCP endpoint.** Use local FactorForge or a private MCP deployment for sensitive work.

FactorForge CDS generates in-silico CDS design candidates and pre-synthesis review artifacts. Outputs are design-review artifacts, not experimental validation, synthesis-acceptance decisions, regulatory advice, or comparative biological-performance evidence.

## Related

- [FactorForge CDS](https://factorforge.eijex.com) — Constraint-aware dynamic programming CDS design & pre-synthesis sequence review (`NbeV1.1` host reference)
- [mcp.eijex.com](https://mcp.eijex.com) — Web UI

## Get in Touch

- **Sponsor** — Support our research via [GitHub Sponsors](https://github.com/sponsors/eijex) or [PayPal](https://paypal.me/munkyukim)
- **GitHub Issues** — bugs, features: [github.com/eijex/eijex-mcp/issues](https://github.com/eijex/eijex-mcp/issues)
- **Email** — eijex.lab@gmail.com
- **FactorForge** — [factorforge.eijex.com](https://factorforge.eijex.com)
- **Lab** — [www.eijex.com](https://www.eijex.com)

## Public catalog boundary — deployment paused

The homepage distinguishes public CDS/lookup tools from the local approved 1DP/3DP workflow. PDB/AlphaFold lookup does not imply execution of experimental 3DP. Watermark is paused in current testing. Removed homepage catalog entries for `evaluate_sequence` and `optimize_protein_slm`: these names are not registered tools in this server's actual MCP handler. Existing registered tools and profile/engine enums are unchanged. Local 3DP is not newly exposed through the public endpoint.

Homepage UI distinguishes callable CDS design tools from local 1DP/3DP workflows. These modes do not require separate autonomous agents or MCP servers. 3DP execution is not exposed by the public MCP endpoint; the local operator must prepare ResearchOS and registered inputs. These homepage edits are unreleased.

Job 389 supersedes the Job 388 local-only browser routing: the FactorForge source now implements direct stateless 3DP browser/API testing with uploaded exact-match structure and reviewed positions. No ResearchOS approval or ValidationHub record is collected in this test path. It is unreleased; public MCP tools do not yet expose this execution mode.
