import Image from 'next/image';
import Link from 'next/link';
import { PUBLIC_HOME_TOOLS } from './_lib/mcp-tools';
import McpToolCard from './_components/McpToolCard';

const MCP_URL = 'https://mcp.eijex.com/api/mcp';

const CONNECTION_SNIPPET = `{
  "mcpServers": {
    "eijex": {
      "type": "http",
      "url": "${MCP_URL}"
    }
  }
}`;

const SCOPED_ENDPOINTS = [
  {
    scope: 'bio',
    url: `${MCP_URL}?scope=bio`,
    summary: '7 database lookup tools only (PubMed, PDB, KEGG, NCBI, UniProt, AlphaFold, InterPro).',
  },
  {
    scope: 'research',
    url: `${MCP_URL}?scope=research`,
    summary: 'All 12 public tools (CDS design, database lookup, and parameter verification workflow).',
  },
  {
    scope: 'cds',
    url: `${MCP_URL}?scope=cds`,
    summary: '4 FactorForge CDS design tools only (optimize, slate, compare, batch).',
  },
] as const;

const SECTIONS = [
  {
    key: 'agent' as const,
    label: 'CDS design tools',
    scopeHint: '?scope=cds',
    description: 'Callable public MCP tools for sequence-based design. Tools are not separate autonomous agents.',
  },
  {
    key: 'skill' as const,
    label: 'Database lookup tools',
    scopeHint: '?scope=bio',
    description: 'Callable public MCP tools to query biomedical databases: literature, structures, pathways, and domains.',
  },
  {
    key: 'workflow' as const,
    label: 'Research workflows',
    scopeHint: '?scope=research',
    description: 'Callable public MCP tool returning a structured parameter-verification research plan with decision gates.',
  },
] as const;

