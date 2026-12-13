import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = process.cwd();
const tempBundle = path.join(os.tmpdir(), `nusakata-content-${process.pid}.mjs`);
const outputDirectory = path.join(root, 'public', 'audio');
const queuePath = path.join(os.tmpdir(), 'nusakata-speech-generation-queue.json');

try {
  await build({
    entryPoints: [path.join(root, 'src', 'game', 'content.ts')],
    outfile: tempBundle,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    logLevel: 'silent',
  });
  const content = await import(`${pathToFileURL(tempBundle).href}?v=${Date.now()}`);
  const phrases = new Set([
    'Halo! Ayo belajar membaca bersama NusaKata.',
    'Hebat! Jawabanmu benar.',
    'Belum tepat. Jawaban yang benar adalah',
  ]);
  const feedbackAliases = [];

  for (const lesson of [...content.LESSONS, ...content.COUNTING_LESSONS]) {
    for (const question of lesson.questions) {
      phrases.add(question.spoken);
      phrases.add(question.spokenPrompt ?? question.prompt);
      for (const option of question.options) {
        phrases.add(option.label);
        feedbackAliases.push([`Hebat! Jawabanmu benar. ${option.label}.`, ['Hebat! Jawabanmu benar.', option.label]]);
        feedbackAliases.push([`Belum tepat. Jawaban yang benar adalah ${option.label}.`, ['Belum tepat. Jawaban yang benar adalah', option.label]]);
      }
    }
  }

  const fileForPhrase = Object.fromEntries([...phrases].map((phrase) => {
    const hash = createHash('sha256').update(phrase).digest('hex').slice(0, 20);
    return [phrase, `${hash}.mp3`];
  }));
  const manifest = {
    ...fileForPhrase,
    ...Object.fromEntries(feedbackAliases.map(([alias, parts]) => [alias, parts.map((part) => fileForPhrase[part])])),
  };

  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  const missing = [];
  for (const [phrase, file] of Object.entries(fileForPhrase)) {
    try {
      await readFile(path.join(outputDirectory, file));
    } catch {
      missing.push({ phrase, file });
    }
  }
  await writeFile(queuePath, `${JSON.stringify(missing, null, 2)}\n`);
  console.log(`Manifest siap: ${Object.keys(manifest).length} teks, ${missing.length} klip perlu dibuat.`);
} finally {
  await rm(tempBundle, { force: true });
}
