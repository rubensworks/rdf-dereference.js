import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Runs the built CLI, so the project must be built first
describe('rdf-dereference', () => {
  let directory: string;

  beforeEach(async() => {
    directory = await mkdtemp(join(tmpdir(), 'rdf-dereference-'));
  });

  afterEach(async() => {
    await rm(directory, { recursive: true, force: true });
  });

  it('exits quietly once the reader of the output is gone', async() => {
    // More output than the buffer of a pipe, so that it is still writing when the reader is gone
    const file = join(directory, 'data.nt');
    await writeFile(file, Array.from({ length: 20_000 }, (_, i) => `<ex:s${i}> <ex:p> "${i}" .\n`).join(''));
    const child = spawn(process.execPath, [ join(__dirname, '..', 'bin', 'Runner.js'), file ]);
    let stderr = '';
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.stdout.once('data', () => child.stdout.destroy());
    const code = await new Promise(resolve => child.on('close', resolve));
    expect(stderr).toBe('');
    expect(code).toBe(0);
  });
});
