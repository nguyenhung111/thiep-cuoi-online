// Run locally with Node and cwebp installed, then include the generated WebP files.
const { execFileSync } = require('node:child_process');
const { mkdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(path.join(root, 'config.js'), 'utf8'), sandbox);
const config = sandbox.window.WEDDING_CONFIG;
const album = new Set(config.photos.album);

for (const [source, widths] of Object.entries(config.photoPreviewWidths)) {
  const previewWidths = album.has(source) ? [240, ...widths] : widths;
  for (const width of previewWidths) {
    const output = path.join(root, source
      .replace(/^public\/assets\//, 'public/assets/previews/')
      .replace(/\.jpe?g$/i, `-${width}.webp`));
    mkdirSync(path.dirname(output), { recursive: true });
    const quality = width === 240 ? '82' : '89';
    execFileSync('cwebp', [
      '-quiet', '-q', quality, '-m', '5', '-sharp_yuv', '-mt', '-metadata', 'icc',
      '-resize', String(width), '0', path.join(root, source), '-o', output,
    ], { stdio: 'inherit' });
  }
}
