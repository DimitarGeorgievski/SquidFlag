import fs from 'node:fs';
import path from 'node:path';

const apiUrl = process.env.API_URL ?? 'http://localhost:4000';

let parsedUrl;

try {
  parsedUrl = new URL(apiUrl);
} catch {
  throw new Error('API_URL must be a valid absolute URL');
}

if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
  throw new Error('API_URL must use HTTP or HTTPS');
}

if (parsedUrl.username || parsedUrl.password) {
  throw new Error('API_URL must not contain credentials');
}

const configPath = path.join(import.meta.dirname, 'public', 'runtime-config.js');

fs.writeFileSync(
  configPath,
  `window.__SQUIDFLAG_CONFIG__ = Object.freeze(${JSON.stringify({
    apiUrl: parsedUrl.toString().replace(/\/$/, ''),
  })});\n`,
  { mode: 0o644 },
);

await import('./server.js');
