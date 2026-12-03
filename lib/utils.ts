/**
 * Utility functions for the TW Downloader frontend.
 */

const URL_IN_TEXT_PATTERN = /https?:\/\/[^\s<>"'`]+/i;
const NO_PROTO_IN_TEXT_PATTERN =
  /(?:^|\s)((?:[a-z0-9-]+\.)*(?:x\.com|twitter\.com|t\.co|fxtwitter\.com|vxtwitter\.com|fixupx\.com)\/[^\s<>"'`]+)/i;

const WRAPPER_HOSTS = new Set([
  'fxtwitter.com',
  'www.fxtwitter.com',
  'vxtwitter.com',
  'www.vxtwitter.com',
  'fixupx.com',
  'www.fixupx.com',
]);

function isAllowedTwitterHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'x.com' ||
    host.endsWith('.x.com') ||
    host === 'twitter.com' ||
    host.endsWith('.twitter.com') ||
    host === 't.co' ||
    WRAPPER_HOSTS.has(host)
  );
}

/**
 * Extracts and normalizes a Twitter/X URL from raw user input using standard URL parsing.
 * Future-proof against new X subdomains (app.x.com, m.x.com, etc.), new path shapes
 * (/video/1, /i/web/status/..., future endpoints), new query params, share-sheet text,
 * missing protocols, t.co shortlinks, and fxtwitter/vxtwitter/fixupx links.
 *
 * @param input  Raw string pasted or typed by the user.
 * @returns      Normalized URL string, or `null` if no valid link was found.
 */
export function extractTwitterUrl(input: string): string | null {
  if (!input || typeof input !== 'string') return null;

  const trimmed = input.trim();
  if (!trimmed) return null;

  let candidate: string | null = null;

  const urlMatch = trimmed.match(URL_IN_TEXT_PATTERN);
  if (urlMatch) {
    candidate = urlMatch[0].replace(/[.,;!?)]+$/, '');
  } else {
    const noProtoMatch = trimmed.match(NO_PROTO_IN_TEXT_PATTERN);
    if (noProtoMatch && noProtoMatch[1]) {
      candidate = `https://${noProtoMatch[1].replace(/[.,;!?)]+$/, '')}`;
    }
  }

  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (!isAllowedTwitterHost(parsed.hostname)) {
      return null;
    }
    // Reject bare homepage URLs with no post/shortlink path (e.g. https://x.com/)
    if (!parsed.pathname || parsed.pathname === '/') {
      return null;
    }

    if (WRAPPER_HOSTS.has(parsed.hostname.toLowerCase())) {
      parsed.hostname = 'x.com';
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Validates that a string contains a recognisable Twitter or X video URL.
 *
 * @param url  Raw string pasted by the user.
 * @returns    `true` when the URL is acceptable; `false` otherwise.
 */
export function isValidTwitterUrl(url: string): boolean {
  return extractTwitterUrl(url) !== null;
}

/**
 * Truncates a string to `maxLength` characters, appending "…" if cut.
 *
 * @param text       The source string.
 * @param maxLength  Maximum number of characters (default 120).
 */
export function truncate(text: string, maxLength = 120): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '…';
}

/**
 * Derives a safe filename from the video title and quality label.
 *
 * @param title    Video title string from the API.
 * @param quality  Quality label, e.g. "720p".
 * @param ext      File extension, e.g. "mp4".
 */
export function buildFilename(title: string, quality: string, ext: string): string {
  const safeName = title
    .replace(/[^\w\s-]/g, '')   // strip special chars
    .replace(/\s+/g, '_')       // spaces → underscores
    .toLowerCase()
    .slice(0, 60);

  return `${safeName}_${quality}.${ext}`;
}
