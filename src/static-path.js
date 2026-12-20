// Maps a request URL to a file inside the repository (used by the local server in scripts/render.mjs).
import path from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};

export const contentType = (file) => TYPES[path.extname(file)] ?? 'application/octet-stream';

/**
 * Parses the path by hand instead of with `new URL`, which silently collapses "..", so that any
 * attempt to climb out of the repository is refused instead of being quietly rewritten.
 * @returns {string|null} absolute path, or null when the URL is malformed or climbs out of the root
 */
export function resolveStaticPath(root, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.split(/[?#]/)[0]);
  } catch {
    return null;
  }
  if (pathname.split(/[\\/]/).includes('..')) return null;
  if (pathname === '/') pathname = '/public/index.html';
  const file = path.resolve(root, `.${pathname}`);
  return file.startsWith(root + path.sep) ? file : null;
}
