/** Build sandboxed HTML document for running JS / DOM study cases safely */
export function buildJsSandboxDoc(
  jsOrHtml: string,
  runId: number,
  lightSurface: boolean
): string {
  const trimmed = jsOrHtml.trim();
  const isFullHtml =
    trimmed.startsWith('<!') ||
    trimmed.startsWith('<html') ||
    trimmed.includes('<body') ||
    (trimmed.startsWith('<') && trimmed.includes('</'));

  const bridge = `<script data-studyhub="bridge">
(function(){
  const RUN_ID = ${runId};
  const IS_FULL_HTML = ${isFullHtml ? 'true' : 'false'};
  let hadError = false;

  // In-memory Storage shim so Lesson 6/7 localStorage works inside strict sandbox="allow-scripts"
  function makeStorage() {
    const map = new Map();
    return {
      get length() { return map.size; },
      key(i) { return Array.from(map.keys())[i] ?? null; },
      getItem(k) { const v = map.get(String(k)); return v === undefined ? null : v; },
      setItem(k, v) { map.set(String(k), String(v)); },
      removeItem(k) { map.delete(String(k)); },
      clear() { map.clear(); }
    };
  }
  try { window.localStorage.getItem('__sh'); } catch {
    try { Object.defineProperty(window, 'localStorage', { value: makeStorage(), configurable: true }); } catch {}
  }
  try { window.sessionStorage.getItem('__sh'); } catch {
    try { Object.defineProperty(window, 'sessionStorage', { value: makeStorage(), configurable: true }); } catch {}
  }

  const fmt = (val) => {
    if (val === undefined) return 'undefined';
    if (val === null) return 'null';
    if (typeof val === 'string') return val;
    if (val instanceof Error) return val.message || String(val);
    if (typeof HTMLElement !== 'undefined' && val instanceof HTMLElement) {
      return '<' + val.tagName.toLowerCase() + (val.id ? '#' + val.id : '') + '>';
    }
    if (typeof val === 'object') {
      try {
        const compact = JSON.stringify(val);
        if (compact && compact.length <= 72) return compact;
        return JSON.stringify(val, null, 2);
      } catch {
        return String(val);
      }
    }
    return String(val);
  };

  const post = (payload) => {
    try {
      parent.postMessage(Object.assign({ __studyhub_js: true, runId: RUN_ID }, payload), '*');
    } catch {}
  };

  const send = (kind, args) => {
    const text = Array.from(args).map(fmt).join(' ');
    post({ kind, text });
  };

  const origLog = console.log, origInfo = console.info, origWarn = console.warn, origErr = console.error, origClear = console.clear;
  console.log = function(){ send('stdout', arguments); origLog.apply(console, arguments); };
  console.info = function(){ send('stdout', arguments); origInfo.apply(console, arguments); };
  console.warn = function(){ send('warn', arguments); origWarn.apply(console, arguments); };
  console.error = function(){ hadError = true; send('stderr', arguments); origErr.apply(console, arguments); };
  console.clear = function(){ post({ kind: 'clear' }); if (origClear) origClear.apply(console, arguments); };

  window.alert = function(msg){ send('info', ['[alert]', msg]); };

  window.addEventListener('error', function(e){
    hadError = true;
    const loc = e.lineno ? ' (line ' + e.lineno + ')' : '';
    post({ kind: 'stderr', text: (e.message || 'Runtime error') + loc });
    post({ kind: 'status', status: 'Error' });
  });
  window.addEventListener('unhandledrejection', function(e){
    hadError = true;
    post({ kind: 'stderr', text: 'Uncaught Promise: ' + fmt(e.reason) });
    post({ kind: 'status', status: 'Error' });
  });

  window.addEventListener('message', function(e){
    if (e.data && e.data.__studyhub_theme) {
      document.documentElement.setAttribute('data-sh-theme', e.data.__studyhub_theme);
    }
  });

  let lastDom = null;
  function detectDom() {
    if (!document.body) return false;
    if (IS_FULL_HTML) return true;
    const app = document.getElementById('app');
    if (app && (app.children.length > 0 || (app.textContent || '').trim().length > 0)) {
      return true;
    }
    for (const node of Array.from(document.body.childNodes)) {
      if (node.nodeType === 3 && (node.textContent || '').trim().length > 0) return true;
      if (node.nodeType === 1) {
        const el = node;
        if (el.id === 'app') continue;
        if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
        return true;
      }
    }
    return false;
  }

  function reportDom(isDone) {
    const hasDom = detectDom();
    if (hasDom !== lastDom) {
      lastDom = hasDom;
      post({ kind: 'dom_state', hasDom });
    }
    if (isDone) {
      post({ kind: 'done', ok: !hadError, hasDom });
    }
  }

  window.addEventListener('DOMContentLoaded', function(){
    reportDom(false);
    if (document.body && typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(function(){ reportDom(false); });
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  });

  window.addEventListener('load', function(){
    setTimeout(function(){ reportDom(true); }, 0);
  });
})();
</script>`;

  const baseThemeStyle = `<style data-studyhub="theme">
  :root { color-scheme: dark; }
  :root[data-sh-theme="light"] { color-scheme: light; }
  :root[data-sh-theme="light"] body { background: #ffffff; color: #15181e; }
  :root[data-sh-theme="light"] button { border-color: #cbd5e1; background: #f1f5f9; color: #0f172a; }
  :root[data-sh-theme="light"] input, :root[data-sh-theme="light"] select, :root[data-sh-theme="light"] textarea {
    border-color: #cbd5e1; background: #ffffff; color: #0f172a;
  }
</style>`;

  const htmlAttr = lightSurface
    ? ' data-sh-theme="light"'
    : ' data-sh-theme="dark"';

  if (isFullHtml) {
    return `<!doctype html><html${htmlAttr}><head><meta charset="utf-8" />${baseThemeStyle}${bridge}</head><body>${jsOrHtml}</body></html>`;
  }

  return `<!doctype html>
<html${htmlAttr}>
<head>
<meta charset="utf-8" />
<style data-studyhub="defaults">
  * { box-sizing: border-box; }
  body { margin: 10px; font-family: system-ui, -apple-system, sans-serif; background: #12151c; color: #f1f3f6; font-size: 13px; line-height: 1.45; }
  button { cursor: pointer; padding: 4px 10px; border-radius: 4px; border: 1px solid #3c4252; background: #232834; color: #f8fafc; font-size: 12.5px; }
  button:hover:not(:disabled) { background: #2e3545; }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  input, select, textarea { padding: 4px 8px; border-radius: 4px; border: 1px solid #3c4252; background: #1a1e28; color: #f8fafc; font-size: 12.5px; }
</style>
${baseThemeStyle}
${bridge}
</head>
<body>
<div id="app"></div>
<script data-studyhub="user">
${jsOrHtml}
</script>
</body>
</html>`;
}
