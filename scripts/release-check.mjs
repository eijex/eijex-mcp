#!/usr/bin/env node
/**
 * Release verification script for Eijex MCP (https://mcp.eijex.com).
 *
 * Checks:
 *  1. Homepage HTTP 200, ?scope=bio & ?scope=research examples, and tool cards match default tools/list.
 *  2. GET /api/mcp metadata & version.
 *  3. POST /api/mcp tools/list counts and names across default, cds, bio, research, plus invalid scope rejection.
 *  4. Live public lookup tool call (query_uniprot).
 *  5. summary and full response format verification on factorforge_cds_optimize.
 *
 * Usage:
 *   node scripts/release-check.mjs
 *   node scripts/release-check.mjs --base-url http://127.0.0.1:3000
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8'));

function parseBaseUrl() {
  const idx = process.argv.indexOf('--base-url');
  const raw = (idx !== -1 && process.argv[idx + 1]) || process.env.MCP_BASE_URL || 'https://mcp.eijex.com';
  return raw.replace(/\/+$/, '');
}

const BASE_URL = parseBaseUrl();
const MCP_URL = `${BASE_URL}/api/mcp`;

async function rpc(method, params = {}, scope = '') {
  const url = scope ? `${MCP_URL}?scope=${encodeURIComponent(scope)}` : MCP_URL;
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: AbortSignal.timeout(30_000),
  });
  const json = await resp.json();
  return { status: resp.status, headers: resp.headers, json };
}

const results = [];

async function check(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail });
    console.log(`[PASS] ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ name, ok: false, detail: msg });
    console.error(`[FAIL] ${name} — ${msg}`);
  }
}

let defaultToolNames = [];

await check('GET /api/mcp metadata & version', async () => {
  const resp = await fetch(MCP_URL, { signal: AbortSignal.timeout(15_000) });
  assert.equal(resp.status, 200, `Expected 200, got ${resp.status}`);
  const meta = await resp.json();
  assert.equal(meta.name, 'eijex-mcp');
  assert.equal(meta.version, pkg.version, `Version mismatch: live=${meta.version}, package.json=${pkg.version}`);
  assert.equal(meta.tools, 12, `Expected 12 public tools, got ${meta.tools}`);
  return `v${meta.version}, tools=${meta.tools}`;
});

await check('POST /api/mcp tools/list per scope (default/cds/bio/research/invalid)', async () => {
  const def = await rpc('tools/list');
  assert.equal(def.status, 200);
  defaultToolNames = (def.json.result?.tools ?? []).map((t) => t.name);
  assert.equal(defaultToolNames.length, 12, `Expected 12 default tools, got ${defaultToolNames.length}`);
  assert.ok(defaultToolNames.every((n) => !n.startsWith('prd_b_')), 'Public default scope must hide prd_b_* tools');

  const cds = await rpc('tools/list', {}, 'cds');
  assert.equal(cds.status, 200);
  assert.deepEqual((cds.json.result?.tools ?? []).map((tool) => tool.name).sort(), [
    'factorforge_cds_batch',
    'factorforge_cds_compare',
    'factorforge_cds_optimize',
    'factorforge_cds_slate',
  ], 'Unexpected tool names for cds scope');

  const bio = await rpc('tools/list', {}, 'bio');
  assert.equal(bio.status, 200);
  assert.deepEqual((bio.json.result?.tools ?? []).map((tool) => tool.name).sort(), [
    'query_alphafold',
    'query_interpro',
    'query_kegg',
    'query_ncbi',
    'query_pdb',
    'query_pubmed',
    'query_uniprot',
  ], 'Unexpected tool names for bio scope');

  const research = await rpc('tools/list', {}, 'research');
  const researchNames = (research.json.result?.tools ?? []).map((t) => t.name);
  assert.equal(researchNames.length, 12, 'Expected 12 research tools');
  assert.deepEqual([...researchNames].sort(), [...defaultToolNames].sort());

  const invalid = await rpc('tools/list', {}, 'invalid_scope_check');
  assert.equal(invalid.status, 400, `Expected HTTP 400 for invalid scope, got ${invalid.status}`);
  assert.equal(invalid.json.error?.code, -32602);

  return 'default=12, cds=4, bio=7, research=12, invalid=400/-32602';
});

await check('Homepage HTML matches default tools/list & includes ?scope=bio and ?scope=research', async () => {
  const resp = await fetch(BASE_URL, { signal: AbortSignal.timeout(15_000) });
  assert.equal(resp.status, 200, `Expected 200, got ${resp.status}`);
  const html = await resp.text();

  assert.ok(html.includes('?scope=bio'), 'Homepage missing ?scope=bio connection example');
  assert.ok(html.includes('?scope=research'), 'Homepage missing ?scope=research connection example');
  assert.ok(
    html.includes('Scope filters tool discovery'),
    'Homepage missing scope discovery vs authorization explanation',
  );

  for (const toolName of defaultToolNames) {
    assert.ok(
      html.includes(`href="/${toolName}"`),
      `Homepage missing tool card link for default tools/list entry: ${toolName}`,
    );
  }
  assert.ok(!html.includes('href="/prd_b_'), 'Homepage must not render private prd_b_* tool cards');

  return `all ${defaultToolNames.length} tools linked, ?scope=bio & ?scope=research present`;
});

await check('Live public lookup call (query_pubmed)', async () => {
  const res = await rpc('tools/call', {
    name: 'query_pubmed',
    arguments: { query: 'codon usage Nicotiana benthamiana', max_results: 1 },
  }, 'bio');
  assert.equal(res.status, 200);
  const callRes = res.json.result;
  assert.ok(callRes, 'Missing tools/call result');
  assert.notEqual(callRes.isError, true, `query_pubmed returned isError: ${callRes.content?.[0]?.text}`);
  const text = (callRes.content ?? []).map((c) => c.text).join('\n');
  assert.match(text, /## PubMed/, 'Expected PubMed heading in query_pubmed output');
  assert.match(text, /pubmed\.ncbi\.nlm\.nih\.gov\/\d+\//, 'Expected PubMed URL in output');
  return `200 OK, ${text.length} chars`;
});

await check('Live public lookup call (query_uniprot)', async () => {
  const res = await rpc('tools/call', {
    name: 'query_uniprot',
    arguments: { query: 'P42212', max_results: 1 },
  }, 'bio');
  assert.equal(res.status, 200);
  const callRes = res.json.result;
  assert.ok(callRes, 'Missing tools/call result');
  assert.notEqual(callRes.isError, true, `query_uniprot returned isError: ${callRes.content?.[0]?.text}`);
  const text = (callRes.content ?? []).map((c) => c.text).join('\n');
  assert.match(text, /P42212/, 'Expected P42212 in query_uniprot output');
  assert.match(text, /uniprot\.org\/uniprotkb\/P42212/, 'Expected UniProt URL in output');
  return `200 OK, ${text.length} chars`;
});

await check('Live public lookup call (query_pdb)', async () => {
  const res = await rpc('tools/call', {
    name: 'query_pdb',
    arguments: { query: '1GFL', max_results: 1 },
  }, 'bio');
  assert.equal(res.status, 200);
  const callRes = res.json.result;
  assert.ok(callRes, 'Missing tools/call result');
  assert.notEqual(callRes.isError, true, `query_pdb returned isError: ${callRes.content?.[0]?.text}`);
  const text = (callRes.content ?? []).map((c) => c.text).join('\n');
  assert.match(text, /## PDB/, 'Expected PDB heading in query_pdb output');
  assert.match(text, /rcsb\.org\/structure\/1GFL/i, 'Expected RCSB 1GFL URL in output');
  return `200 OK, ${text.length} chars`;
});

await check('Live public lookup call (query_alphafold)', async () => {
  const res = await rpc('tools/call', {
    name: 'query_alphafold',
    arguments: { uniprot_accession: 'P42212' },
  }, 'bio');
  assert.equal(res.status, 200);
  const callRes = res.json.result;
  assert.ok(callRes, 'Missing tools/call result');
  assert.notEqual(callRes.isError, true, `query_alphafold returned isError: ${callRes.content?.[0]?.text}`);
  const text = (callRes.content ?? []).map((c) => c.text).join('\n');
  assert.match(text, /## AlphaFold/, 'Expected AlphaFold heading in query_alphafold output');
  assert.match(text, /alphafold\.ebi\.ac\.uk\/entry\/P42212/, 'Expected AlphaFold entry URL in output');
  return `200 OK, ${text.length} chars`;
});

await check('Response format check: summary vs full (factorforge_cds_optimize)', async () => {
  const testSeq = 'MVSKGEELFTGVVPILVELDGDVNGHKFSV';

  const sumRes = await rpc('tools/call', {
    name: 'factorforge_cds_optimize',
    arguments: { sequence: testSeq, profile: 'balanced', format: 'summary' },
  }, 'cds');
  assert.equal(sumRes.status, 200);
  const sumCall = sumRes.json.result;
  assert.notEqual(sumCall?.isError, true, `summary call failed: ${sumCall?.content?.[0]?.text}`);
  const sumText = (sumCall.content ?? []).map((c) => c.text).join('\n');
  assert.match(sumText, /CAI:/, 'summary output missing CAI');
  assert.match(sumText, /GC%:/, 'summary output missing GC%');
  assert.match(sumText, /Sequence length:\s*90 nt/, 'summary output missing expected 90 nt length');
  assert.doesNotMatch(sumText, /```fasta/, 'summary output must omit FASTA block');

  const fullRes = await rpc('tools/call', {
    name: 'factorforge_cds_optimize',
    arguments: { sequence: testSeq, profile: 'balanced', format: 'full' },
  }, 'cds');
  assert.equal(fullRes.status, 200);
  const fullCall = fullRes.json.result;
  assert.notEqual(fullCall?.isError, true, `full call failed: ${fullCall?.content?.[0]?.text}`);
  const fullText = (fullCall.content ?? []).map((c) => c.text).join('\n');
  assert.match(fullText, /```fasta/, 'full output missing FASTA block');
  assert.ok(fullText.length > sumText.length, 'Expected full response to be longer than summary response');

  return `summary=${sumText.length} chars (no FASTA), full=${fullText.length} chars (with FASTA)`;
});

const failed = results.filter((r) => !r.ok);
console.log(`\nRelease check (${BASE_URL}): ${results.length - failed.length}/${results.length} passed.`);
if (failed.length > 0) {
  process.exit(1);
}
