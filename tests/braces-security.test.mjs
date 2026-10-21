import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
const require = createRequire(import.meta.url);
const braces = require('braces');

test('deep nesting is rejected before recursive compile, expand or stringify', () => {
  for (const open of ['{', '(']) {
    const close = open === '{' ? '}' : ')';
    const pattern = open.repeat(2000) + 'a,b' + close.repeat(2000);
    for (const method of ['parse', 'compile', 'expand', 'stringify']) {
      assert.throws(() => braces[method](pattern), /safe depth/);
    }
  }
});

test('ordinary expansion, ranges and nested patterns retain their semantics', () => {
  assert.deepEqual(braces.expand('src/{app,lib}/**/*.{ts,tsx}'), [
    'src/app/**/*.ts', 'src/app/**/*.tsx', 'src/lib/**/*.ts', 'src/lib/**/*.tsx',
  ]);
  assert.deepEqual(braces.expand('{1..3}'), ['1', '2', '3']);
  assert.deepEqual(braces.expand('{a,{b,c}}'), ['a', 'b', 'c']);
});

test('micromatch actually resolves the maintained local fork', () => {
  const fromMicromatch = createRequire(require.resolve('micromatch'));
  const pkg = fromMicromatch('braces/package.json');
  assert.equal(pkg.version, '3.0.3-eijex.1');
});