export default function Home() {
  const toolsByGroup = {
    agent: PUBLIC_HOME_TOOLS.filter((t) => t.group === 'agent'),
    skill: PUBLIC_HOME_TOOLS.filter((t) => t.group === 'skill'),
    workflow: PUBLIC_HOME_TOOLS.filter((t) => t.group === 'workflow'),
  };

  return (
    <div className="min-h-screen py-12 px-6">
      {/* Header */}
      <div className="max-w-4xl mx-auto mb-12">
        <div className="flex items-center gap-4 mb-4">
          <Image
            src="/logo.jpg"
            alt="Eijex"
            width={48}
            height={48}
            className="rounded-xl"
            priority
          />
          <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-zinc-100">
            Eijex MCP
          </h1>
        </div>
        <p className="max-w-[65ch] text-zinc-300 text-base leading-relaxed mb-4">
          Exposes FactorForge&apos;s constraint-aware dynamic programming (DP) sequence design alongside computational QC checks and biomedical lookup tools.
        </p>
        <p className="max-w-[65ch] text-xs leading-relaxed text-zinc-400 mb-8">
          For research and in-silico use only. FactorForge tools support reviewability and reproducibility; outputs are design-review artifacts, not experimental validation, synthesis-acceptance decisions, regulatory advice, or comparative biological-performance evidence. Do not submit patient data, confidential partner data, proprietary sequences, or unpublished constructs to this public endpoint.
        </p>

        <section className="mb-8" aria-labelledby="design-modes-title">
          <h2 id="design-modes-title" className="text-lg font-semibold text-zinc-100">One platform, two design modes</h2>
          <p className="mt-2 text-sm text-zinc-400">1DP and 3DP are optimization workflows, not separate agents or MCP servers. The tester chooses the mode; the workflow does not automatically choose a winning candidate.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <article className="rounded-xl border border-teal-900 bg-teal-950/20 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-zinc-100">1DP · Sequence-based design</h3><span className="text-xs font-semibold text-teal-300">Callable on public MCP</span></div>
              <p className="mt-3 text-sm text-zinc-300">Protein sequence + design constraints → CDS candidates and computational checks.</p>
              <p className="mt-3 text-xs text-zinc-400">Use the CDS design tools below. Their existing engine and profile settings remain unchanged.</p>
              <Link href="/factorforge_cds_optimize" className="mt-4 inline-block text-sm font-semibold text-teal-300 underline underline-offset-4">View sequence design tool →</Link>
            </article>
            <article className="rounded-xl border border-amber-900 bg-amber-950/10 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-zinc-100">3DP · Structure-conditioned design</h3><span className="text-xs font-semibold text-amber-300">Not callable on public MCP · browser test path</span></div>
              <p className="mt-3 text-sm text-zinc-300">Protein + uploaded structure + reviewed positions → 1DP comparator and structure-conditioned candidate.</p>
              <p className="mt-3 text-xs text-zinc-400">Direct FactorForge browser testing uses an uploaded exact-match PDB/mmCIF chain and reviewed protein positions, without ResearchOS approval or ValidationHub recording. This MCP endpoint does not currently execute 3DP. FactorForge uses its built-in default policy; custom SOP management is paused.</p>
              <p className="mt-3 text-xs text-zinc-400">The browser can suggest positions from declared structure confidence observations; users must accept and review them. Both modes report RNA motif scans and initiation-window MFE when available. These observations do not establish expression or folding benefits.</p>
              <a href="https://factorforge.eijex.com" className="mt-4 inline-block text-sm font-semibold text-amber-300 underline underline-offset-4">FactorForge browser UI →</a>
              <p className="mt-2 text-xs text-zinc-400">Direct testing does not require local ResearchOS. The retained approved research workflow remains available for later operational use.</p>
            </article>
          </div>
          <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-zinc-200">Retained research workflow (for later operational use)</h3>
              <span className="text-xs font-semibold text-zinc-400">Not callable on public MCP · local/private only</span>
            </div>
            <ol className="mt-3 grid gap-3 text-xs text-zinc-400 sm:grid-cols-3">
              <li><span className="font-semibold text-zinc-200">1. ResearchOS</span><br />Register inputs, choose a mode and track the request. This is separate from direct browser testing.</li>
              <li><span className="font-semibold text-zinc-200">2. AgentOS → FactorForge</span><br />Check approval and run the selected optimization workflow.</li>
              <li><span className="font-semibold text-zinc-200">3. ValidationHub</span><br />Apply applicability-gated QC and record computational evidence for human review.</li>
            </ol>
            <p className="mt-3 text-xs text-zinc-400">PDB and AlphaFold tools retrieve structure information; a lookup does not run 3DP or predict a new structure. Engine generation “Gen 3” does not mean 3DP.</p>
            <p className="mt-3 text-xs text-zinc-400">Watermark: disabled in the current testing UI. Custom SOP management is paused; the built-in default policy remains active.</p>
          </div>
        </section>

        {/* Connection snippet */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-900/50">
            <span className="text-xs font-mono text-zinc-400">Connection: MCP client settings</span>
            <span className="text-xs text-zinc-600">JSON</span>
          </div>
          <pre className="px-4 py-3 text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed">
            {CONNECTION_SNIPPET}
          </pre>
          <div className="border-t border-zinc-800/80 bg-zinc-900/30 px-4 py-3 space-y-2">
            <p className="text-xs font-medium text-zinc-300">Scoped endpoint URLs (load only the tool list you need)</p>
            <ul className="space-y-1.5 text-xs text-zinc-400">
              {SCOPED_ENDPOINTS.map((item) => (
                <li key={item.scope} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
                  <code className="font-mono text-teal-300 shrink-0">{item.url}</code>
                  <span className="text-zinc-400">— {item.summary}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-zinc-500 pt-1">
              Scope filters tool discovery; tool call authorization is governed by existing access checks.
            </p>
          </div>
        </div>
      </div>

      {/* Tool sections */}
      <div className="max-w-4xl mx-auto space-y-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-800/80 pb-3">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Callable tools on default public endpoint
          </p>
          <span className="text-xs font-mono text-zinc-400 tabular-nums">
            {PUBLIC_HOME_TOOLS.length} tools exposed via tools/list
          </span>
        </div>
        {SECTIONS.map(({ key, label, scopeHint, description }) => {
          const tools = toolsByGroup[key];
          if (tools.length === 0) return null;
          return (
            <section key={key}>
              <div className="flex flex-wrap items-baseline gap-3 mb-1">
                <h2 className="text-lg font-bold tracking-tight text-zinc-100">
                  {label}
                </h2>
                <span className="text-xs text-zinc-500 tabular-nums">{tools.length}</span>
                <span className="text-xs font-mono text-zinc-500">{scopeHint}</span>
              </div>
              <p className="max-w-[65ch] text-sm text-zinc-400 mb-5">{description}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tools.map((tool) => (
                  <McpToolCard key={tool.name} tool={tool} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Footer */}
      <div className="max-w-4xl mx-auto mt-12 pt-6 border-t border-zinc-900 flex flex-col items-center gap-1.5">
        <p className="text-xs text-zinc-600 font-mono">{MCP_URL}</p>
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-zinc-700">
          <span>© 2026 Eijex</span>
          <span>·</span>
          <a
            href="https://opensource.org/license/mit/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-500 transition-colors"
          >
            MIT License
          </a>
          <span>·</span>
          <a
            href="https://github.com/eijex/eijex-mcp"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-500 transition-colors"
          >
            GitHub
          </a>
          <span>·</span>
          <a
            href="https://github.com/sponsors/eijex"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-500 transition-colors"
          >
            Sponsor
          </a>
          <span>·</span>
          <a
            href="https://paypal.me/munkyukim"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-500 transition-colors"
          >
            PayPal
          </a>
        </div>
      </div>
    </div>
  );
}
