import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRange, sliceStream } from './range.mjs';

const streamOf = (...chunks) =>
  new ReadableStream({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(Uint8Array.from(chunk)));
      controller.close();
    },
  });
const read = async (stream) => [...new Uint8Array(await new Response(stream).arrayBuffer())];

test('parses closed, open-ended and suffix ranges', () => {
  assert.deepEqual(parseRange('bytes=0-1', 100), { start: 0, end: 1 });
  assert.deepEqual(parseRange('bytes=90-', 100), { start: 90, end: 99 });
  assert.deepEqual(parseRange('bytes=-10', 100), { start: 90, end: 99 });
});

test('clamps ranges that run past the file', () => {
  assert.deepEqual(parseRange('bytes=50-999', 100), { start: 50, end: 99 });
  assert.deepEqual(parseRange('bytes=-999', 100), { start: 0, end: 99 });
});

test('flags ranges outside the file as unsatisfiable', () => {
  assert.equal(parseRange('bytes=100-', 100), 'unsatisfiable');
  assert.equal(parseRange('bytes=-0', 100), 'unsatisfiable');
});

test('ignores missing, malformed and multi-part ranges', () => {
  for (const header of [null, '', 'bytes=-', 'bytes=5-2', 'items=0-1', 'bytes=0-1,4-5']) {
    assert.equal(parseRange(header, 100), null);
  }
});

test('slices within and across chunks', async () => {
  const chunks = [[0, 1, 2], [3, 4, 5], [6, 7, 8]];
  assert.deepEqual(await read(sliceStream(streamOf(...chunks), 0, 8)), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(await read(sliceStream(streamOf(...chunks), 2, 6)), [2, 3, 4, 5, 6]);
  assert.deepEqual(await read(sliceStream(streamOf(...chunks), 4, 4)), [4]);
});
