import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchSipnoFrom500pxGraphQL } from '../src/lib/fivehundredpx.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../src/data/sipno-500px-snapshot.json');

const archive = await fetchSipnoFrom500pxGraphQL('sipno');
await writeFile(outPath, `${JSON.stringify(archive, null, 2)}\n`, 'utf8');

console.log(
  `Synced 500px profile @${archive.profile.username} (${archive.profile.displayName}): ${archive.photos.length}/${archive.profile.totalCount} photos saved to src/data/sipno-500px-snapshot.json`,
);
