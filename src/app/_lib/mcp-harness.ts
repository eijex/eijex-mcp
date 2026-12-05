/**
 * HarnessTax mitigation utilities for Eijex MCP:
 * - Dynamic tool-list scoping (`?scope=all|cds|bio|research|prd_b`)
 * - Automatic pruning of unconfigured local AgentOps (`prd_b_*`) tools
 * - Compact JSON and summary-first slate formatting to cut accumulated context tokens
 * - Zero-PII estimated token counting for stateless response headers
 */

export type McpScope = 'all' | 'cds' | 'bio' | 'research' | 'prd_b';
export type ResponseFormat = 'summary' | 'full';

export const VALID_MCP_SCOPES: readonly McpScope[] = ['all', 'cds', 'bio', 'research', 'prd_b'];

export const CDS_TOOL_NAMES: readonly string[] = [
  'factorforge_cds_optimize',
  'factorforge_cds_slate',
  'factorforge_cds_compare',
  'factorforge_cds_batch',
];

export const BIO_TOOL_NAMES: readonly string[] = [
  'query_pubmed',
  'query_pdb',
  'query_kegg',
  'query_ncbi',
  'query_uniprot',
  'query_alphafold',
  'query_interpro',
];

export class InvalidScopeError extends Error {
  status = 400;
  code = -32602;
}

export function isPrdBTool(name: string): boolean {
  return name.startsWith('prd_b_');
}

export function parseMcpScope(rawScope: string | null | undefined): McpScope {
  if (!rawScope || rawScope.trim().length === 0) return 'all';
  const normalized = rawScope.trim().toLowerCase();
  if ((VALID_MCP_SCOPES as readonly string[]).includes(normalized)) {
    return normalized as McpScope;
  }
  throw new InvalidScopeError(
    `Invalid MCP scope "${rawScope}". Valid scopes: ${VALID_MCP_SCOPES.join(', ')}.`,
  );
}

export function filterToolsForScope<T extends { name: string }>(
  tools: readonly T[],
  scope: McpScope,
  options: { agentOpsConfigured: boolean },
): T[] {
  const { agentOpsConfigured } = options;
  switch (scope) {
    case 'cds':
      return tools.filter((t) => CDS_TOOL_NAMES.includes(t.name));
    case 'bio':
      return tools.filter((t) => BIO_TOOL_NAMES.includes(t.name));
    case 'research':
      return tools.filter((t) => !isPrdBTool(t.name));
    case 'prd_b':
      return agentOpsConfigured ? tools.filter((t) => isPrdBTool(t.name)) : [];
    case 'all':
      return agentOpsConfigured ? [...tools] : tools.filter((t) => !isPrdBTool(t.name));
  }
}

export function compactJson(value: unknown): string {
  return JSON.stringify(value);
}

export function estimateTokens(text: string): number {
  return text.length === 0 ? 0 : Math.ceil(text.length / 4);
}

type SlateCandidate = {
  rank?: number;
  id?: string;
  candidate_id?: string;
  profile?: string;
  cai?: number;
  gc_percent?: number;
  gc?: number;
  score?: number;
  composite_score?: number;
  dna?: string;
  sequence?: string;
  optimized_sequence?: string;
  metrics?: { cai?: number; gc_percent?: number; score?: number };
};

function asFiniteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function extractSlateCandidates(data: unknown): SlateCandidate[] | null {
  if (Array.isArray(data)) {
    return data.every((item) => item !== null && typeof item === 'object')
      ? (data as SlateCandidate[])
      : null;
  }
  if (data !== null && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const list = obj.candidates ?? obj.slate ?? obj.results;
    if (Array.isArray(list) && list.every((item) => item !== null && typeof item === 'object')) {
      return list as SlateCandidate[];
    }
  }
  return null;
}

export function formatSlateResponse(
  data: unknown,
  opts: { host: string; topK: number; format: ResponseFormat },
): string {
  const headerLines = [
    '## FactorForge Discovery Slate',
    `Host: ${opts.host} | Requested Top-K: ${opts.topK} | Format: ${opts.format}`,
    '- Evidence boundary: computational research slate; no expression, yield, synthesis, or wet-lab claim.',
  ];

  if (opts.format === 'full') {
    return [...headerLines, '', '```json', compactJson(data), '```'].join('\n');
  }

  const candidates = extractSlateCandidates(data);
  if (!candidates || candidates.length === 0) {
    return [...headerLines, '', '```json', compactJson(data), '```'].join('\n');
  }

  const provenanceBits: string[] = [];
  if (data !== null && typeof data === 'object' && !Array.isArray(data)) {
    const meta = data as Record<string, unknown>;
    if (typeof meta.product_version === 'string') provenanceBits.push(`Product: ${meta.product_version}`);
    if (typeof meta.generator === 'string') provenanceBits.push(`Generator: ${meta.generator}`);
    if (meta.provenance && typeof meta.provenance === 'object') {
      const prov = meta.provenance as Record<string, unknown>;
      if (typeof prov.engine_id === 'string') {
        provenanceBits.push(`Engine: ${prov.engine_id}${typeof prov.engine_version === 'string' ? ` ${prov.engine_version}` : ''}`);
      }
    }
  }

  const rows = candidates.map((c, idx) => {
    const rank = c.rank ?? idx + 1;
    const label = c.candidate_id ?? c.id ?? c.profile ?? `cand_${rank}`;
    const cai = asFiniteNumber(c.cai ?? c.metrics?.cai);
    const gc = asFiniteNumber(c.gc_percent ?? c.gc ?? c.metrics?.gc_percent);
    const score = asFiniteNumber(c.score ?? c.composite_score ?? c.metrics?.score);
    const seq = c.optimized_sequence ?? c.dna ?? c.sequence;
    const lenStr = typeof seq === 'string' && seq.length > 0 ? `${seq.length} nt` : 'N/A';
    return `| ${rank} | ${label} | ${cai !== undefined ? cai.toFixed(4) : 'N/A'} | ${gc !== undefined ? `${gc.toFixed(1)}%` : 'N/A'} | ${score !== undefined ? score.toFixed(4) : 'N/A'} | ${lenStr} |`;
  });

  return [
    ...headerLines,
    ...(provenanceBits.length > 0 ? [`- Provenance: ${provenanceBits.join(' | ')}`] : []),
    '',
    '| Rank | Candidate | CAI | GC% | Score | Length |',
    '|------|-----------|-----|-----|-------|--------|',
    ...rows,
    '',
    '_Compact summary returned to minimize context tokens. Re-run with `format: "full"` for complete DNA sequences and raw fields._',
  ].join('\n');
}
