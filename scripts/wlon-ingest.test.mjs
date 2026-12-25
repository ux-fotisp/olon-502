import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ingestScript = fileURLToPath(new URL('./wlon-ingest.mjs', import.meta.url));

function poemEntry({ slug, status, title = 'Δοκιμή', body = 'Κείμενο δοκιμής' }) {
  return [
    '[entry]',
    '[type]poem[/type]',
    `[slug]${slug}[/slug]`,
    `[status]${status}[/status]`,
    ...(status === 'published'
      ? [
          '[year]2026[/year]',
          '[tags]poetry, archive[/tags]',
          '[description_el]Σύντομη περιγραφή[/description_el]',
          '[description_en]A short description[/description_en]',
        ]
      : []),
    `[poem_title]${title}[/poem_title]`,
    `[poem]${body}[/poem]`,
    '[/entry]',
  ].join('\n');
}

function runIngest(t, source, { flags = [], manifest, existingFiles = {} } = {}) {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'wlon-ingest-test-'));
  t.after(() => fs.rmSync(repoRoot, { recursive: true, force: true }));

  const sourcePath = path.join(repoRoot, 'source.txt');
  fs.writeFileSync(sourcePath, source, 'utf8');

  if (manifest) {
    fs.writeFileSync(
      path.join(repoRoot, 'content-manifest.lock.json'),
      `${JSON.stringify(manifest, null, 2)}\n`,
      'utf8',
    );
  }

  for (const [relativePath, contents] of Object.entries(existingFiles)) {
    const absolutePath = path.join(repoRoot, relativePath);
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, contents, 'utf8');
  }

  const result = spawnSync(
    process.execPath,
    [ingestScript, '--from-txt', sourcePath, ...flags],
    { cwd: repoRoot, encoding: 'utf8' },
  );

  return { repoRoot, result };
}

test('unpublished entries stay out of public MDX and the manifest, even with --all', (t) => {
  const { repoRoot, result } = runIngest(t, poemEntry({ slug: 'private-poem', status: 'unpublished' }), {
    flags: ['--all'],
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Skipped unpublished entries: 1/);
  assert.equal(fs.existsSync(path.join(repoRoot, 'src/content/poems/private-poem.mdx')), false);
  assert.equal(fs.existsSync(path.join(repoRoot, 'content-manifest.lock.json')), false);
});

test('published entries are written to MDX and recorded in the manifest', (t) => {
  const { repoRoot, result } = runIngest(t, poemEntry({ slug: 'public-poem', status: 'published' }));

  assert.equal(result.status, 0, result.stderr);
  const mdxPath = path.join(repoRoot, 'src/content/poems/public-poem.mdx');
  assert.equal(fs.existsSync(mdxPath), true);
  assert.match(fs.readFileSync(mdxPath, 'utf8'), /titleEl: "Δοκιμή"/);

  const manifest = JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'content-manifest.lock.json'), 'utf8'),
  );
  assert.equal(manifest.entries['public-poem'].status, 'published');
});

test('a published entry cannot be silently changed to unpublished', (t) => {
  const originalMdx = 'Existing public content';
  const originalManifest = {
    schemaVersion: 1,
    sourceDocument: 'Wlon-Content — Ingestion-Ready',
    entries: {
      'public-poem': {
        type: 'poem',
        status: 'published',
        filePath: 'src/content/poems/public-poem.mdx',
        sha256: 'existing-hash',
        immutableSlug: true,
      },
    },
  };
  const manifestText = `${JSON.stringify(originalManifest, null, 2)}\n`;
  const { repoRoot, result } = runIngest(
    t,
    poemEntry({ slug: 'public-poem', status: 'unpublished', body: 'Changed content' }),
    {
      manifest: originalManifest,
      existingFiles: { 'src/content/poems/public-poem.mdx': originalMdx },
    },
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /requires a separately reviewed unpublish change/);
  assert.equal(
    fs.readFileSync(path.join(repoRoot, 'src/content/poems/public-poem.mdx'), 'utf8'),
    originalMdx,
  );
  assert.equal(
    fs.readFileSync(path.join(repoRoot, 'content-manifest.lock.json'), 'utf8'),
    manifestText,
  );
});

test('a published entry cannot be silently changed to draft_ignore', (t) => {
  const manifest = {
    schemaVersion: 1,
    sourceDocument: 'Wlon-Content — Ingestion-Ready',
    entries: {
      'public-poem': {
        type: 'poem',
        status: 'published',
        filePath: 'src/content/poems/public-poem.mdx',
        sha256: 'existing-hash',
        immutableSlug: true,
      },
    },
  };
  const { result } = runIngest(
    t,
    poemEntry({ slug: 'public-poem', status: 'draft_ignore' }),
    { manifest },
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /changed from published to "draft_ignore"/);
});
