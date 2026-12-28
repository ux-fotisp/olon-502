import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildTriageComment,
  extractFailedSteps,
  localCommandForStep,
  processWorkflowRun,
  selectTargetPullRequest,
} from './triage-frontend-qa.mjs';

const runEvent = {
  repository: { full_name: 'ux-fotisp/olon-502', default_branch: 'main' },
  workflow_run: {
    id: 123,
    name: 'Frontend QA',
    event: 'pull_request',
    conclusion: 'failure',
    head_sha: 'abc123',
  },
};

const eligiblePullRequest = {
  number: 7,
  state: 'open',
  head: { sha: 'abc123' },
  base: { ref: 'main' },
};

test('only failed steps from failed jobs are included', () => {
  const steps = extractFailedSteps([
    {
      name: 'Frontend QA',
      conclusion: 'failure',
      steps: [
        { name: 'Install dependencies', conclusion: 'success' },
        { name: 'Verify content intake safeguards', conclusion: 'failure' },
      ],
    },
    { name: 'Cancelled job', conclusion: 'cancelled', steps: [] },
    { name: 'Setup failed', conclusion: 'failure', steps: [] },
  ]);

  assert.deepEqual(steps, [
    { jobName: 'Frontend QA', stepName: 'Verify content intake safeguards' },
    { jobName: 'Setup failed', stepName: 'Job failed without a step-level failure' },
  ]);
});

test('only one open PR with the exact failing SHA and default branch is eligible', () => {
  assert.equal(selectTargetPullRequest([eligiblePullRequest], 'abc123', 'main'), eligiblePullRequest);
  assert.equal(selectTargetPullRequest([{ ...eligiblePullRequest, state: 'closed' }], 'abc123', 'main'), null);
  assert.equal(
    selectTargetPullRequest(
      [eligiblePullRequest, { ...eligiblePullRequest, number: 8 }],
      'abc123',
      'main',
    ),
    null,
  );
});

test('known failed checks include local reproduction commands', () => {
  assert.equal(localCommandForStep('Verify content intake safeguards'), 'npm run test:wlon');
  assert.equal(localCommandForStep('Test Greek search folding'), 'npm run test:search');
  assert.equal(localCommandForStep('Verify SEO gates and bilingual parity'), 'npm run verify:seo');
  assert.equal(localCommandForStep('Unknown step'), null);
});

test('comment identifies the failed area without including logs or claiming root cause', () => {
  const body = buildTriageComment({
    runId: 123,
    runUrl: 'https://github.com/ux-fotisp/olon-502/actions/runs/123',
    headSha: 'abc123',
    failedSteps: [{ jobName: 'Frontend QA', stepName: 'Verify content intake safeguards' }],
  });

  assert.match(body, /frontend-qa-triage:123/);
  assert.match(body, /npm run test:wlon/);
  assert.match(body, /does not inspect or reproduce logs, infer a root cause/);
  assert.doesNotMatch(body, /private log content/);
});

