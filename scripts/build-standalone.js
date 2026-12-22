'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const eng = fs.readFileSync(path.join(root, 'engine.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

html = html.replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}\n</style>`);
html = html.replace(
  /<script src="engine\.js"><\/script>\s*<script src="app\.js"><\/script>/,
  () => `<script>\n${eng}\n</script>\n  <script>\n${app}\n</script>`
);

const outPath = path.join(root, 'PhishGuard_Threat_Intelligence(1).html');
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built ${path.basename(outPath)} (${html.length} bytes)`);
