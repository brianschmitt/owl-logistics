#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const source = path.join(ROOT, 'demo-config.json');

if (!fs.existsSync(source)) {
  console.error('Error: demo-config.json not found at project root.');
  process.exit(1);
}

const rnDest = path.join(ROOT, 'app', 'src', 'config', 'demo.json');
const backendDest = path.join(ROOT, 'backend', 'assets', 'demo-config.private.json');

fs.mkdirSync(path.dirname(rnDest), { recursive: true });
fs.mkdirSync(path.dirname(backendDest), { recursive: true });

fs.copyFileSync(source, rnDest);
fs.copyFileSync(source, backendDest);

console.log('[sync-config] Copied demo-config.json → app + backend');
