const RANGE_PATTERN = /^bytes=(\d*)-(\d*)$/;

/**
 * Parse a single-part Range header.
 * Returns { start, end } (inclusive), 'unsatisfiable', or null to ignore it.
 */
export function parseRange(header, size) {
  const match = RANGE_PATTERN.exec(header ?? '');
  if (!match || (match[1] === '' && match[2] === '')) return null;

  const [, first, last] = match;
  if (first === '') {
    const length = Number(last);
    if (length === 0) return 'unsatisfiable';
    return { start: Math.max(size - length, 0), end: size - 1 };
  }

  const start = Number(first);
  const end = last === '' ? size - 1 : Math.min(Number(last), size - 1);
  if (start >= size) return 'unsatisfiable';
  return end < start ? null : { start, end };
}

/** Stream only bytes start..end (inclusive), without buffering the whole file. */
export function sliceStream(stream, start, end) {
  const reader = stream.getReader();
  let offset = 0;

  return new ReadableStream({
    async pull(controller) {
      while (offset <= end) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunkStart = offset;
        offset += value.byteLength;
        if (offset <= start) continue;

        controller.enqueue(value.subarray(Math.max(start - chunkStart, 0), end + 1 - chunkStart));
        if (offset <= end) return;
      }
      controller.close();
      await reader.cancel();
    },
    cancel: (reason) => reader.cancel(reason),
  });
}
