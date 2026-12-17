const dns = require('dns').promises;
const http = require('http');
const https = require('https');
const net = require('net');
const AppError = require('./AppError');

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  '169.254.169.254'
]);

const BLOCKED_HOSTNAME_SUFFIXES = ['.localhost', '.local', '.internal', '.localdomain'];

/**
 * Converts an IPv4 address string into a 32-bit unsigned integer.
 */
function ipv4ToInt(ip) {
  const parts = ip.split('.').map((octet) => Number(octet));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return null;
  }
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
}

function inCidr4(ipInt, baseStr, maskBits) {
  const baseInt = ipv4ToInt(baseStr);
  if (baseInt === null) return false;
  const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

/**
 * Returns true if an IPv4 address is loopback, private, link-local, metadata, or non-public.
 */
function isPrivateOrReservedIPv4(ip) {
  const ipInt = ipv4ToInt(ip);
  if (ipInt === null) return true;

  const blockedRanges = [
    ['0.0.0.0', 8],       // Current network / unspecified
    ['10.0.0.0', 8],      // RFC 1918 private
    ['100.64.0.0', 10],   // Carrier-grade NAT (RFC 6598)
    ['127.0.0.0', 8],     // Loopback
    ['169.254.0.0', 16],  // Link-local & cloud metadata (169.254.169.254)
    ['172.16.0.0', 12],   // RFC 1918 private
    ['192.0.0.0', 24],    // IETF protocol assignments
    ['192.0.2.0', 24],    // TEST-NET-1
    ['192.168.0.0', 16],  // RFC 1918 private
    ['198.18.0.0', 15],   // Network benchmark tests
    ['198.51.100.0', 24], // TEST-NET-2
    ['203.0.113.0', 24],  // TEST-NET-3
    ['224.0.0.0', 4],     // Multicast
    ['240.0.0.0', 4]      // Reserved / Broadcast
  ];

  return blockedRanges.some(([base, bits]) => inCidr4(ipInt, base, bits));
}

/**
 * Expands an IPv6 address into 8 16-bit integer groups.
 */
function parseIPv6Groups(ip) {
  let clean = ip.split('%')[0].toLowerCase();

  // Handle embedded IPv4 tail (e.g., ::ffff:127.0.0.1)
  const lastColon = clean.lastIndexOf(':');
  if (lastColon !== -1 && clean.slice(lastColon + 1).includes('.')) {
    const ipv4Part = clean.slice(lastColon + 1);
    const ipInt = ipv4ToInt(ipv4Part);
    if (ipInt === null) return null;
    const high = ((ipInt >>> 16) & 0xffff).toString(16);
    const low = (ipInt & 0xffff).toString(16);
    clean = `${clean.slice(0, lastColon)}:${high}:${low}`;
  }

  const halves = clean.split('::');
  if (halves.length > 2) return null;

  const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];

  if (halves.length === 1 && left.length !== 8) return null;
  if (halves.length === 2 && left.length + right.length >= 8) return null;

  const missing = halves.length === 2 ? 8 - (left.length + right.length) : 0;
  const full = [...left, ...Array(missing).fill('0'), ...right];
  if (full.length !== 8) return null;

  const groups = full.map((g) => parseInt(g, 16));
  if (groups.some((n) => Number.isNaN(n) || n < 0 || n > 0xffff)) return null;
  return groups;
}

/**
 * Returns true if an IPv6 address is loopback, ULA, link-local, multicast, or IPv4-mapped private.
 */
function isPrivateOrReservedIPv6(ip) {
  const groups = parseIPv6Groups(ip);
  if (!groups) return true;

  const isZeroPrefix = groups.slice(0, 7).every((g) => g === 0);
  // :: (unspecified) and ::1 (loopback)
  if (isZeroPrefix && (groups[7] === 0 || groups[7] === 1)) return true;

  // ::ffff:0:0/96 (IPv4-mapped IPv6)
  if (
    groups[0] === 0 &&
    groups[1] === 0 &&
    groups[2] === 0 &&
    groups[3] === 0 &&
    groups[4] === 0 &&
    groups[5] === 0xffff
  ) {
    const mappedIpv4 = `${groups[6] >> 8}.${groups[6] & 0xff}.${groups[7] >> 8}.${groups[7] & 0xff}`;
    return isPrivateOrReservedIPv4(mappedIpv4);
  }

  // fc00::/7 (Unique local address)
  if ((groups[0] & 0xfe00) === 0xfc00) return true;
  // fe80::/10 (Link-local)
  if ((groups[0] & 0xffc0) === 0xfe80) return true;
  // ff00::/8 (Multicast)
  if ((groups[0] & 0xff00) === 0xff00) return true;
  // 2001:db8::/32 (Documentation)
  if (groups[0] === 0x2001 && groups[1] === 0x0db8) return true;
  // 100::/64 (Discard-only)
  if (groups[0] === 0x0100 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0) return true;

  return false;
}

