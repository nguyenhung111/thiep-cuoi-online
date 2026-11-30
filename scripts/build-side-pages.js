const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT_DIR = path.resolve(__dirname, '..');

function escapeHtmlAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function loadWeddingConfig() {
  const configPath = path.join(ROOT_DIR, 'config.js');
  const code = fs.readFileSync(configPath, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  return sandbox.window.WEDDING_CONFIG || {};
}

function buildSideDescription(sideCfg) {
  const eventTitle =
    (sideCfg.calendarEvent && sideCfg.calendarEvent.title) ||
    `${sideCfg.firstPersonName || ''} & ${sideCfg.secondPersonName || ''}`.trim();
  const dateLabel = sideCfg.heroDate ? ` · ${sideCfg.heroDate}` : '';
  return `Thiệp mời tham dự ${eventTitle}${dateLabel}`;
}

function renderSideHtml(templateHtml, sideCfg, ogImageUrl) {
  const titleText = escapeHtmlAttr(sideCfg.pageTitle || 'Thiệp Cưới Online');
  const descText = escapeHtmlAttr(buildSideDescription(sideCfg));

  let html = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${titleText}</title>`)
    .replace(
      /<meta name="description" content="[^"]*">/,
      `<meta name="description" content="${descText}">`
    )
    .replace(
      /<meta property="og:title" content="[^"]*">/,
      `<meta property="og:title" content="${titleText}">`
    )
    .replace(
      /<meta property="og:description" content="[^"]*">/,
      `<meta property="og:description" content="${descText}">`
    );

  if (ogImageUrl) {
    const safeImg = escapeHtmlAttr(ogImageUrl);
    if (html.includes('property="og:image"')) {
      html = html.replace(
        /<meta property="og:image" content="[^"]*">/,
        `<meta property="og:image" content="${safeImg}">`
      );
    } else {
      html = html.replace(
        /<meta property="og:description" content="[^"]*">/,
        `$&` + `\n  <meta property="og:image" content="${safeImg}">`
      );
    }
  }

  return html;
}

function main() {
  const config = loadWeddingConfig();
  const sides = config.sides || {};
  const templateHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  const prodHost = (process.env.VERCEL_PROJECT_PRODUCTION_URL || '').trim();
  const heroPhoto = config.photos && config.photos.hero ? config.photos.hero.replace(/^\/+/, '') : '';
  const ogImageUrl = prodHost && heroPhoto ? `https://${prodHost}/${heroPhoto}` : '';

  const outputs = [
    { fileName: 'nha-trai.html', sideKey: 'nha_trai' },
    { fileName: 'nha-gai.html', sideKey: 'nha_gai' },
  ];

  for (const { fileName, sideKey } of outputs) {
    const sideCfg = sides[sideKey];
    if (!sideCfg) {
      throw new Error(`Missing side configuration for "${sideKey}" in config.js`);
    }
    const outputHtml = renderSideHtml(templateHtml, sideCfg, ogImageUrl);
    fs.writeFileSync(path.join(ROOT_DIR, fileName), outputHtml, 'utf8');
    console.log(`Generated ${fileName} (${sideCfg.pageTitle})`);
  }
}

main();
