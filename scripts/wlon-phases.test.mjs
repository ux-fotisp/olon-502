import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isWlonScopeSignal } from './wlon-lib.mjs';

test('unrelated GitHub workflow paths are not WLON conflicts by path alone', () => {
  assert.equal(isWlonScopeSignal('.github/workflows/frontend-qa.yml'), false);
});

test('explicitly WLON-named paths remain identifiable', () => {
  assert.equal(isWlonScopeSignal('.github/workflows/wlon-ingestion.yml'), true);
});

test('generic instruction paths are detected when their content targets WLON', () => {
  assert.equal(
    isWlonScopeSignal('.github/workflows/publish.yml', 'Updates Wlon-Content — Ingestion-Ready'),
    true,
  );
});
