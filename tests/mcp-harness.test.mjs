import test from 'node:test';
import assert from 'node:assert/strict';
import {
  InvalidScopeError,
  compactJson,
  estimateTokens,
  filterToolsForScope,
  formatSlateResponse,
  parseMcpScope,
} from '../src/app/_lib/mcp-harness.ts';

const SAMPLE_TOOLS = [
  { name: 'factorforge_cds_optimize' },
  { name: 'factorforge_cds_slate' },
  { name: 'factorforge_cds_compare' },
  { name: 'factorforge_cds_batch' },
  { name: 'query_pubmed' },
  { name: 'query_pdb' },
  { name: 'query_kegg' },
  { name: 'factorforge_verify_parameter' },
  { name: 'query_ncbi' },
  { name: 'query_uniprot' },
  { name: 'query_alphafold' },
  { name: 'query_interpro' },
  { name: 'prd_b_run_factorforge' },
  { name: 'prd_b_commit_private_record' },
  { name: 'prd_b_generate_approval_packet' },
  { name: 'prd_b_list_index' },
  { name: 'prd_b_get_private_record' },
  { name: 'prd_b_get_approval_status' },
  { name: 'prd_b_flush_public_projection' },
  { name: 'prd_b_get_public_projection' },
];

test('parseMcpScope defaults to all and rejects unknown scopes', () => {
  assert.equal(parseMcpScope(null), 'all');
  assert.equal(parseMcpScope(''), 'all');
  assert.equal(parseMcpScope('  CDS '), 'cds');
  assert.equal(parseMcpScope('bio'), 'bio');
  assert.equal(parseMcpScope('research'), 'research');
  assert.equal(parseMcpScope('prd_b'), 'prd_b');
  assert.throws(
    () => parseMcpScope('unknown_scope'),
    (err) => err instanceof InvalidScopeError && err.status === 400 && err.code === -32602,
  );
});

test('default scope hides unconfigured prd_b_* tools on public deployments', () => {
  const publicTools = filterToolsForScope(SAMPLE_TOOLS, 'all', { agentOpsConfigured: false });
  assert.equal(publicTools.length, 12);
  assert.ok(publicTools.every((t) => !t.name.startsWith('prd_b_')));

  const privateTools = filterToolsForScope(SAMPLE_TOOLS, 'all', { agentOpsConfigured: true });
  assert.equal(privateTools.length, 20);
});

test('cds, bio, research, and prd_b scopes return exact minimal subsets', () => {
  const cds = filterToolsForScope(SAMPLE_TOOLS, 'cds', { agentOpsConfigured: true });
  assert.deepEqual(cds.map((t) => t.name), [
    'factorforge_cds_optimize',
    'factorforge_cds_slate',
    'factorforge_cds_compare',
    'factorforge_cds_batch',
  ]);

  const bio = filterToolsForScope(SAMPLE_TOOLS, 'bio', { agentOpsConfigured: true });
  assert.equal(bio.length, 7);
  assert.ok(bio.every((t) => t.name.startsWith('query_')));

  const research = filterToolsForScope(SAMPLE_TOOLS, 'research', { agentOpsConfigured: true });
  assert.equal(research.length, 12);
  assert.ok(research.some((t) => t.name === 'factorforge_verify_parameter'));

  const prdBUnconfigured = filterToolsForScope(SAMPLE_TOOLS, 'prd_b', { agentOpsConfigured: false });
  assert.equal(prdBUnconfigured.length, 0);

  const prdBConfigured = filterToolsForScope(SAMPLE_TOOLS, 'prd_b', { agentOpsConfigured: true });
  assert.equal(prdBConfigured.length, 8);
});

test('formatSlateResponse returns compact summary table by default and compact JSON for full', () => {
  const payload = {
    product_version: '3.6.0',
    provenance: { engine_id: 'dp_v2', engine_version: '2.1.1' },
    candidates: [
      { rank: 1, candidate_id: 'c1', cai: 0.8812, gc_percent: 45.2, score: 0.9123, optimized_sequence: 'ATGGCT'.repeat(100) },
      { rank: 2, candidate_id: 'c2', cai: 0.8501, gc_percent: 46.8, score: 0.8901, optimized_sequence: 'ATGGCC'.repeat(100) },
    ],
  };

  const summary = formatSlateResponse(payload, { host: 'nbenthamiana', topK: 2, format: 'summary' });
  const full = formatSlateResponse(payload, { host: 'nbenthamiana', topK: 2, format: 'full' });

  assert.match(summary, /\| Rank \| Candidate \| CAI \| GC% \| Score \| Length \|/);
  assert.match(summary, /\| 1 \| c1 \| 0\.8812 \| 45\.2% \| 0\.9123 \| 600 nt \|/);
  assert.doesNotMatch(summary, /ATGGCTATGGCT/);
  assert.ok(summary.length < full.length);

  assert.match(full, /```json\n\{/);
  assert.doesNotMatch(full, /\n  "candidates"/);
});

test('compactJson removes pretty-print overhead and estimateTokens tracks size', () => {
  const sample = { a: 1, nested: { items: ['alpha', 'beta', 'gamma'] } };
  const compact = compactJson(sample);
  const pretty = JSON.stringify(sample, null, 2);
  assert.ok(compact.length < pretty.length);
  assert.equal(estimateTokens(''), 0);
  assert.equal(estimateTokens('abcd'), 1);
  assert.equal(estimateTokens('abcde'), 2);
});