function isBlockedIP(ip) {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateOrReservedIPv4(ip);
  if (version === 6) return isPrivateOrReservedIPv6(ip);
  return true;
}

/**
 * Validates URL syntax, protocol, hostname, and resolved DNS IP addresses to prevent SSRF.
 * Returns { parsedUrl, resolvedAddress, family }.
 */
async function validateTargetUrl(rawUrl, lookupFn = dns.lookup) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new AppError('Service URL is required', 400);
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl.trim());
  } catch {
    throw new AppError('Invalid URL format. Please provide a valid http:// or https:// URL.', 400);
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new AppError('Only HTTP and HTTPS protocols are permitted.', 400);
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new AppError('Embedded credentials in URLs are not permitted.', 400);
  }

  const hostname = parsedUrl.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!hostname) {
    throw new AppError('URL must contain a valid hostname.', 400);
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    BLOCKED_HOSTNAME_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    throw new AppError('Monitoring local, internal, or cloud metadata hostnames is forbidden.', 400);
  }

  if (net.isIP(hostname)) {
    if (isBlockedIP(hostname)) {
      throw new AppError('Monitoring loopback, private, or reserved IP addresses is forbidden.', 400);
    }
    return {
      parsedUrl,
      resolvedAddress: hostname,
      family: net.isIP(hostname)
    };
  }

  let records;
  try {
    records = await lookupFn(hostname, { all: true });
  } catch (err) {
    throw new AppError(`DNS resolution failed for hostname "${hostname}": ${err.message}`, 400);
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new AppError(`No DNS records found for hostname "${hostname}".`, 400);
  }

  for (const record of records) {
    if (!record.address || isBlockedIP(record.address)) {
      throw new AppError(
        `Blocked target: "${hostname}" resolves to a private, loopback, or reserved IP address.`,
        400
      );
    }
  }

  return {
    parsedUrl,
    resolvedAddress: records[0].address,
    family: records[0].family || net.isIP(records[0].address)
  };
}

function buildPinnedLookup(resolvedAddress, family) {
  return (_host, opts, cb) => {
    if (typeof opts === 'function') {
      return opts(null, resolvedAddress, family);
    }
    if (opts && opts.all) {
      return cb(null, [{ address: resolvedAddress, family }]);
    }
    return cb(null, resolvedAddress, family);
  };
}

/**
 * Performs an SSRF-safe HTTP/HTTPS GET request, pinning the validated DNS IP
 * and re-validating redirect targets up to maxRedirects.
 */
async function safeHttpRequest(rawUrl, options = {}) {
  const timeoutMs = options.timeoutMs || 8000;
  const maxRedirects = options.maxRedirects ?? 3;
  const lookupFn = options.lookupFn || dns.lookup;

  let currentUrl = rawUrl;
  let redirectsFollowed = 0;

  while (true) {
    const { parsedUrl, resolvedAddress, family } = await validateTargetUrl(currentUrl, lookupFn);
    const transport = parsedUrl.protocol === 'https:' ? https : http;

    const response = await new Promise((resolve, reject) => {
      let settled = false;
      const done = (fn, val) => {
        if (!settled) {
          settled = true;
          fn(val);
        }
      };

      const req = transport.request(
        {
          protocol: parsedUrl.protocol,
          hostname: parsedUrl.hostname,
          port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
          path: `${parsedUrl.pathname}${parsedUrl.search}`,
          method: 'GET',
          headers: {
            'User-Agent': 'OpsPulse-Monitor/1.0 (+https://opspulse.local)',
            Accept: '*/*'
          },
          // Pin socket to already-validated IP address to prevent DNS rebinding
          lookup: buildPinnedLookup(resolvedAddress, family),
          timeout: timeoutMs
        },
        (res) => {
          // Drain body up to a small cap so sockets close cleanly without OOM risk
          res.on('data', () => {});
          res.on('end', () => {
            done(resolve, {
              statusCode: res.statusCode,
              headers: res.headers,
              finalUrl: currentUrl
            });
          });
          res.on('error', (err) => done(reject, err));
        }
      );

      req.on('timeout', () => {
        req.destroy(new Error(`Request timed out after ${timeoutMs}ms`));
      });

      req.on('error', (err) => {
        done(reject, err);
      });

      req.end();
    });

    const isRedirect = [301, 302, 303, 307, 308].includes(response.statusCode);
    if (isRedirect && response.headers.location) {
      if (redirectsFollowed >= maxRedirects) {
        throw new Error(`Exceeded maximum redirects (${maxRedirects})`);
      }
      const nextUrl = new URL(response.headers.location, parsedUrl).toString();
      currentUrl = nextUrl;
      redirectsFollowed += 1;
      continue;
    }

    return response;
  }
}

module.exports = {
  isBlockedIP,
  isPrivateOrReservedIPv4,
  isPrivateOrReservedIPv6,
  validateTargetUrl,
  safeHttpRequest,
  buildPinnedLookup
};
