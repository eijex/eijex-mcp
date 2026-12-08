import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_TOOLS, PUBLIC_HOME_TOOLS } from '../src/app/_lib/mcp-tools.ts';
import { filterToolsForScope } from '../src/app/_lib/mcp-harness.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function extractRegisteredToolNamesFromRoute() {
  const routeSrc = fs.readFileSync(path.join(repoRoot, 'src/app/api/mcp/route.ts'), 'utf8');
  const toolsBlockMatch = routeSrc.match(/const TOOLS = \[([\s\S]*?)\n\];/);
  assert.ok(toolsBlockMatch, 'Could not locate const TOOLS = [...] in route.ts');
  const names = [...toolsBlockMatch[1].matchAll(/^\s*name:\s*'([a-z0-9_]+)'/gm)].map((m) => m[1]);
  assert.ok(names.length > 0, 'No tool names parsed from route.ts TOOLS');
  return names;
}

test('homepage PUBLIC_HOME_TOOLS matches default public tools/list (12 tools) and scopes', () => {
  const registeredTools = extractRegisteredToolNamesFromRoute().map((name) => ({ name }));

  const defaultPublic = filterToolsForScope(registeredTools, 'all', { agentOpsConfigured: false });
  const researchPublic = filterToolsForScope(registeredTools, 'research', { agentOpsConfigured: false });
  const cdsTools = filterToolsForScope(registeredTools, 'cds', { agentOpsConfigured: false });
  const bioTools = filterToolsForScope(registeredTools, 'bio', { agentOpsConfigured: false });

  const homeNames = PUBLIC_HOME_TOOLS.map((t) => t.name).sort();
  const defaultNames = defaultPublic.map((t) => t.name).sort();
  const researchNames = researchPublic.map((t) => t.name).sort();

  assert.equal(homeNames.length, 12);
  assert.deepEqual(homeNames, defaultNames);
  assert.deepEqual(homeNames, researchNames);

  const homeAgentNames = PUBLIC_HOME_TOOLS.filter((t) => t.group === 'agent').map((t) => t.name).sort();
  const homeSkillNames = PUBLIC_HOME_TOOLS.filter((t) => t.group === 'skill').map((t) => t.name).sort();
  const homeWorkflowNames = PUBLIC_HOME_TOOLS.filter((t) => t.group === 'workflow').map((t) => t.name).sort();

  assert.deepEqual(homeAgentNames, cdsTools.map((t) => t.name).sort());
  assert.equal(homeAgentNames.length, 4);

  assert.deepEqual(homeSkillNames, bioTools.map((t) => t.name).sort());
  assert.equal(homeSkillNames.length, 7);

  assert.deepEqual(homeWorkflowNames, ['factorforge_verify_parameter']);
  assert.ok(PUBLIC_HOME_TOOLS.every((t) => !t.name.startsWith('prd_b_')));
});

test('ALL_TOOLS covers every registered tool in route.ts with no extra or missing names', () => {
  const registeredNames = extractRegisteredToolNamesFromRoute().sort();
  const catalogNames = ALL_TOOLS.map((t) => t.name).sort();
  assert.deepEqual(catalogNames, registeredNames);
});

test('homepage source documents ?scope=bio, ?scope=research, access boundary, and non-callable modes', () => {
  const pageSrc = fs.readFileSync(path.join(repoRoot, 'src/app/page.tsx'), 'utf8');
  assert.match(pageSrc, /\?scope=bio/);
  assert.match(pageSrc, /\?scope=research/);
  assert.match(pageSrc, /Scope filters tool discovery; tool call authorization is governed by existing access checks\./);
  assert.match(pageSrc, /Not callable on public MCP/);
});

test('upstream bio lookup handlers use RCSB v2, UniProt length field, and JSON User-Agent headers', () => {
  const routeSrc = fs.readFileSync(path.join(repoRoot, 'src/app/api/mcp/route.ts'), 'utf8');
  assert.match(routeSrc, /https:\/\/search\.rcsb\.org\/rcsbsearch\/v2\/query/);
  assert.doesNotMatch(routeSrc, /rcsbsearch\/v1\/query/);
  assert.match(routeSrc, /fields = 'accession,gene_names,protein_name,organism_name,reviewed,length'/);
  assert.doesNotMatch(routeSrc, /sequence_length/);
  assert.match(routeSrc, /UPSTREAM_JSON_HEADERS/);
});
