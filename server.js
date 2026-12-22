'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const dns = require('dns').promises;
const PhishGuard = require('./engine.js');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const SAFE_BROWSING_KEY = process.env.GOOGLE_SAFE_BROWSING_API_KEY || '';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 16384) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

async function queryGoogleSafeBrowsing(urls) {
  const endpoint = `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(
    SAFE_BROWSING_KEY
  )}`;
  const body = {
    client: { clientId: 'phishguard-community', clientVersion: '2.0.0' },
    threatInfo: {
      threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
      platformTypes: ['ANY_PLATFORM'],
      threatEntryTypes: ['URL'],
      threatEntries: urls.map((url) => ({ url }))
    }
  };
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000)
  });
  if (!resp.ok) {
    throw new Error(`Safe Browsing API returned HTTP ${resp.status}`);
  }
  const data = await resp.json();
  const matchesByUrl = new Map();
  for (const m of data.matches || []) {
    const u = m.threat && m.threat.url;
    if (!u) continue;
    if (!matchesByUrl.has(u)) matchesByUrl.set(u, []);
    matchesByUrl.get(u).push(m.threatType);
  }
  return urls.map((u) => {
    const host = new URL(u).hostname;
    const threats = matchesByUrl.get(u) || [];
    return {
      url: u,
      host,
      status: threats.length ? 'malicious' : 'no_match',
      threats
    };
  });
}

async function checkUrlsFallback(urls) {
  const results = [];
  for (const u of urls) {
    const parsed = new URL(u);
    const host = parsed.hostname;
    let dnsResolved = false;
    try {
      await dns.lookup(host);
      dnsResolved = true;
    } catch {
      dnsResolved = false;
    }
    const localReport = PhishGuard.analyze(u, 'url');
    results.push({
      url: u,
      host,
      status: localReport.score >= 85 ? 'malicious' : 'unavailable',
      threats: localReport.score >= 85 ? ['HIGH_RISK_HEURISTIC'] : [],
      dnsResolved,
      note: SAFE_BROWSING_KEY
        ? undefined
        : 'GOOGLE_SAFE_BROWSING_API_KEY not configured; returned DNS + local heuristic check.'
    });
  }
  return results;
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && reqUrl.pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      safeBrowsingConfigured: Boolean(SAFE_BROWSING_KEY),
      version: '2.0.0'
    });
  }

  if (req.method === 'POST' && reqUrl.pathname === '/api/reputation') {
    try {
      const body = await readJsonBody(req);
      const rawUrls = Array.isArray(body.urls) ? body.urls.slice(0, 5) : [];
      const validUrls = [];
      for (const item of rawUrls) {
        try {
          const parsed = new URL(String(item));
          if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            validUrls.push(parsed.href);
          }
        } catch {
          // Ignore malformed URLs
        }
      }
      if (!validUrls.length) {
        return sendJson(res, 400, { error: 'Provide at least one valid http(s) URL.' });
      }
      const results = SAFE_BROWSING_KEY
        ? await queryGoogleSafeBrowsing(validUrls)
        : await checkUrlsFallback(validUrls);

      return sendJson(res, 200, {
        provider: SAFE_BROWSING_KEY ? 'google_safe_browsing' : 'local_dns_heuristic',
        results
      });
    } catch (err) {
      return sendJson(res, 500, { error: err.message || 'Lookup failed' });
    }
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    return res.end('Method Not Allowed');
  }

  let filePath = reqUrl.pathname === '/' ? '/index.html' : decodeURIComponent(reqUrl.pathname);
  const resolved = path.resolve(ROOT, '.' + filePath);
  if (!resolved.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not Found');
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    });
    res.end(req.method === 'HEAD' ? undefined : content);
  });
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`PhishGuard companion server running at http://localhost:${PORT}`);
  });
}

module.exports = server;
