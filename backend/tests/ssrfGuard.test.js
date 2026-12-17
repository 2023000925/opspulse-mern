const http = require('http');
const {
  validateTargetUrl,
  isPrivateOrReservedIPv4,
  isPrivateOrReservedIPv6,
  safeHttpRequest,
  buildPinnedLookup
} = require('../utils/ssrfGuard');

describe('SSRF Guard Security Tests', () => {
  test('blocks non-HTTP/HTTPS protocols and embedded credentials', async () => {
    await expect(validateTargetUrl('ftp://example.com/file')).rejects.toThrow(/HTTP and HTTPS/i);
    await expect(validateTargetUrl('file:///etc/passwd')).rejects.toThrow(/HTTP and HTTPS/i);
    await expect(validateTargetUrl('https://user:pass@example.com')).rejects.toThrow(/credentials/i);
  });

  test('blocks localhost, internal domains, and cloud metadata endpoints', async () => {
    await expect(validateTargetUrl('http://localhost:5000/api/health')).rejects.toThrow(/forbidden/i);
    await expect(validateTargetUrl('http://sub.localhost/test')).rejects.toThrow(/forbidden/i);
    await expect(validateTargetUrl('http://service.internal/health')).rejects.toThrow(/forbidden/i);
    await expect(validateTargetUrl('http://metadata.google.internal/computeMetadata/v1')).rejects.toThrow(
      /forbidden/i
    );
    await expect(validateTargetUrl('http://169.254.169.254/latest/meta-data')).rejects.toThrow(
      /forbidden/i
    );
  });

  test('identifies private, loopback, and reserved IPv4/IPv6 addresses', () => {
    expect(isPrivateOrReservedIPv4('127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIPv4('10.0.0.5')).toBe(true);
    expect(isPrivateOrReservedIPv4('172.16.4.1')).toBe(true);
    expect(isPrivateOrReservedIPv4('192.168.1.10')).toBe(true);
    expect(isPrivateOrReservedIPv4('169.254.169.254')).toBe(true);
    expect(isPrivateOrReservedIPv4('100.64.0.1')).toBe(true);
    expect(isPrivateOrReservedIPv4('0.0.0.0')).toBe(true);
    expect(isPrivateOrReservedIPv4('93.184.216.34')).toBe(false);

    expect(isPrivateOrReservedIPv6('::1')).toBe(true);
    expect(isPrivateOrReservedIPv6('::')).toBe(true);
    expect(isPrivateOrReservedIPv6('fe80::1')).toBe(true);
    expect(isPrivateOrReservedIPv6('fc00::1')).toBe(true);
    expect(isPrivateOrReservedIPv6('::ffff:127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIPv6('::ffff:192.168.0.1')).toBe(true);
    expect(isPrivateOrReservedIPv6('2606:2800:220:1:248:1893:25c8:1946')).toBe(false);
  });

  test('blocks hostnames whose DNS resolves to private/internal IP addresses', async () => {
    const fakeLookupPrivate = async () => [{ address: '10.12.0.5', family: 4 }];
    await expect(validateTargetUrl('https://evil-rebind.example', fakeLookupPrivate)).rejects.toThrow(
      /private, loopback, or reserved/i
    );

    const fakeLookupMixed = async () => [
      { address: '93.184.216.34', family: 4 },
      { address: '127.0.0.1', family: 4 }
    ];
    await expect(validateTargetUrl('https://dual-dns.example', fakeLookupMixed)).rejects.toThrow(
      /private, loopback, or reserved/i
    );
  });

  test('allows public hostnames resolving to public IP addresses', async () => {
    const fakeLookupPublic = async () => [{ address: '93.184.216.34', family: 4 }];
    const result = await validateTargetUrl('https://example.com/health', fakeLookupPublic);
    expect(result.resolvedAddress).toBe('93.184.216.34');
    expect(result.family).toBe(4);
  });

  test('revalidates redirects and blocks redirect to internal targets', async () => {
    // Start a tiny local server that redirects to 127.0.0.1
    const server = http.createServer((_req, res) => {
      res.writeHead(302, { Location: 'http://127.0.0.1:9999/secret' });
      res.end();
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();

    try {
      const fakePublicLookup = async () => [{ address: '127.0.0.1', family: 4 }];
      await expect(
        safeHttpRequest(`http://redirect-test.example:${port}/start`, {
          lookupFn: fakePublicLookup
        })
      ).rejects.toThrow(/private, loopback, or reserved/i);
    } finally {
      server.close();
    }
  });

  test('buildPinnedLookup supports both single-address and Node 24 { all: true } callbacks', (done) => {
    const pinned = buildPinnedLookup('93.184.216.34', 4);
    pinned('example.com', { all: true }, (err, list) => {
      expect(err).toBeNull();
      expect(list).toEqual([{ address: '93.184.216.34', family: 4 }]);
      pinned('example.com', {}, (err2, addr, fam) => {
        expect(err2).toBeNull();
        expect(addr).toBe('93.184.216.34');
        expect(fam).toBe(4);
        done();
      });
    });
  });
});
