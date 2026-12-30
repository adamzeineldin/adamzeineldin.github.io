// Runs only for .mp4 files (see run_worker_first in wrangler.jsonc).
// Cloudflare's static assets ignore Range requests, which Safari needs for video.
import { parseRange, sliceStream } from './range.mjs';

// The assets binding sends no Content-Length, so each file is measured once
// per Worker instance. ETags are content hashes, so entries never go stale.
const sizesByEtag = new Map();

async function getSize(etag, request, env) {
  if (!sizesByEtag.has(etag)) {
    const file = await env.ASSETS.fetch(new Request(request.url));
    if (!file.ok) throw new Error(`Could not measure ${request.url}: ${file.status}`);
    sizesByEtag.set(etag, (await file.arrayBuffer()).byteLength);
  }
  return sizesByEtag.get(etag);
}

export default {
  async fetch(request, env) {
    const asset = await env.ASSETS.fetch(request);
    if (request.method !== 'GET' || asset.status !== 200 || !asset.body) return asset;

    const headers = new Headers(asset.headers);
    headers.set('Accept-Ranges', 'bytes');
    const fullResponse = () => new Response(asset.body, { status: 200, headers });

    const etag = asset.headers.get('ETag');
    const rangeHeader = request.headers.get('Range');
    const ifRange = request.headers.get('If-Range');
    if (!etag || !rangeHeader || (ifRange !== null && ifRange !== etag)) return fullResponse();

    const size = await getSize(etag, request, env);
    const range = parseRange(rangeHeader, size);
    if (range === null) return fullResponse();

    if (range === 'unsatisfiable') {
      await asset.body.cancel();
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    }

    const { start, end } = range;
    const length = end - start + 1;
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    headers.set('Content-Length', String(length));
    const body = sliceStream(asset.body, start, end).pipeThrough(new FixedLengthStream(length));
    return new Response(body, { status: 206, headers });
  },
};
