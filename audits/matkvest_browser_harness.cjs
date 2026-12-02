'use strict';
const {readFile, mkdtemp, rm} = require('node:fs/promises');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {createServer} = require('node:http');
const {extname, resolve, sep} = require('node:path');
const {chromium,firefox,webkit} = require('playwright');

const root = resolve(__dirname, '..');
const prefix = '/matkvest/';
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

async function withMatkvestBrowser(run) {
  let originAvailable = true;
  const server = createServer(async (request, response) => {
    if (!originAvailable) { request.socket.destroy(); return; }
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (!pathname.startsWith(prefix)) return response.writeHead(404).end();
      const file = resolve(root, pathname.slice(prefix.length) || 'index.html');
      if (!file.startsWith(root + sep)) return response.writeHead(404).end();
      const body = await readFile(file);
      response.writeHead(200, {
        'Content-Type': mime[extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      }).end(body);
    } catch (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  let firefoxHome;
  try {
    const engine=process.env.MATKVEST_BROWSER||'chromium';
    const type={chromium,firefox,webkit}[engine];
    if(!type)throw Error('Unknown browser engine '+engine);
    // Firefox rejects a root process with a HOME owned by a different user in CI.
    // Use a private, process-owned home without relaxing its sandbox settings.
    if(engine==='firefox') firefoxHome=await mkdtemp(join(tmpdir(),'matkvest-firefox-home-'));
    const browser=await type.launch({headless:true,...(engine==='chromium'?{executablePath:process.env.MATKVEST_CHROMIUM||undefined,args:['--no-sandbox']}:engine==='firefox'?{env:{...process.env,HOME:firefoxHome}}:{})});
    try {
      const network = {
        setAvailable(value) {
          originAvailable = Boolean(value);
          if (!originAvailable) server.closeAllConnections();
        },
      };
      await run(browser, 'http://127.0.0.1:' + server.address().port + prefix, network);
    } finally {
      await browser.close();
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
    if(firefoxHome) await rm(firefoxHome,{recursive:true,force:true});
  }
}

async function openGrade5Textbook(page) {
  await page.evaluate(() => openGrade(5));
  await page.locator('#grade5Vue[data-v-app] #mk-g5-textbook-nav').waitFor({state: 'attached'});
}

module.exports = {withMatkvestBrowser, openGrade5Textbook};