test('comment keeps untrusted step names inside the inline-code boundary', () => {
  const body = buildTriageComment({
    runId: 123,
    runUrl: 'https://github.com/ux-fotisp/olon-502/actions/runs/123',
    headSha: 'abc123',
    failedSteps: [
      { jobName: 'Frontend QA', stepName: 'bad` [injected](https://example.test)\nname' },
    ],
  });

  assert.match(body, /bad\[backtick\] \[injected\]\(https:\/\/example\.test\) name/);
  assert.doesNotMatch(body, /bad`/);
});

test('successful and non-PR workflow runs are skipped without API calls', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    throw new Error('Unexpected API call');
  };

  const success = await processWorkflowRun(
    { ...runEvent, workflow_run: { ...runEvent.workflow_run, conclusion: 'success' } },
    { fetchImpl, token: 'test', repository: 'ux-fotisp/olon-502' },
  );
  const push = await processWorkflowRun(
    { ...runEvent, workflow_run: { ...runEvent.workflow_run, event: 'push' } },
    { fetchImpl, token: 'test', repository: 'ux-fotisp/olon-502' },
  );

  assert.equal(success.status, 'skipped');
  assert.equal(push.status, 'skipped');
  assert.equal(calls, 0);
});

test('repeated failure updates its existing run comment instead of creating another', async () => {
  const calls = [];
  const fetchImpl = async (input, options) => {
    const url = new URL(input);
    calls.push({ path: `${url.pathname}${url.search}`, method: options.method || 'GET', body: options.body });

    if (url.pathname.endsWith('/commits/abc123/pulls')) {
      return Response.json([eligiblePullRequest]);
    }
    if (url.pathname.endsWith('/actions/runs/123/jobs')) {
      return Response.json({
        jobs: [
          {
            name: 'Frontend QA',
            conclusion: 'failure',
            steps: [{ name: 'Verify content intake safeguards', conclusion: 'failure' }],
          },
        ],
      });
    }
    if (url.pathname.endsWith('/issues/7/comments')) {
      return Response.json([{ id: 55, body: '<!-- frontend-qa-triage:123 --> old body' }]);
    }
    if (url.pathname.endsWith('/issues/comments/55') && options.method === 'PATCH') {
      return Response.json({ id: 55, body: JSON.parse(options.body).body });
    }
    throw new Error(`Unexpected API request: ${options.method || 'GET'} ${url.pathname}`);
  };

  const result = await processWorkflowRun(runEvent, {
    fetchImpl,
    token: 'test-token',
    repository: 'ux-fotisp/olon-502',
    defaultBranch: 'main',
    apiUrl: 'https://api.github.test',
  });

  assert.deepEqual(result, { status: 'updated', pullRequest: 7, commentId: 55 });
  assert.equal(calls.filter((call) => call.method === 'PATCH').length, 1);
  assert.equal(calls.filter((call) => call.method === 'POST').length, 0);
});

test('a first failure creates one run-specific PR comment', async () => {
  const calls = [];
  const fetchImpl = async (input, options) => {
    const url = new URL(input);
    const method = options.method || 'GET';
    calls.push({ path: `${url.pathname}${url.search}`, method, body: options.body });

    if (url.pathname.endsWith('/commits/abc123/pulls')) {
      return Response.json([eligiblePullRequest]);
    }
    if (url.pathname.endsWith('/actions/runs/123/jobs')) {
      return Response.json({
        jobs: [
          {
            name: 'Frontend QA',
            conclusion: 'failure',
            steps: [{ name: 'Build, Netlify pre-flight, and local smoke test', conclusion: 'failure' }],
          },
        ],
      });
    }
    if (url.pathname.endsWith('/issues/7/comments') && method === 'GET') {
      return Response.json([]);
    }
    if (url.pathname.endsWith('/issues/7/comments') && method === 'POST') {
      const body = JSON.parse(options.body).body;
      assert.match(body, /frontend-qa-triage:123/);
      assert.match(body, /npm run verify/);
      return Response.json({ id: 56, body }, { status: 201 });
    }
    throw new Error(`Unexpected API request: ${method} ${url.pathname}`);
  };

  const result = await processWorkflowRun(runEvent, {
    fetchImpl,
    token: 'test-token',
    repository: 'ux-fotisp/olon-502',
    defaultBranch: 'main',
    apiUrl: 'https://api.github.test',
  });

  assert.deepEqual(result, { status: 'created', pullRequest: 7, commentId: 56 });
  assert.equal(calls.filter((call) => call.method === 'POST').length, 1);
});

test('an unrelated or ambiguous PR association produces no comment', async () => {
  const calls = [];
  const fetchImpl = async (input) => {
    const url = new URL(input);
    calls.push(url.pathname);
    if (url.pathname.endsWith('/commits/abc123/pulls')) {
      return Response.json([{ ...eligiblePullRequest, head: { sha: 'different-sha' } }]);
    }
    throw new Error(`Unexpected API request: ${url.pathname}`);
  };

  const result = await processWorkflowRun(runEvent, {
    fetchImpl,
    token: 'test-token',
    repository: 'ux-fotisp/olon-502',
    defaultBranch: 'main',
    apiUrl: 'https://api.github.test',
  });

  assert.equal(result.status, 'skipped');
  assert.equal(calls.length, 1);
});
