#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPRODUCTION_COMMANDS = new Map([
  ['Verify contact form security', 'node ./scripts/verify-contact-security.mjs'],
  ['Verify content intake safeguards', 'npm run test:wlon'],
  ['Test Greek search folding', 'npm run test:search'],
  ['Test failed CI triage summary', 'npm run test:triage'],
  ['Build, Netlify pre-flight, and local smoke test', 'npm run verify'],
  ['Verify SEO gates and bilingual parity', 'npm run verify:seo'],
  ['Audit built content, i18n, links, and assets', 'node ./scripts/run-qa-audit.mjs'],
]);

export function extractFailedSteps(jobs) {
  return jobs.flatMap((job) => {
    if (job.conclusion !== 'failure') return [];

    const failedSteps = (job.steps || []).filter((step) => step.conclusion === 'failure');
    if (failedSteps.length === 0) {
      return [
        {
          jobName: job.name || 'Unnamed job',
          stepName: 'Job failed without a step-level failure',
        },
      ];
    }

    return failedSteps.map((step) => ({
      jobName: job.name || 'Unnamed job',
      stepName: step.name || 'Unnamed step',
    }));
  });
}

export function selectTargetPullRequest(pullRequests, headSha, defaultBranch) {
  const matches = pullRequests.filter(
    (pullRequest) =>
      pullRequest.state === 'open' &&
      pullRequest.head?.sha === headSha &&
      pullRequest.base?.ref === defaultBranch,
  );
  return matches.length === 1 ? matches[0] : null;
}

export function localCommandForStep(stepName) {
  return REPRODUCTION_COMMANDS.get(stepName) || null;
}

function inlineCode(value) {
  const safeValue = String(value || 'Unknown')
    .replace(/[\r\n]/g, ' ')
    .replaceAll('`', '[backtick]');
  return `\`${safeValue}\``;
}

export function buildTriageComment({ runId, runUrl, headSha, failedSteps }) {
  const marker = `<!-- frontend-qa-triage:${runId} -->`;
  const checks = failedSteps.map(({ jobName, stepName }) => {
    const command = localCommandForStep(stepName);
    const reproduction = command ? ` — local check: ${inlineCode(command)}` : '';
    return `- ${inlineCode(jobName)} / ${inlineCode(stepName)}${reproduction}`;
  });

  return [
    marker,
    '### Frontend QA failure triage',
    `Run ${inlineCode(runId)} failed for commit ${inlineCode(headSha)}.`,
    '',
    '**Failed check(s):**',
    ...checks,
    '',
    `[Open the run and full job logs](${runUrl}).`,
    '',
    'This identifies the failed check area only; it does not inspect or reproduce logs, infer a root cause, or change code.',
  ].join('\n');
}

async function requestJson(fetchImpl, apiUrl, token, route, options = {}) {
  const response = await fetchImpl(`${apiUrl}${route}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(
      `GitHub API ${options.method || 'GET'} ${route} failed (${response.status}): ${detail}`,
    );
  }
  return response.json();
}

export async function processWorkflowRun(
  event,
  {
    fetchImpl = fetch,
    token,
    repository,
    defaultBranch,
    apiUrl = 'https://api.github.com',
    serverUrl = 'https://github.com',
  } = {},
) {
  const run = event?.workflow_run;
  const branch = defaultBranch || event?.repository?.default_branch;
  if (
    !run ||
    run.name !== 'Frontend QA' ||
    run.event !== 'pull_request' ||
    run.conclusion !== 'failure'
  ) {
    return { status: 'skipped', reason: 'Not a failed Frontend QA pull-request run.' };
  }
  if (!run.id || !run.head_sha || !branch) {
    throw new Error('Workflow run is missing its ID, head SHA, or repository default branch.');
  }
  if (!token || !repository) {
    throw new Error('GITHUB_TOKEN and GITHUB_REPOSITORY are required to post a triage comment.');
  }

  const [owner, repo] = repository.split('/');
  if (!owner || !repo || repository.split('/').length !== 2) {
    throw new Error(`Invalid GITHUB_REPOSITORY value: ${repository}`);
  }

  const prefix = `/repos/${owner}/${repo}`;
  const pullRequests = await requestJson(
    fetchImpl,
    apiUrl,
    token,
    `${prefix}/commits/${encodeURIComponent(run.head_sha)}/pulls?per_page=100`,
  );
  const pullRequest = selectTargetPullRequest(pullRequests, run.head_sha, branch);
  if (!pullRequest) {
    return {
      status: 'skipped',
      reason: 'Could not identify exactly one open pull request for this run and default branch.',
    };
  }

  const jobsResult = await requestJson(
    fetchImpl,
    apiUrl,
    token,
    `${prefix}/actions/runs/${run.id}/jobs?per_page=100`,
  );
  const failedSteps = extractFailedSteps(jobsResult.jobs || []);
  if (failedSteps.length === 0) {
    return { status: 'skipped', reason: 'The run API returned no failed jobs.' };
  }

  const commentQuery = '?per_page=100&sort=created&direction=desc';
  const comments = await requestJson(
    fetchImpl,
    apiUrl,
    token,
    `${prefix}/issues/${pullRequest.number}/comments${commentQuery}`,
  );
  const marker = `<!-- frontend-qa-triage:${run.id} -->`;
  const existingComment = comments.find((comment) => comment.body?.includes(marker));
  const runUrl = `${serverUrl}/${owner}/${repo}/actions/runs/${run.id}`;
  const body = buildTriageComment({
    runId: run.id,
    runUrl,
    headSha: run.head_sha,
    failedSteps,
  });

  if (existingComment) {
    await requestJson(fetchImpl, apiUrl, token, `${prefix}/issues/comments/${existingComment.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ body }),
    });
    return { status: 'updated', pullRequest: pullRequest.number, commentId: existingComment.id };
  }

  const createdComment = await requestJson(
    fetchImpl,
    apiUrl,
    token,
    `${prefix}/issues/${pullRequest.number}/comments`,
    { method: 'POST', body: JSON.stringify({ body }) },
  );
  return { status: 'created', pullRequest: pullRequest.number, commentId: createdComment.id };
}

async function main() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) throw new Error('GITHUB_EVENT_PATH is required.');

  const event = JSON.parse(await readFile(eventPath, 'utf8'));
  const result = await processWorkflowRun(event, {
    token: process.env.GITHUB_TOKEN,
    repository: process.env.GITHUB_REPOSITORY,
    defaultBranch: process.env.DEFAULT_BRANCH,
    apiUrl: process.env.GITHUB_API_URL,
    serverUrl: process.env.GITHUB_SERVER_URL,
  });
  console.log(`Frontend QA triage ${result.status}: ${result.reason || `PR #${result.pullRequest}`}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
