// Minimal Chrome DevTools Protocol client for driving the Motion Editor in headless
// Chrome or Edge. No dependencies (Node 22 or newer: global fetch and WebSocket).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const TOOLS = path.dirname(fileURLToPath(import.meta.url));
export const ANIM = path.dirname(TOOLS);
// Folder for browser profiles, screenshots and other test output. MOTION_WORK moves it out of the repository.
export const WORK = process.env.MOTION_WORK || path.join(ANIM, '_work');
export const EDITOR_URL = pathToFileURL(path.join(ANIM, 'MotionEditor.html')).href;

const CANDIDATES = [
  process.env.MOTION_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/pw-browsers/chromium',
].filter(Boolean);

export function findBrowser() {
  for (const c of CANDIDATES) if (fs.existsSync(c)) return c;
  throw new Error('No Chrome or Edge found. Set MOTION_BROWSER to the executable.');
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

export class Browser {
  constructor(port, proc) { this.port = port; this.proc = proc; this.seq = 0; this.pending = new Map(); this.handlers = new Map(); }

  static async launch({ port = 9333, profile, headless = true, width = 1680, height = 1000 } = {}) {
    profile = profile || path.join(WORK, 'profiles', 'p' + port);
    fs.mkdirSync(profile, { recursive: true });
    const args = [
      `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
      '--disable-extensions', '--disable-sync', '--disable-component-update', '--disable-features=Translate,msEdgeSidebarV2,msHubApps',
      '--allow-file-access-from-files', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
      `--window-size=${width},${height}`, '--force-device-scale-factor=1', '--mute-audio', '--hide-scrollbars',
    ];
    if (headless) args.push('--headless=new');
    args.push('about:blank');
    const proc = spawn(findBrowser(), args, { stdio: 'ignore', detached: false });
    const b = new Browser(port, proc);
    await b.connect();
    return b;
  }

  static async attach(port = 9333) { const b = new Browser(port, null); await b.connect(1); return b; }

  async connect(tries = 60) {
    let info = null;
    for (let i = 0; i < tries; i++) {
      try { info = await (await fetch(`http://127.0.0.1:${this.port}/json/version`)).json(); break; } catch { await sleep(250); }
    }
    if (!info) throw new Error(`No browser on port ${this.port}`);
    this.ws = new WebSocket(info.webSocketDebuggerUrl);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = () => rej(new Error('CDP socket failed')); });
    this.ws.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(m.error.message + (m.error.data ? ': ' + m.error.data : ''))) : res(m.result);
      } else if (m.method) {
        const h = this.handlers.get(m.sessionId || '');
        if (h) h(m);
      }
    };
    // A closed socket fails every waiting command, so a caller never waits forever
    // (Chrome may close the socket before it answers Browser.close).
    this.ws.onclose = () => {
      for (const { rej } of this.pending.values()) rej(new Error('CDP socket closed'));
      this.pending.clear();
    };
  }

  send(method, params = {}, sessionId) {
    const id = ++this.seq;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  async newPage(url = EDITOR_URL, { width = 1680, height = 1000 } = {}) {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank', newWindow: false });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this, targetId, sessionId);
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await page.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});
    if (url) await page.goto(url);
    return page;
  }

  async pages() {
    const list = await (await fetch(`http://127.0.0.1:${this.port}/json/list`)).json();
    return list.filter(t => t.type === 'page');
  }

  async attachPage(targetId) {
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this, targetId, sessionId);
    await page.send('Runtime.enable');
    return page;
  }

  async close() {
    try { await Promise.race([this.send('Browser.close'), sleep(5000)]); } catch {}
    try { this.ws.close(); } catch {}
    if (this.proc) { await sleep(300); try { this.proc.kill(); } catch {} }
  }

  detach() { try { this.ws.close(); } catch {} }
}

export class Page {
  constructor(browser, targetId, sessionId) {
    this.browser = browser; this.targetId = targetId; this.sessionId = sessionId; this.console = [];
    browser.handlers.set(sessionId, m => {
      if (m.method === 'Runtime.consoleAPICalled') {
        const text = m.params.args.map(a => a.value !== undefined ? String(a.value) : a.description || a.type).join(' ');
        this.console.push(`[${m.params.type}] ${text}`);
      } else if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        this.console.push(`[exception] ${d.exception && d.exception.description || d.text}`);
      } else if (m.method === 'Page.loadEventFired' && this._load) { this._load(); this._load = null; }
    });
  }

  send(method, params = {}) { return this.browser.send(method, params, this.sessionId); }

  async goto(url) {
    const loaded = new Promise(r => { this._load = r; });
    await this.send('Page.navigate', { url });
    await Promise.race([loaded, sleep(60000)]);
  }

  // Evaluate an expression (or the body of an async arrow function) in the page.
  async eval(expression, { timeout = 600000 } = {}) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout, userGesture: true });
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error('Page error: ' + (d.exception && (d.exception.description || d.exception.value) || d.text));
    }
    return r.result.value;
  }

  // Call a function source with JSON-serialisable arguments.
  call(fn, ...args) {
    return this.eval(`(${fn.toString()})(...${JSON.stringify(args)})`);
  }

  async waitFor(expression, { timeout = 120000, every = 100 } = {}) {
    const t0 = Date.now();
    for (;;) {
      if (await this.eval(`!!(${expression})`)) return true;
      if (Date.now() - t0 > timeout) throw new Error(`Timed out waiting for ${expression}`);
      await sleep(every);
    }
  }

  async screenshot(file, clip) {
    const p = { format: 'png', captureBeyondViewport: false };
    if (clip) p.clip = { ...clip, scale: clip.scale || 1 };
    const { data } = await this.send('Page.captureScreenshot', p);
    const buf = Buffer.from(data, 'base64');
    if (file) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buf); }
    return buf;
  }

  async close() { try { await this.browser.send('Target.closeTarget', { targetId: this.targetId }); } catch {} }
}

export { sleep };
