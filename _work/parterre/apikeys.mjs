import { Session } from '../../tools/session.mjs';
const s = await Session.start();
try { const page = await s.tab('Male');
  console.log(await page.eval(`JSON.stringify({ api: Object.keys(window.__editor.api), app: Object.keys(window.__editor.app), ed: Object.keys(window.__editor) })`));
} finally { await s.close(); }
