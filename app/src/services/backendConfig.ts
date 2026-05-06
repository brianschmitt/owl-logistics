let BACKEND_URL = 'http://localhost:3000';
try {
  const config = require('../config/backend.json');
  if (config.url) BACKEND_URL = config.url;
} catch {}

export function getBackendUrl(): string {
  return BACKEND_URL;
}
