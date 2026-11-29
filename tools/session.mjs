// Headless editor sessions: one browser, one editor tab per character set.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Browser, ANIM, WORK } from './cdp.mjs';

export const CHARACTER = { Male: 'SK_Male.fbx', Female: 'SK_Female.fbx' };

const freePort = () => new Promise((res, rej) => {
  const s = net.createServer();
  s.once('error', rej);
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
});

export class Session {
  static async start({ headless = true } = {}) {
    const port = await freePort(), profile = path.join(WORK, 'profiles', `run-${process.pid}-${port}`);
    const s = new Session();
    s.profile = profile;
    s.browser = await Browser.launch({ port, profile, headless });
    s.tabs = {};
    return s;
  }

  // Editor tab with both wrestlers set to the character of this sex, at 30 fps.
  async tab(sex = 'Male', key = sex) {
    if (this.tabs[key]) return this.tabs[key];
    const page = await this.browser.newPage();
    await page.waitFor('window.__editor && window.__editor.api');
    const url = pathToFileURL(path.join(ANIM, 'Characters', CHARACTER[sex])).href;
    page.rig = await page.eval(`window.__editor.api.loadCharacter(${JSON.stringify(url)})`);
    await page.eval(`window.__editor.api.setFps(30)`);
    page.sex = sex;
    this.tabs[key] = page;
    return page;
  }

  async close() {
    await this.browser.close();
    for (let i = 0; i < 5; i++) {
      try { fs.rmSync(this.profile, { recursive: true, force: true }); break; } catch { await new Promise(r => setTimeout(r, 400)); }
    }
  }
}

/** Loads a clip built by dsl.mjs into the tab; returns what the editor reports. */
export async function applyClip(page, clip) {
  const { warnings, ...c } = clip;
  return page.eval(`window.__editor.api.applyClip(${JSON.stringify(c)}, { fps: 30 })`);
}

export async function sheet(page, file, opts) {
  const data = await page.eval(`window.__editor.api.sheet(${JSON.stringify(opts)})`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
  return file;
}
