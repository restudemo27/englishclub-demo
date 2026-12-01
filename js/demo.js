/* ==========================================================================
   English Club Hub — MODE DEMO
   Backend asli (demo/backend.txt = Kode.gs) dijalankan langsung di browser.
   Google Sheets, Cache, Properties, dan Drive diganti tiruan di memori, lalu
   disimpan di IndexedDB browser ini. Tidak ada koneksi ke Apps Script,
   Google Sheets, Drive, atau server sekolah.
   ========================================================================== */
(function (root) {
  'use strict';

  /* ---------- 1. SHA-256 & HMAC sinkron (Apps Script memakai API sinkron) ---------- */
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  function sha256(msg) {
    const len = msg.length, n = (((len + 8) >> 6) + 1) * 16, M = new Uint32Array(n), w = new Uint32Array(64);
    for (let i = 0; i < len; i++) M[i >> 2] |= msg[i] << (24 - (i & 3) * 8);
    M[len >> 2] |= 0x80 << (24 - (len & 3) * 8);
    M[n - 2] = Math.floor(len / 0x20000000); M[n - 1] = (len << 3) >>> 0;
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    for (let j = 0; j < n; j += 16) {
      for (let t = 0; t < 16; t++) w[t] = M[j + t];
      for (let t = 16; t < 64; t++) {
        const x = w[t - 15], y = w[t - 2];
        w[t] = (w[t - 16] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + w[t - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let t = 0; t < 64; t++) {
        const t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[t] + w[t]) | 0;
        const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    const out = new Uint8Array(32);
    for (let i = 0; i < 8; i++) { out[i * 4] = H[i] >>> 24; out[i * 4 + 1] = (H[i] >>> 16) & 255; out[i * 4 + 2] = (H[i] >>> 8) & 255; out[i * 4 + 3] = H[i] & 255; }
    return out;
  }
  function hmac(key, msg) {
    if (key.length > 64) key = sha256(key);
    const k = new Uint8Array(64); k.set(key);
    const ip = new Uint8Array(64 + msg.length), op = new Uint8Array(96);
    for (let i = 0; i < 64; i++) { ip[i] = k[i] ^ 0x36; op[i] = k[i] ^ 0x5c; }
    ip.set(msg, 64); op.set(sha256(ip), 64);
    return sha256(op);
  }

  /* ---------- 2. byte, UTF-8, base64 ---------- */
  const TE = new TextEncoder(), TD = new TextDecoder();
  const s8 = u8 => new Int8Array(u8.buffer, u8.byteOffset, u8.length);           // Apps Script memakai byte bertanda
  function toU8(x) {
    if (x instanceof Uint8Array) return x;
    if (x instanceof Int8Array) return new Uint8Array(x.buffer, x.byteOffset, x.length);
    if (Array.isArray(x)) return Uint8Array.from(x, b => b & 255);
    return TE.encode(String(x));
  }
  function b64enc(u8) {
    let bin = '';
    for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function b64dec(s) {
    s = String(s).replace(/[^A-Za-z0-9+/]/g, ''); while (s.length % 4) s += '=';
    const bin = atob(s), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }
  function uuid() {
    if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    const b = new Uint8Array(16);
    if (root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.random() * 256 | 0;
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  const rid = n => { let s = ''; const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; while (s.length < n) s += A[Math.random() * A.length | 0]; return s; };

  /* ---------- 3. Tanggal (Asia/Jakarta, UTC+7 tanpa DST) ---------- */
  const TZ_OFF = 7 * 3600e3;
  const dayIdx = ms => Math.floor((ms + TZ_OFF) / 864e5);
  function fmtDate(d, tz, f) {
    const t = new Date(d.getTime() + TZ_OFF), p = n => String(n).padStart(2, '0');
    const Y = t.getUTCFullYear(), M = t.getUTCMonth() + 1, D = t.getUTCDate(), H = t.getUTCHours(), m = t.getUTCMinutes();
    const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][M - 1];
    switch (f) {
      case 'yyyyMMdd': return `${Y}${p(M)}${p(D)}`;
      case 'u': return String(t.getUTCDay() || 7);
      case 'H': return String(H);
      case 'dd MMM HH:mm': return `${p(D)} ${mon} ${p(H)}:${p(m)}`;
      case "yyyy-MM-dd'T'23:59:00XXX": return `${Y}-${p(M)}-${p(D)}T23:59:00+07:00`;
      case 'yyyy-MM-dd': return `${Y}-${p(M)}-${p(D)}`;
      case 'yyyy-MM-dd HH:mm': return `${Y}-${p(M)}-${p(D)} ${p(H)}:${p(m)}`;
      default: return `${Y}-${p(M)}-${p(D)} ${p(H)}:${p(m)}`;
    }
  }
  function ymdAdd(n, days) {
    n = Number(n); if (!n) return n;
    const x = new Date(Date.UTC(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100) + days * 864e5);
    return x.getUTCFullYear() * 10000 + (x.getUTCMonth() + 1) * 100 + x.getUTCDate();
  }

  /* ---------- 4. Tiruan layanan Google Apps Script ---------- */
  function makeServices(W, ctx) {
    const dirty = () => { W.dirty = true; };
    function coerce(v, fmt) {
      if (v instanceof Date) return new Date(v.getTime());
      if (typeof v === 'string') {
        if (fmt === '@') return v;
        const t = v.trim();
        if (t !== '' && /^-?\d+(\.\d+)?$/.test(t) && t.length < 16) return Number(t);
        if (v === 'TRUE') return true; if (v === 'FALSE') return false;
        return v;
      }
      return v === undefined || v === null ? '' : v;
    }
    const sheetCache = {};
    function sheet(name) {
      const rec = W.sheets[name]; if (!rec) return null;
      if (sheetCache[name] && sheetCache[name].rec === rec) return sheetCache[name];
      const S = {
        rec, getName: () => S.name, name,
        setName(n) { W.sheets[n] = rec; delete W.sheets[S.name]; S.name = n; dirty(); return S; },
        getLastRow() { let n = rec.data.length; while (n > 0 && rec.data[n - 1].every(c => c === '' || c === null || c === undefined)) n--; return n; },
        getLastColumn() { return rec.data.reduce((m, r) => { let k = r.length; while (k > 0 && (r[k - 1] === '' || r[k - 1] == null)) k--; return Math.max(m, k); }, 0); },
        getMaxRows() { return Math.max(1000, rec.data.length); }, getMaxColumns() { return rec.maxCols || 26; },
        insertColumnsAfter(a, n) { rec.maxCols = (rec.maxCols || 26) + n; }, setFrozenRows() { return S; }, autoResizeColumns() { return S; },
        cell(r, c) { const row = rec.data[r - 1]; return row && row[c - 1] !== undefined ? row[c - 1] : ''; },
        set(r, c, v) { while (rec.data.length < r) rec.data.push([]); const row = rec.data[r - 1]; while (row.length < c) row.push(''); row[c - 1] = coerce(v, (rec.fmt || {})[c]); },
        getRange(r, c, nr, nc) {
          if (typeof r === 'string') { const m = r.match(/^([A-Z]+)(\d+)$/); const col = m[1].split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0); return range(S, +m[2], col, 1, 1); }
          return range(S, r, c, nr || 1, nc || 1);
        },
        getDataRange() { return range(S, 1, 1, Math.max(1, S.getLastRow()), Math.max(1, S.getLastColumn())); },
        getRangeList(refs) { const rs = refs.map(a => S.getRange(a)); return { setValue: v => rs.forEach(x => x.setValue(v)) }; },
        appendRow(arr) { const r = S.getLastRow() + 1; arr.forEach((v, i) => S.set(r, i + 1, v)); dirty(); return S; },
        deleteRow(r) { rec.data.splice(r - 1, 1); dirty(); }, deleteRows(r, n) { rec.data.splice(r - 1, n); dirty(); }
      };
      sheetCache[name] = S; return S;
    }
    function range(S, r, c, nr, nc) {
      const R = {
        getValues() { const out = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) { const v = S.cell(r + i, c + j); row.push(v instanceof Date ? new Date(v.getTime()) : v); } out.push(row); } return out; },
        getDisplayValues() { return R.getValues().map(x => x.map(v => v instanceof Date ? v.toISOString() : String(v))); },
        getValue() { return R.getValues()[0][0]; },
        setValues(vals) {
          if (vals.length !== nr || vals.some(x => x.length !== nc)) throw new Error('Jumlah baris/kolom data tidak cocok dengan rentang.');
          vals.forEach((row, i) => row.forEach((v, j) => S.set(r + i, c + j, v))); dirty(); return R;
        },
        setValue(v) { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) S.set(r + i, c + j, v); dirty(); return R; },
        setNumberFormat(f) { S.rec.fmt = S.rec.fmt || {}; for (let j = 0; j < nc; j++) S.rec.fmt[c + j] = f; return R; },
        clearContent() { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) S.set(r + i, c + j, ''); dirty(); return R; },
        setFontWeight() { return R; }, setBackground() { return R; }, setFontColor() { return R; }, setWrap() { return R; }
      };
      return R;
    }
    const SS = {
      getId: () => W.ssId, getUrl: () => 'https://demo.invalid/spreadsheet', getName: () => 'English Club Hub — Database (demo)',
      getSheetByName: n => sheet(n),
      insertSheet: n => { W.sheets[n] = { data: [], fmt: {} }; dirty(); return sheet(n); },
      getSheets: () => Object.keys(W.sheets).map(sheet),
      getActiveSheet: () => sheet(Object.keys(W.sheets)[0]),
      deleteSheet: s => { delete W.sheets[s.name]; dirty(); },
      setSpreadsheetTimeZone: () => { }
    };
    const SpreadsheetApp = {
      openById: id => { if (!W.ss || id !== W.ssId) throw new Error('Spreadsheet tidak ditemukan (mode demo hanya punya satu database).'); return SS; },
      openByUrl: () => { throw new Error('Mode demo tidak bisa membuka spreadsheet lain.'); },
      create: () => { W.ss = true; W.ssId = W.ssId || 'DEMOSS' + rid(24); W.sheets = { Sheet1: { data: [], fmt: {} } }; dirty(); return SS; },
      flush: () => { }
    };
    // Cache: hanya di memori halaman (seperti CacheService: boleh hilang kapan saja)
    const C = ctx.cache, now = () => Date.now();
    const cget = k => { const e = C.get(k); if (!e) return null; if (e.x < now()) { C.delete(k); return null; } return e.v; };
    const cput = (k, v, ttl) => { v = String(v); if (v.length > 100 * 1024) throw new Error('Argument too large: value'); C.set(k, { v, x: now() + Math.min(21600, ttl || 600) * 1000 }); };
    const CacheService = {
      getScriptCache: () => ({
        get: cget,
        getAll: ks => { const o = {}; ks.forEach(k => { const v = cget(k); if (v !== null) o[k] = v; }); return o; },
        put: cput,
        putAll: (m, ttl) => Object.keys(m).forEach(k => cput(k, m[k], ttl)),
        remove: k => { C.delete(k); },
        removeAll: ks => ks.forEach(k => C.delete(k))
      })
    };
    const PropertiesService = {
      getScriptProperties: () => ({
        getProperties: () => Object.assign({}, W.props),
        getProperty: k => (k in W.props ? W.props[k] : null),
        setProperty: (k, v) => { W.props[k] = String(v); dirty(); },
        setProperties: o => { Object.keys(o).forEach(k => { W.props[k] = String(o[k]); }); dirty(); },
        deleteProperty: k => { delete W.props[k]; dirty(); },
        getKeys: () => Object.keys(W.props)
      })
    };
    const LockService = {
      getScriptLock: () => ({
        tryLock: () => { ctx.lock = true; return true; }, waitLock: () => { ctx.lock = true; },
        releaseLock: () => { ctx.lock = false; }, hasLock: () => ctx.lock
      })
    };
    const blob = (u8, mime, name) => {
      const B = {
        _u8: u8, getBytes: () => s8(u8), getDataAsString: () => TD.decode(u8),
        getContentType: () => mime || 'application/octet-stream', getName: () => name || '',
        setName: n => { name = n; return B; }, setContentType: m => { mime = m; return B; }, copyBlob: () => blob(u8.slice(), mime, name)
      };
      return B;
    };
    const Utilities = {
      DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF_8' },
      computeDigest: (alg, v) => s8(sha256(toU8(v))),
      computeHmacSha256Signature: (v, k) => s8(hmac(toU8(k), toU8(v))),
      base64Encode: b => b64enc(toU8(b)),
      base64EncodeWebSafe: b => b64enc(toU8(b)).replace(/\+/g, '-').replace(/\//g, '_'),
      base64Decode: s => s8(b64dec(s)),
      base64DecodeWebSafe: s => s8(b64dec(String(s).replace(/-/g, '+').replace(/_/g, '/'))),
      newBlob: (data, mime, name) => blob(toU8(data === undefined ? '' : data).slice(), mime, name),
      getUuid: uuid, formatDate: fmtDate, sleep: () => { },
      parseCsv: s => String(s).split(/\r?\n/).filter(Boolean).map(l => l.split(','))
    };
    // Drive: catatan berkas di dunia demo, isi berkas di ctx.mem (dan IndexedDB)
    W.drive = W.drive || { folders: {}, files: {} };
    function folderView(id) {
      const f = W.drive.folders[id]; if (!f) throw new Error('Folder tidak ditemukan.');
      const V = {
        getId: () => id, getName: () => f.name, getUrl: () => 'https://demo.invalid/drive/' + id,
        createFolder: n => { const k = newFolder(n); f.kids.push(k.getId()); dirty(); return k; },
        getFoldersByName: n => { const l = f.kids.filter(k => W.drive.folders[k] && W.drive.folders[k].name === n); let i = 0; return { hasNext: () => i < l.length, next: () => folderView(l[i++]) }; },
        createFile: b => {
          const fid = 'DEMO' + rid(26), u8 = b._u8 || toU8(b);
          W.drive.files[fid] = { name: b.getName ? b.getName() : 'berkas', mime: b.getContentType ? b.getContentType() : '', size: u8.length, parent: id, trashed: false, sharing: 'private', at: Date.now() };
          ctx.mem.set(fid, u8); dirty(); if (ctx.onFile) ctx.onFile(fid, u8);
          return fileView(fid);
        },
        setSharing: () => V
      };
      return V;
    }
    function newFolder(name) { const id = 'DEMOF' + rid(24); W.drive.folders[id] = { name, kids: [] }; dirty(); return folderView(id); }
    function fileView(id) {
      const f = W.drive.files[id];
      return {
        getId: () => id, getName: () => (f ? f.name : ''), getUrl: () => 'https://drive.google.com/file/d/' + id + '/view',
        getSize: () => (f ? f.size : 0), getMimeType: () => (f ? f.mime : ''), moveTo: () => { },
        getBlob: () => {
          if (!f) throw new Error('Berkas tidak ditemukan.');
          const u8 = ctx.mem.get(id);
          if (!u8) throw new Error('Isi berkas contoh belum termuat. Muat ulang halaman lalu coba lagi.');
          return blob(u8, f.mime, f.name);
        },
        setTrashed: t => { if (f) { f.trashed = !!t; dirty(); } },
        setSharing: (acc, perm) => { if (W.drive.noShare) throw new Error('Berbagi dibatasi domain'); if (f) { f.sharing = acc + ':' + perm; dirty(); } }
      };
    }
    const DriveApp = {
      Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK', ANYONE: 'ANYONE', PRIVATE: 'PRIVATE', DOMAIN_WITH_LINK: 'DOMAIN_WITH_LINK' },
      Permission: { VIEW: 'VIEW', EDIT: 'EDIT', COMMENT: 'COMMENT' },
      createFolder: n => newFolder(n),
      getFolderById: id => folderView(id),
      getFileById: id => fileView(id),
      getRootFolder: () => { if (!W.drive.root) W.drive.root = newFolder('Drive Saya (demo)').getId(); return folderView(W.drive.root); }
    };
    const ContentService = { MimeType: { JSON: 'JSON', TEXT: 'TEXT' }, createTextOutput: s => ({ s, setMimeType() { return this; }, getContent() { return this.s; } }) };
    const ScriptApp = {
      getProjectTriggers: () => (W.triggers || []).map(fn => ({ getHandlerFunction: () => fn, fn })),
      deleteTrigger: t => { W.triggers = (W.triggers || []).filter(x => x !== t.fn); dirty(); },
      newTrigger: fn => { const b = { timeBased: () => b, everyHours: () => b, everyMinutes: () => b, atHour: () => b, everyDays: () => b, create: () => { W.triggers = (W.triggers || []).concat(fn); dirty(); return { getHandlerFunction: () => fn, fn }; } }; return b; },
      getService: () => ({ getUrl: () => 'https://demo.invalid/exec' })
    };
    const logs = ctx.logs;
    const Logger = { log: m => { logs.push(String(m)); if (logs.length > 80) logs.shift(); } };
    const consoleX = { log: m => Logger.log(m), info: m => Logger.log(m), warn: m => Logger.log('WARN ' + m), error: m => Logger.log('ERR ' + m) };
    const Session = { getActiveUser: () => ({ getEmail: () => '' }), getEffectiveUser: () => ({ getEmail: () => '' }), getScriptTimeZone: () => 'Asia/Jakarta' };
    const blocked = name => new Proxy({}, { get: () => () => { throw new Error(name + ' tidak tersedia di mode demo.'); } });
    let DateX = Date;
    if (ctx.clock) {
      const clock = ctx.clock;
      DateX = class extends Date { constructor(...a) { if (a.length) super(...a); else super(clock()); } static now() { return clock(); } };
    }
    return { SpreadsheetApp, CacheService, PropertiesService, LockService, Utilities, DriveApp, ContentService, ScriptApp, Logger, console: consoleX,
      Date: DateX, Session, UrlFetchApp: blocked('UrlFetchApp'), MailApp: blocked('MailApp'), GmailApp: blocked('GmailApp'), HtmlService: blocked('HtmlService') };
  }

  /* ---------- 5. Mesin: satu panggilan = satu eksekusi Apps Script baru ---------- */
  function createEngine(opts) {
    const W = opts.world;
    W.props = W.props || {}; W.sheets = W.sheets || {}; W.triggers = W.triggers || [];
    const ctx = { cache: new Map(), mem: opts.mem || new Map(), logs: [], lock: false, onFile: opts.onFile, clock: opts.clock };
    const svc = makeServices(W, ctx), names = Object.keys(svc), vals = names.map(k => svc[k]);
    const factory = new Function(...names, opts.src + '\n;return { doGet: doGet, doPost: doPost, __run: function (__c) { return eval(__c); } };');
    function exec(fn, arg) {
      ctx.lock = false;
      try { const api = factory.apply(null, vals); return fn === '__run' ? api.__run(arg) : api[fn](arg); }
      finally { ctx.lock = false; }
    }
    return {
      W, ctx, mem: ctx.mem, logs: ctx.logs,
      post: (action, data, token) => JSON.parse(exec('doPost', { postData: { contents: JSON.stringify({ action, data: data || {}, token: token || '' }) } }).getContent()),
      get: params => JSON.parse(exec('doGet', { parameter: params || {} }).getContent()),
      run: code => exec('__run', code),
      clearCache: () => ctx.cache.clear()
    };
  }

  /* ---------- 6. Simpan / muat dunia demo ---------- */
  function serializeWorld(W) {
    const sheets = {};
    Object.keys(W.sheets).forEach(n => { const s = W.sheets[n]; sheets[n] = { fmt: s.fmt || {}, maxCols: s.maxCols, data: s.data.map(r => r.map(c => (c instanceof Date ? { $d: c.getTime() } : c))) }; });
    return JSON.stringify({ v: W.v, built: W.built, lastUse: W.lastUse, ss: W.ss, ssId: W.ssId, sheets, props: W.props, drive: W.drive, triggers: W.triggers });
  }
  function restoreWorld(src) {
    const o = typeof src === 'string' ? JSON.parse(src) : src;
    Object.keys(o.sheets || {}).forEach(n => { o.sheets[n].data = o.sheets[n].data.map(r => r.map(c => (c && typeof c === 'object' && '$d' in c ? new Date(c.$d) : c))); });
    o.dirty = false; return o;
  }
  // Data contoh dibuat pada satu hari; saat dimuat, semua tanggal digeser agar "hari terakhir" = hari ini.
  function shiftWorld(W, days) {
    if (!days) return;
    const ms = days * 864e5;
    Object.keys(W.sheets).forEach(n => {
      const s = W.sheets[n], head = (s.data[0] || []).map(String);
      const la = n === 'Users' ? head.indexOf('last_active') : -1, ri = head.indexOf('ref'), ki = head.indexOf('kind');
      s.data.forEach((r, i) => {
        if (!i) return;
        for (let j = 0; j < r.length; j++) if (r[j] instanceof Date) r[j] = new Date(r[j].getTime() + ms);
        if (la > -1 && r[la]) r[la] = ymdAdd(r[la], days);
        if (n === 'Progress' && r[ki] === 'vocab' && /^V\d{8}$/.test(r[ri])) r[ri] = 'V' + ymdAdd(+String(r[ri]).slice(1), days);
      });
    });
    Object.keys(W.drive.files || {}).forEach(id => { const f = W.drive.files[id]; if (f.at) f.at += ms; });
    W.built += ms;
  }

  const EchDemo = { createEngine, serializeWorld, restoreWorld, shiftWorld, dayIdx, sha256, hmac, b64enc, b64dec };
  root.EchDemo = EchDemo;

  /* ==========================================================================
     Bagian browser: pencegat fetch, penyimpanan, media contoh, panel akun demo
     ========================================================================== */
  if (typeof document === 'undefined') return;

  const CFG = root.APP_CONFIG || {};
  const DEMO_URL = CFG.GAS_URL || 'https://demo.invalid/exec';
  const DATA_VER = 'ech-demo-1.1.0';
  const PASS = 'Belajar2026';
  const STALE_DAYS = 7;
  const ACCOUNTS = [
    { user: 'demo.siswa', role: 'Siswa', who: 'Raka Aditya · XI-A', tips: ['Pelajari kosakata hari ini (+5 XP)', 'Kerjakan kuis “Present Perfect Challenge”', 'Kirim tantangan speaking hari ini', 'Perbaiki tugas “My Dream Job” sesuai catatan Pembina'] },
    { user: 'demo.pembina', role: 'Pembina', who: 'Rina Kartika, S.Pd.', tips: ['Periksa tugas yang menunggu, beri nilai dan XP', 'Buat tantangan atau kuis baru', 'Lihat laporan dan cetak'] },
    { user: 'demo.admin', role: 'Admin', who: 'Admin Demo', tips: ['Ubah warna, logo, dan slide halaman utama', 'Buat akun baru atau impor CSV', 'Lihat log aktivitas'] }
  ];

  /* ----- 7. Pisahkan penyimpanan demo dari aplikasi asli (domain github.io yang sama) ----- */
  (function () {
    const S = root.Storage && Storage.prototype; if (!S || S.__echDemo) return;
    const tag = k => (typeof k === 'string' && k.indexOf('ech_') === 0 && k.slice(-5) !== '~demo' ? k + '~demo' : k);
    const g = S.getItem, st = S.setItem, rm = S.removeItem;
    S.getItem = function (k) { return g.call(this, tag(k)); };
    S.setItem = function (k, v) { return st.call(this, tag(k), v); };
    S.removeItem = function (k) { return rm.call(this, tag(k)); };
    S.__echDemo = true;
  })();
  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { } }
  };

  /* ----- 8. IndexedDB (cadangan: hanya memori) ----- */
  const IDB = {
    db: null,
    open() {
      return new Promise(res => {
        const to = setTimeout(() => res(false), 2500);
        try {
          const rq = indexedDB.open('ech-demo', 1);
          rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('files')) d.createObjectStore('files'); };
          rq.onsuccess = () => { clearTimeout(to); IDB.db = rq.result; res(true); };
          rq.onerror = rq.onblocked = () => { clearTimeout(to); res(false); };
        } catch (e) { clearTimeout(to); res(false); }
      });
    },
    tx(store, mode, fn) {
      return new Promise((res, rej) => {
        try { const t = IDB.db.transaction(store, mode), s = t.objectStore(store), r = fn(s); t.oncomplete = () => res(r && r.result); t.onerror = t.onabort = () => rej(t.error); }
        catch (e) { rej(e); }
      });
    },
    get: (st, k) => IDB.tx(st, 'readonly', s => s.get(k)),
    put: (st, k, v) => IDB.tx(st, 'readwrite', s => s.put(v, k)),
    del: (st, k) => IDB.tx(st, 'readwrite', s => s.delete(k)),
    clear: st => IDB.tx(st, 'readwrite', s => s.clear()),
    entries(st) {
      return new Promise((res, rej) => {
        try {
          const out = [], t = IDB.db.transaction(st, 'readonly'), c = t.objectStore(st).openCursor();
          c.onsuccess = () => { const cur = c.result; if (cur) { out.push([cur.key, cur.value]); cur.continue(); } };
          t.oncomplete = () => res(out); t.onerror = () => rej(t.error);
        } catch (e) { rej(e); }
      });
    }
  };

  /* ----- 9. Menyalakan mesin ----- */
  let engine = null, storageOk = false, resetting = false, bootErr = '', refreshed = false;
  async function loadSnapshot() {
    const r = await fetch('demo/data-awal.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('demo/data-awal.json tidak ditemukan');
    const W = restoreWorld(await r.json());
    shiftWorld(W, dayIdx(Date.now()) - dayIdx(W.built));
    W.lastUse = Date.now();
    return W;
  }
  const READY = (async () => {
    const [srcRes, idbOk] = await Promise.all([fetch('demo/backend.txt', { cache: 'no-cache' }), IDB.open()]);
    if (!srcRes.ok) throw new Error('demo/backend.txt tidak ditemukan');
    const src = await srcRes.text();
    storageOk = idbOk;
    let W = null, files = [], fresh = false;
    if (idbOk) {
      try {
        const saved = await IDB.get('kv', 'world');
        if (saved && saved.ver === DATA_VER && Date.now() - (saved.at || 0) < STALE_DAYS * 864e5) { W = restoreWorld(saved.json); files = await IDB.entries('files'); }
        else if (saved) refreshed = true;
      } catch (e) { W = null; }
    }
    if (!W) {
      W = await loadSnapshot(); fresh = true;
      if (idbOk) { try { await IDB.clear('files'); } catch (e) { } }
    }
    const mem = new Map(files);
    Object.keys(W.drive.files).forEach(id => { const f = W.drive.files[id]; if (f.b64 && !mem.has(id)) mem.set(id, b64dec(f.b64)); });
    // berkas contoh kecil (audio tugas, podcast) dimuat ke memori agar bisa dibuka lewat aplikasi
    await Promise.all(Object.keys(W.drive.files).filter(id => W.drive.files[id].src && W.drive.files[id].preload && !mem.has(id))
      .map(id => fetch(W.drive.files[id].src).then(x => x.arrayBuffer()).then(b => mem.set(id, new Uint8Array(b))).catch(() => { })));
    engine = createEngine({ src, world: W, mem, onFile: (id, u8) => { if (storageOk && !resetting) IDB.put('files', id, u8).catch(() => { }); } });
    if (fresh) save(true);
    rescanMedia();
    return true;
  })().catch(e => { bootErr = e.message || String(e); return false; });

  let saveT = 0;
  function save(now) {
    if (!storageOk || !engine || resetting) return;
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      if (resetting) return;
      engine.W.lastUse = Date.now();
      IDB.put('kv', 'world', { ver: DATA_VER, at: Date.now(), json: serializeWorld(engine.W) }).catch(() => { });
      engine.W.dirty = false;
    }, now ? 0 : 400);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && engine && engine.W.dirty) save(true); });

  /* ----- 10. Pencegat fetch: semua permintaan ke "server" dijawab mesin demo ----- */
  const realFetch = root.fetch ? root.fetch.bind(root) : null;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  root.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || String(input);
    if (url.indexOf(DEMO_URL) !== 0) return realFetch(input, init);
    return handle(url, init || {});
  };
  async function handle(url, init) {
    const ok = await READY;
    let res;
    if (!ok) {
      res = { success: false, code: 'DEMO', message: location.protocol === 'file:' ? 'Demo harus dibuka lewat alamat web (GitHub Pages atau server lokal), bukan dengan klik dua kali berkas index.html.' : 'Mesin demo gagal dimuat: ' + bootErr };
    } else {
      await wait(70 + Math.random() * 110);
      try {
        if (String(init.method || 'GET').toUpperCase() === 'POST') { const b = JSON.parse(init.body || '{}'); res = engine.post(b.action, b.data, b.token); }
        else { const q = {}; new URL(url).searchParams.forEach((v, k) => { q[k] = v; }); res = engine.get(q); }
      } catch (e) { res = { success: false, message: 'Mesin demo bermasalah: ' + (e && e.message) }; }
      if (engine.W.dirty) save();
    }
    return new Response(JSON.stringify(res), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  /* ----- 11. Media contoh: tautan Drive palsu → berkas di situs demo / di browser ----- */
  const DRIVE_RE = /(?:thumbnail\?id=|\/file\/d\/|googleusercontent\.com\/d\/)(DEMO[A-Za-z0-9_-]+)/;
  const objUrls = new Map();
  function mediaUrl(id) {
    const f = engine && engine.W.drive.files[id]; if (!f) return '';
    if (f.src) return f.src;
    if (objUrls.has(id)) return objUrls.get(id);
    const u8 = engine.mem.get(id); if (!u8) return '';
    const u = URL.createObjectURL(new Blob([u8], { type: f.mime || '' })); objUrls.set(id, u); return u;
  }
  function fixEl(el) {
    const src = el.getAttribute('src') || '', m = src.match(DRIVE_RE); if (!m) return;
    const u = mediaUrl(m[1]); if (!u) return;
    if (el.tagName === 'IFRAME') {
      const v = document.createElement('video');
      v.src = u; v.controls = true; v.playsInline = true; v.preload = 'metadata'; v.title = el.title || 'Video';
      el.replaceWith(v);
    } else el.setAttribute('src', u);
  }
  const SEL = 'img[src*="DEMO"],iframe[src*="DEMO"],video[src*="DEMO"],source[src*="DEMO"]';
  function scan(n) { if (n.nodeType !== 1) return; if (n.matches && n.matches(SEL)) fixEl(n); if (n.querySelectorAll) n.querySelectorAll(SEL).forEach(fixEl); }
  function rescanMedia() { if (document.body) scan(document.body); }
  new MutationObserver(ms => ms.forEach(m => { if (m.type === 'attributes') fixEl(m.target); else m.addedNodes.forEach(scan); }))
    .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });

  /* ----- 12. Label DEMO, panel akun, reset ----- */
  function fixTitle() { if (document.title && document.title.indexOf('Demo · ') !== 0) document.title = 'Demo · ' + document.title; }
  const CSS = `
  .dm-pill{position:fixed;left:max(16px,env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:70;display:inline-flex;align-items:center;gap:8px;
    padding:6px 14px 6px 6px;border:0;border-radius:999px;background:var(--navy,#0A1633);color:#fff;font:600 13px/1 var(--body,system-ui,sans-serif);cursor:pointer;
    box-shadow:0 8px 24px rgba(10,22,51,.28)}
  .dm-pill:focus-visible{outline:3px solid var(--gold,#F5B93A);outline-offset:2px}
  .dm-tag{background:var(--gold,#F5B93A);color:#0A1633;border-radius:999px;padding:5px 9px;font-weight:800;font-size:11px;letter-spacing:.08em}
  body:has(.side) .dm-pill{left:calc(var(--side-w,248px) + 16px)}
  @media (max-width:1023px){body:has(.side) .dm-pill{left:max(16px,env(safe-area-inset-left,0px))}body:has(.bnav) .dm-pill{bottom:calc(var(--bnav-h,64px) + 12px + env(safe-area-inset-bottom,0px))}}
  .dm-panel{position:fixed;left:max(16px,env(safe-area-inset-left,0px));bottom:calc(64px + env(safe-area-inset-bottom,0px));z-index:75;width:min(360px,calc(100vw - 32px));max-height:min(78vh,640px);overflow:auto;
    background:var(--surface,#fff);color:var(--text,#171C20);border:1px solid var(--border,#E3E8F2);border-radius:18px;box-shadow:0 24px 60px rgba(10,22,51,.28);padding:18px;
    font:400 14px/1.5 var(--body,system-ui,sans-serif);display:grid;gap:12px}
  body:has(.side) .dm-panel{left:calc(var(--side-w,248px) + 16px)}
  @media (max-width:1023px){body:has(.side) .dm-panel{left:max(16px,env(safe-area-inset-left,0px))}body:has(.bnav) .dm-panel{bottom:calc(var(--bnav-h,64px) + 60px + env(safe-area-inset-bottom,0px))}}
  .dm-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
  .dm-head b{font:800 16px/1.2 var(--display,system-ui,sans-serif);color:var(--navy,#0A1633)}
  .dm-x{border:0;background:var(--surface-2,#EEF2FA);width:32px;height:32px;border-radius:10px;cursor:pointer;font-size:18px;line-height:1;color:var(--text-2,#5B6577)}
  .dm-p{margin:0;color:var(--text-2,#5B6577);font-size:13px}
  .dm-accs{display:grid;gap:8px}
  .dm-acc{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px;border:1px solid var(--border,#E3E8F2);border-radius:12px;padding:10px 10px 10px 12px}
  .dm-acc small{display:block;color:var(--text-2,#5B6577);font-size:12px}
  .dm-acc code,.dm-pass code{font:600 12.5px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--surface-2,#EEF2FA);padding:2px 6px;border-radius:6px;color:var(--navy,#0A1633)}
  .dm-acc .dm-role{font-weight:700;color:var(--navy,#0A1633)}
  .dm-btn{border:0;border-radius:10px;padding:8px 12px;font:600 13px/1 var(--body,system-ui,sans-serif);cursor:pointer;background:var(--primary,#2F5BFF);color:#fff;white-space:nowrap}
  .dm-btn.ghost{background:var(--surface-2,#EEF2FA);color:var(--navy,#0A1633)}
  .dm-btn.danger{background:#B42318;color:#fff}
  .dm-pass{margin:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px}
  .dm-tips{margin:0;padding-left:18px;color:var(--text-2,#5B6577);font-size:13px;display:grid;gap:4px}
  .dm-panel details summary{cursor:pointer;font-weight:600;color:var(--navy,#0A1633)}
  .dm-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .dm-warn{margin:0;font-size:12.5px;color:#8A4B00;background:#FFF4D6;border-radius:10px;padding:8px 10px}
  @media (max-width:600px){.dm-pill{padding:5px}.dm-pill .dm-t{display:none}}
  @media print{.dm-pill,.dm-panel{display:none!important}}`;

  function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  let panel = null, pill = null;
  function currentRole() { try { const me = root.API && API.Session && API.Session.me; return me ? me.role : ''; } catch (e) { return ''; } }
  function renderPanel() {
    const role = currentRole(), mine = { student: 'demo.siswa', mentor: 'demo.pembina', admin: 'demo.admin' }[role] || '';
    const acc = ACCOUNTS.find(a => a.user === mine);
    panel.innerHTML = `
      <div class="dm-head"><b>Mode demo</b><button type="button" class="dm-x" data-dm="close" aria-label="Tutup panel demo">×</button></div>
      <p class="dm-p">Semua nama, nilai, dan foto di sini adalah contoh. Data hanya tersimpan di browser ini dan tidak terhubung ke server sekolah.</p>
      <div class="dm-accs">${ACCOUNTS.map(a => `<div class="dm-acc"><div><span class="dm-role">${a.role}</span> <code>${a.user}</code><small>${esc(a.who)}</small></div>
        <button type="button" class="dm-btn${a.user === mine ? ' ghost' : ''}" data-login="${a.user}">${a.user === mine ? 'Sedang dipakai' : 'Masuk'}</button></div>`).join('')}</div>
      <p class="dm-pass">Kata sandi semua akun: <code>${PASS}</code> <button type="button" class="dm-btn ghost" data-dm="copy">Salin</button></p>
      ${acc ? `<details open><summary>Coba sebagai ${acc.role}</summary><ul class="dm-tips">${acc.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>` : `<p class="dm-p">Siswa contoh lain (mis. <code>nadia.putri</code>, <code>fajar.nugraha</code>) memakai kata sandi yang sama.</p>`}
      ${refreshed ? '<p class="dm-warn">Data demo sudah lebih dari 7 hari tidak dibuka, jadi dikembalikan ke data awal.</p>' : ''}
      ${!storageOk && engine ? '<p class="dm-warn">Browser ini memblokir penyimpanan. Perubahan hilang saat halaman dimuat ulang.</p>' : ''}
      <div class="dm-row" data-dm-reset><button type="button" class="dm-btn ghost" data-dm="reset">Reset data demo</button></div>`;
  }
  function openPanel(open) {
    if (!panel) return;
    const show = open === undefined ? panel.hidden : open;
    if (show) renderPanel();
    panel.hidden = !show; pill.setAttribute('aria-expanded', String(show));
  }
  function waitFor(sel, ms) {
    return new Promise(res => {
      const t0 = Date.now(); (function tick() { const x = document.querySelector(sel); if (x) return res(x); if (Date.now() - t0 > ms) return res(null); setTimeout(tick, 120); })();
    });
  }
  async function fillLogin(user) {
    const u = await waitFor('#lu', 8000); if (!u) return;
    const p = document.querySelector('#lp'), f = document.querySelector('#lf');
    u.value = user; p.value = PASS; u.dispatchEvent(new Event('input', { bubbles: true })); p.dispatchEvent(new Event('input', { bubbles: true }));
    if (f && f.requestSubmit) f.requestSubmit(); else if (f) f.querySelector('[type=submit]').click();
  }
  function loginAs(user) {
    openPanel(false);
    const logged = root.API && API.Session && API.Session.token;
    if (!logged && location.hash === '#/login' && document.querySelector('#lu')) return fillLogin(user);
    ss.set('echdemo_login', user);
    try { if (root.API) API.Session.clear(); localStorage.removeItem('ech_me'); } catch (e) { }
    location.hash = '#/login'; location.reload();
  }
  async function resetDemo() {
    resetting = true; clearTimeout(saveT);
    if (storageOk) { try { await IDB.del('kv', 'world'); await IDB.clear('files'); } catch (e) { } }
    try { Object.keys(localStorage).filter(k => /~demo$/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) { }
    try { Object.keys(sessionStorage).filter(k => /~demo$/.test(k) || k.indexOf('echdemo_') === 0).forEach(k => sessionStorage.removeItem(k)); } catch (e) { }
    ss.set('echdemo_toast', 'reset');
    location.hash = '#/'; location.reload();
  }
  function onPanelClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.login) { if (!b.classList.contains('ghost')) loginAs(b.dataset.login); return; }
    const a = b.dataset.dm;
    if (a === 'close') openPanel(false);
    if (a === 'copy') {
      const done = () => { b.textContent = 'Tersalin'; setTimeout(() => { b.textContent = 'Salin'; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(PASS).then(done, done); else done();
    }
    if (a === 'reset') {
      b.closest('[data-dm-reset]').innerHTML = '<span class="dm-p">Semua perubahan di browser ini akan hilang.</span><button type="button" class="dm-btn danger" data-dm="reset-yes">Ya, reset</button><button type="button" class="dm-btn ghost" data-dm="reset-no">Batal</button>';
    }
    if (a === 'reset-no') renderPanel();
    if (a === 'reset-yes') { b.disabled = true; b.textContent = 'Mereset…'; resetDemo(); }
  }
  function mountUI() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    pill = el('<button type="button" class="dm-pill" aria-haspopup="dialog" aria-expanded="false" aria-controls="dm-panel"><span class="dm-tag">DEMO</span><span class="dm-t">Akun demo</span></button>');
    panel = el('<div class="dm-panel" id="dm-panel" role="dialog" aria-label="Akun dan data demo" hidden></div>');
    pill.addEventListener('click', () => openPanel());
    panel.addEventListener('click', onPanelClick);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel && !panel.hidden) openPanel(false); });
    document.addEventListener('pointerdown', e => { if (panel && !panel.hidden && !panel.contains(e.target) && !pill.contains(e.target)) openPanel(false); });
    document.body.appendChild(pill); document.body.appendChild(panel);
    const t = document.querySelector('title');
    fixTitle(); new MutationObserver(fixTitle).observe(t || document.head, { childList: true, characterData: true, subtree: true });
    const pending = ss.get('echdemo_login');
    if (pending) { ss.del('echdemo_login'); fillLogin(pending); }
    const autoOpen = () => { if (location.hash === '#/login' && !ss.get('echdemo_seen') && !pending && innerWidth >= 900) { ss.set('echdemo_seen', '1'); openPanel(true); } };
    addEventListener('hashchange', () => { if (!panel.hidden) renderPanel(); autoOpen(); });
    autoOpen();
    if (ss.get('echdemo_toast')) {
      ss.del('echdemo_toast');
      const show = () => { if (root.UI && UI.toast) UI.toast('Data demo sudah dikembalikan ke awal.'); };
      setTimeout(show, 900);
    }
    READY.then(ok => { if (!ok) openPanel(true); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUI); else mountUI();
})(typeof window !== 'undefined' ? window : globalThis);
