// ============================================================
// MMH Approval — đọc/ghi Google Sheet qua CỔNG CHUNG (MMH Gateway, Apps Script).
// Backend gọi bằng key trong danh bạ MMH-BACK-END/projects.json (business-trip, sample-request).
// Logic duyệt giống script gốc: kiểm tra lại trạng thái → GHI SHEET TRƯỚC → gửi email SAU.
// ============================================================

const APP_VERSION = 32;
const CFG = {
  approvers: ['nt.ha@manimedicalhanoi.com'],
  primaryDomain: 'manimedicalhanoi.com',
  altDomain: 'mani.inc',
  trip: {
    label: 'Công tác',
    backend: 'business-trip',
    id: '15dAQYOG1aJRX-jByVmRFeSFOIPRtdVW7wDvwC_nxJUA',
    tab: 'MMH Travel report',
    first: 5,                        // dòng 3 tiêu đề, dòng 4 gợi ý
    parentFolderId: '1HMrQ4xZWSEUIvD7varHG-m4s4nOKpX1o',
    col: { NO: 'B', MONTH: 'C', PIC: 'D', START: 'E', FINISH: 'F', DAYS: 'G', DEST: 'H', CO: 'I', PURPOSE: 'J',
      EXPECTED: 'K', COST: 'L', TOTAL_COST: 'M', SCHEDULE: 'N', EQUIPMENT: 'O', FOLDER_NAME: 'P', FOLDER_LINK: 'Q',
      STATUS: 'S', COMMENT: 'T', EMAIL_PIC: 'Y', EMAIL_2: 'Z', EMAIL_3: 'AA', EMAIL_CC: 'AB' },
    last: 'AB',
    pendingStatus: ['Already sent propose email', 'Already sent proposal email'],
    mailDomain: 'mani.inc',            // giống mmhMail_ của script Công tác (từ 20/11/2026)
    senderName: 'Mani Medical Hanoi - Business Trip System'
  },
  expense: {
    label: 'Chi phí',
    prefix: 'expense-',               // mọi backend có key bắt đầu bằng expense- (vd expense-tuyen) đều được gom vào đây
    defaultBackends: ['expense-tuyen'],
    tab: 'Expense Approval',
    first: 7,
    last: 'AQ',
    col: { MONTH: 'B', DATE: 'C', PIC: 'D', TYPE: 'E', DOCNO: 'G', DESC: 'H', QTY: 'I', UNIT: 'J', EST: 'L', CUR: 'M', REQ_DATE: 'N',
      EXP_TYPE: 'O', SUPPLIER: 'P', PAY_TYPE: 'Q', FOLDER: 'R', PROPOSE: 'AD', PIC_EMAIL: 'AE', HOD_EMAIL: 'AF', CC: 'AG',
      HOD: 'AH', HOD_COMMENT: 'AI', APPROVED_AMT: 'AJ', DIR: 'AK', LOCK: 'AL', REQ_MONTH: 'AM', MGMT: 'AN', RATE: 'AO', USD: 'AP', PARENT: 'AQ', EST_PRICE: 'K' },
    // Bảng PIC / thư mục / kiểu quy trình của từng file: lấy qua cổng chung (action 'profiles'), không để trong app public
  },
  rules: {                           // Sheet "MMH Approval Rules - Định mức chi phí" (backend approval-rules), theo Quy định MMH-002
    backend: 'approval-rules',
    tab: 'Dinh muc',
    rankTab: 'Chuc danh',
    classTab: 'Phan loai',            // A Từ khoá trong nội dung (;) · B Mã loại chi phí đúng, bắt đầu bằng (;) · C Ghi chú              // A PIC (tên như cột D file chi phí) · B Email · C Chức danh
    head: ['Tên định mức', 'Từ khoá (có 1 trong các từ)', 'Và có thêm 1 trong các từ', 'Trừ khi có 1 trong các từ', 'Loại chi phí bắt đầu bằng (cột O)',
      'Chức danh', 'Đơn vị của dòng', 'Hạn mức', 'Tiền tệ', 'Áp dụng cho', 'Mức', 'Ghi chú / căn cứ'],
    rankHead: ['PIC (tên như cột D)', 'Email', 'Chức danh'],
    scopes: ['Đơn giá', 'Thành tiền', 'Tổng chứng từ'],
    levels: ['Cảnh báo', 'Chặn'],
    ranks: ['Giám đốc', 'Trưởng phòng', 'Nhân viên'],
    currencies: ['VND', 'USD'],
    defaultRank: 'Nhân viên'
  },
  sample: {
    label: 'Hàng mẫu',
    backend: 'sample-request',
    id: '1qoMcP-xdiaRzMvwCw4WSZmaWyDTgKnsq2QPNe4X5AzU',
    gid: 1348114428,                 // tab "SAMPLE FY66 - MKT"
    first: 2,
    col: { NO: 'B', TYPE: 'C', MATERIAL: 'D', UNIT: 'F', QTY: 'H', MONTH: 'I', PURPOSE: 'J', PURPOSE_TYPE: 'K',
      CUSTOMER: 'L', PIC: 'O', PARTNER: 'R', STATUS: 'AB', MGR_COMMENT: 'AC', DIR_COMMENT: 'AD', TOTAL: 'AG' },
    last: 'AH',
    status: {
      SENT: 'Already sent proposal email',
      HOD_APPROVED: 'Approved by HOD & waiting for Director approval',
      DIR_APPROVED: 'Approved by Director',
      DIR_REJECTED: 'Rejected by Director'
    },
    hodEmails: ['tt.tuyen@manimedicalhanoi.com', 'vtt.hoa@manimedicalhanoi.com'],
    stockEmails: ['mmh.backoffice1@manimedicalhanoi.com'],
    alwaysCc: ['mmh.backoffice@manimedicalhanoi.com'],
    emailMap: {
      'nt.ha@manimedicalhanoi.com': 'Nguyen Ha', 'tt.tuyen@manimedicalhanoi.com': 'Tuyen', 'vtt.hoa@manimedicalhanoi.com': 'Hoa',
      'mmh.backoffice1@manimedicalhanoi.com': 'Hau', 'mmh.backoffice@manimedicalhanoi.com': 'Dam Ha', 'mmh.order@manimedicalhanoi.com': 'Dam Viet',
      'mmh.hanoi1@manimedicalhanoi.com': 'Ngoc', 'marketing.mmh@manimedicalhanoi.com': 'Thuong', 'marketing.mmh2@manimedicalhanoi.com': 'Trang',
      'marketing.mmh1@manimedicalhanoi.com': 'Duc Anh', 'mmh.product@manimedicalhanoi.com': 'Giang', 'mmh.admin@manimedicalhanoi.com': 'Quynh Anh',
      'mmh.danang@manimedicalhanoi.com': 'Vinh', 'mmh.hanoi@manimedicalhanoi.com': 'Minh Viet', 'mmh.saigon@manimedicalhanoi.com': 'Phuong',
      'mmh.hanoi2@manimedicalhanoi.com': 'Viet Ha', 'mmh.saigon2@manimedicalhanoi.com': 'Khang', 'ntt.hang@manimedicalhanoi.com': 'Hang',
      'manithailand@manimedicalhanoi.com': 'Dao', 'manithailand2@manimedicalhanoi.com': 'Somchai', 'manithailand1@manimedicalhanoi.com': 'Sui'
    }
  }
};

// ---------------- gọi cổng chung ----------------
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { return ''; } }
function apiUrl() { return store('mmh_api') || window.MMH_API_URL || ''; }
// Gọi cổng chung. Tối đa GW_MAX lệnh chạy cùng lúc (Google chặn khi quá nhiều kết nối đồng thời → "Failed to fetch").
// Lệnh chỉ ĐỌC tự thử lại khi mất kết nối / cổng quá tải; lệnh ghi / gửi mail KHÔNG thử lại (tránh ghi trùng).
const GW_MAX = 4, GW_READ = ['me', 'backends', 'tabs', 'read', 'rows', 'find', 'formulas', 'profiles', 'xInbox', 'xRefs', 'xPoInfo', 'usersReload', 'xBudgetMe', 'xBudgetReport', 'xBudgetRow', 'xBudgetForecast', 'xPL'];
let gwRunning = 0; const gwQueue = [];
function gwSlot() { return new Promise(res => { if (gwRunning < GW_MAX) { gwRunning++; res(); } else gwQueue.push(res); }); }
function gwDone() { const n = gwQueue.shift(); if (n) n(); else gwRunning--; }
const sleepMs = ms => new Promise(r => setTimeout(r, ms));
async function gwOnce(body) {
  await gwSlot();
  try {
    const r = await fetch(apiUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    const t = await r.text();
    let j; try { j = JSON.parse(t); } catch (e) { const err = new Error('Cổng chung đang bận (trả về trang lỗi ' + r.status + ')'); err.net = true; throw err; }
    return j;
  } catch (e) { if (e instanceof TypeError || /Failed to fetch|NetworkError|Load failed/i.test(e.message)) e.net = true; throw e; }
  finally { gwDone(); }
}
async function gw(action, body) {
  body = Object.assign({ action: action, key: store('mmh_key') }, body || {});
  const read = GW_READ.indexOf(action) >= 0 || (action === 'batch' && (body.requests || []).every(q => GW_READ.indexOf(q.action) >= 0));
  let j, last;
  for (let i = 0; i < (read ? 3 : 1); i++) {
    try { j = await gwOnce(body); last = null; break; }
    catch (e) { last = e; if (!e.net) break; await sleepMs(700 * (i + 1) + Math.random() * 400); }
  }
  if (last) throw new Error(last.net ? 'Không kết nối được cổng chung (' + last.message + '). Kiểm tra mạng rồi bấm Làm mới.' : last.message);
  if (!j.ok) throw new Error(j.error || 'Lỗi không rõ');
  return j.data;
}
// Nhiều lệnh đọc: chạy song song (giới hạn GW_MAX); lệnh nào vẫn lỗi kết nối thì gom lại gửi 1 lần bằng 'batch' (cách cũ).
async function gwAll(reqs) {
  const res = await Promise.all(reqs.map(q => gw(q.action, q).then(d => ({ ok: true, data: d }), e => ({ ok: false, error: e.message || String(e), net: /kết nối được cổng/.test(e.message) }))));
  const bad = res.map((r, i) => r.net ? i : -1).filter(i => i >= 0);
  if (bad.length) {
    try { const b = await gw('batch', { requests: bad.map(i => reqs[i]) }); bad.forEach((i, k) => { res[i] = b[k]; }); } catch (e) {}
  }
  return res;
}
const Auth = { email: 'nt.ha@manimedicalhanoi.com' }; // người đang dùng (lấy từ cổng: action 'me'); email gửi đi vẫn từ tài khoản Director chạy cổng

// ---------------- NGƯỜI DÙNG & PHÂN QUYỀN ----------------
// Mã chung (APP_KEY) = Director toàn quyền. Mã cá nhân (tab "Nguoi dung" của Sheet approval-rules) = HOD: chỉ thấy nhóm của mình.
let ME = null;
function cachedMe() { try { return JSON.parse(localStorage.getItem('mmh_me') || 'null'); } catch (e) { return null; } }
async function getMe(force) {
  if (ME && !force) return ME;
  try { ME = await gw('me'); }
  catch (e) { if (/action không hợp lệ: me/.test(e.message)) ME = { email: Auth.email, role: 'director', full: true, pic: 'Nguyen Ha', backend: 'expense-tuyen' }; else throw e; }
  Auth.email = ME.email;
  try { localStorage.setItem('mmh_me', JSON.stringify(ME)); } catch (e) {}
  return ME;
}
function forgetMe() { ME = null; META_AT = 0; REVIEW_C = null; try { localStorage.removeItem('mmh_pl'); localStorage.removeItem('mmh_me'); localStorage.removeItem('mmh_inbox'); localStorage.removeItem('mmh_team'); localStorage.removeItem('mmh_bme'); } catch (e) {} }
// HOD duyệt & đề xuất PO (cổng làm đúng như script gốc của file chi phí)
// Đọc SONG SONG: mỗi file chi phí 1 lần gọi (cùng lúc) + 1 lần gọi dữ liệu rà soát (định mức, chuyến công tác)
async function teamInbox() {
  let keys = null; try { keys = JSON.parse(localStorage.getItem('mmh_team_keys') || 'null'); } catch (e) {}
  const refsP = gw('xRefs').catch(e => (/action không hợp lệ/.test(e.message) ? null : Promise.reject(e)));
  if (!keys) { const r = await refsP; if (!r) return teamInboxOld(); keys = r.backends; }
  const pr = await gwAll(keys.map(k => ({ action: 'xInbox', backends: [k], history: true, actual: true })));
  const parts = pr.map((r, i) => r.ok ? r.data : { hod: [], mine: [], done: [], history: [], act: [], errors: [keys[i] + ': ' + r.error] });
  const refs = await refsP;
  if (!refs) return teamInboxOld();
  try { localStorage.setItem('mmh_team_keys', JSON.stringify(refs.backends)); } catch (e) {}
  const d = { hod: [], mine: [], done: [], errors: [], history: [], act: [] };
  parts.forEach(p => { ['hod', 'mine', 'done', 'errors', 'history', 'act'].forEach(f => { d[f] = d[f].concat(p[f] || []); }); });
  if (refs.error) d.errors.push(refs.error);
  try { d.reviews = teamReview(d, refs); } catch (e) { d.reviews = {}; d.errors.push('Rà soát: ' + e.message); }
  delete d.history;
  try { localStorage.setItem('mmh_team', JSON.stringify(Object.assign({ at: Date.now() }, d))); } catch (e) {}
  return d;
}
async function teamInboxOld() { const d = await gw('xInbox'); d.reviews = {}; return d; }
// Rà soát (giống phần Director) cho từng chứng từ đang chờ HOD — số tiền so sánh = số dự kiến (HOD chưa duyệt)
function teamReview(d, refs) {
  RULES = parseRules(refs.rules || []); RANKS = parseRanks(refs.ranks || []);
  CLASSES = parseClasses(refs.classes && refs.classes.length ? refs.classes : DEFAULT_CLASSES);
  PARTNERS = parsePartners(refs.partners, refs.partnerKeys);
  const H = (d.history || []).map(h => ({ doc: h[0], pic: h[1], date: parseDMY(h[2]), desc: h[3], amt: Number(h[4]) || 0, cur: String(h[5] || 'VND').toUpperCase(),
    qty: h[6], unit: h[7], code: h[8], backend: h[9] }));
  const trips = (refs.trips || []).map(t => ({ no: t[0], pic: t[1], co: t[2] || '', dest: t[3] || '', a: parseDMY(t[4]), b: parseDMY(t[5]), status: t[6] || '' })).filter(t => t.a && t.b);
  const groups = {}, order = [];
  d.hod.forEach(x => { const k = x.backend + '|' + x.docNo; if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(x); });
  const pendAll = d.hod.map(x => ({ doc: x.docNo, pending: true, date: parseDMY(x.date), desc: x.desc, amt: Number(x.amount) || 0, cur: String(x.cur || 'VND').toUpperCase(), pic: x.pic }));
  const out = {};
  order.forEach(k => {
    const L = groups[k], f = L[0];
    const g = { pic: f.pic, picEmail: f.picEmail, lines: L.map(l => ({ row: l.row, desc: l.desc, qty: String(l.qty), unit: l.unit, estPrice: String(l.price), est: Number(l.amount) || 0,
      approved: Number(l.amount) || 0, cur: String(l.cur || 'VND').toUpperCase(), expType: l.exp, reqDate: l.required, usd: Number(l.usd) || 0 })) };
    const over = checkRules(g);
    const x = { no: f.docNo, over: over.map(o => o.text), overLevel: over.some(o => o.block) ? 'block' : (over.length ? 'warn' : ''),
      rv: { pic: f.pic, picEmail: f.picEmail, type: f.docType, date: f.date, month: f.pm, recMonth: f.em, folder: f.folder, lines: g.lines } };
    try { out[k] = reviewItem(x, H, trips, pendAll); } catch (e) { out[k] = { lv: 'low', refs: [], checks: [{ lv: 'info', t: 'Không rà soát được', d: e.message }] }; }
  });
  return out;
}
function cachedTeam() { try { return JSON.parse(localStorage.getItem('mmh_team') || 'null'); } catch (e) { return null; } }
async function hodDecide(backend, decisions) { return gw('xHodDecide', { backend, decisions }); }
async function poInfo() { return gw('xPoInfo'); }
async function poAdd(payload) { return gw('xPoAdd', payload); }
// Quản lý người dùng (Director): mã cá nhân chỉ lưu dạng băm SHA-256
const USERS_RANGE = "'Nguoi dung'!A2:G60";
async function usersList() { const v = await gw('read', { backend: CFG.rules.backend, range: USERS_RANGE }); return (v || []).map((r, i) => ({ row: i + 2, email: r[0], pic: r[1], role: r[2], backend: r[3], hash: r[4], date: r[5], note: r[6] })).filter(u => u.email); }
function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', b = new Uint8Array(12); crypto.getRandomValues(b);
  return Array.from(b, x => A[x % A.length]).join('').replace(/(.{4})(?!$)/g, '$1-');
}
async function sha256Hex(s) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(d), b => ('0' + b.toString(16)).slice(-2)).join(''); }
async function userIssue(row) {
  const code = newCode(), h = await sha256Hex(code), t = nowVN();
  await gw('put', { backend: CFG.rules.backend, range: "'Nguoi dung'!E" + row + ':F' + row, values: [[h, t.date + ' ' + t.time]] });
  await gw('usersReload');
  return code;
}
async function userRevoke(row) { await gw('put', { backend: CFG.rules.backend, range: "'Nguoi dung'!E" + row + ':F' + row, values: [['', '']] }); await gw('usersReload'); }

// ---------------- tiện ích ----------------
function normEmail(e) { return String(e || '').toLowerCase().trim().replace('@' + CFG.altDomain, '@' + CFG.primaryDomain); }
function normStatus(s) { return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
function colIdx(L) { let n = 0; for (const ch of L) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; }
function cell(row, L) { const v = row[colIdx(L)]; return v === undefined || v === null ? '' : String(v).trim(); }
function uniqEmails(list, exclude) {
  const seen = new Set((exclude || []).map(normEmail)), out = [];
  list.forEach(raw => String(raw || '').split(/[;,]/).forEach(p => { const e = normEmail(p); if (e.includes('@') && !seen.has(e)) { seen.add(e); out.push(e); } }));
  return out;
}
function rawEmails(list, exclude) { // tách & bỏ trùng nhưng GIỮ NGUYÊN địa chỉ như trong Sheet (giống parseEmails của script chi phí)
  const seen = new Set((exclude || []).map(normEmail)), out = [];
  list.forEach(raw => String(raw || '').split(/[;,]/).forEach(p => { const e = p.trim(); const k = normEmail(e); if (e.includes('@') && !seen.has(k)) { seen.add(k); out.push(e); } }));
  return out;
}
function parseDMY(s) { const m = String(s).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], m[2] - 1, +m[1]) : null; }
function money(v) { // hiểu cả 1,140,000 · 1.140.000 · 87200 · 1535.51 · 1.535,51
  let s = String(v == null ? '' : v).replace(/[^\d.,-]/g, '');
  if (!s) return 0;
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
  else { const k = Math.max(s.lastIndexOf('.'), s.lastIndexOf(',')); if (k >= 0) s = s.slice(0, k).replace(/[.,]/g, '') + '.' + s.slice(k + 1); }
  const n = parseFloat(s); return isNaN(n) ? 0 : n;
}
function escH(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function sheetLink(id, gid, row) { return 'https://docs.google.com/spreadsheets/d/' + id + '/edit#gid=' + gid + (row ? '&range=A' + row : ''); }

const BACKEND_OF = {};
async function readRange(id, range) { return gw('read', { backend: BACKEND_OF[id], range }); }
async function writeCells(id, data) { return gw('write', { backend: BACKEND_OF[id], cells: data }); }
const tabCache = {};
async function tabInfo(id, byGid, byName) {
  const key = id + '|' + (byGid !== undefined ? byGid : byName);
  if (tabCache[key]) return tabCache[key];
  const tabs = await gw('tabs', { backend: BACKEND_OF[id] });
  const p = tabs.find(t => byGid !== undefined ? t.gid === byGid : t.title === byName);
  if (!p) throw new Error('Không thấy tab ' + (byName || ('gid ' + byGid)));
  return (tabCache[key] = { title: p.title, gid: p.gid });
}
function q(title) { return "'" + title.replace(/'/g, "''") + "'"; }

// ---------------- gửi email (qua cổng) ----------------
async function sendMail(to, cc, subject, html, opt) {
  if (!to.length) throw new Error('không có người nhận');
  return gw('mail', Object.assign({ to, cc, subject, html, senderName: 'MMH Approval', replyTo: Auth.email }, opt || {}));
}
function nowVN() {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    .formatToParts(new Date()).reduce((o, x) => (o[x.type] = x.value, o), {});
  return { date: p.day + '/' + p.month + '/' + p.year, time: p.hour + ':' + p.minute, sec: p.second };
}
function mailTable(rows) {
  return '<table style="border-collapse:collapse;font:14px Arial,sans-serif">' + rows.map(r =>
    '<tr><td style="padding:6px 10px;border:1px solid #ddd;background:#f6f6f6;font-weight:bold;vertical-align:top">' + escH(r[0])
    + '</td><td style="padding:6px 10px;border:1px solid #ddd;white-space:pre-wrap">' + escH(r[1]) + '</td></tr>').join('') + '</table>';
}

// ---------------- CÔNG TÁC ----------------
function tripFindReq() {
  const s = CFG.trip, c = s.col;
  return { action: 'find', backend: s.backend, tab: s.tab, firstRow: s.first, lastCol: s.last, nonEmpty: [c.NO, c.PIC],
    sets: [{ name: 'pending', col: c.STATUS, values: s.pendingStatus }, { name: 'recent', col: c.STATUS, values: ['approved', 'rejected'], last: 15 }] };
}
function tripItem(r, rowNo, gid) {
  const c = CFG.trip.col, v = k => cell(r, c[k]);
  return {
    source: 'trip', id: String(rowNo), no: v('NO'), amount: money(v('TOTAL_COST')),
    dest: v('DEST'), start: v('START'), finish: v('FINISH'), days: v('DAYS'), purpose: v('PURPOSE'),
    title: (v('DEST') || '(chưa ghi điểm đến)') + ' · ' + v('START') + ' → ' + v('FINISH'),
    pic: v('PIC'), when: v('MONTH'), status: v('STATUS'), comment: v('COMMENT'),
    fields: [['No.', v('NO')], ['Số ngày', v('DAYS')], ['Đi cùng', v('CO')], ['Mục đích', v('PURPOSE')],
      ['Kết quả mong đợi', v('EXPECTED')], ['Chi phí dự kiến', v('COST')], ['Tổng chi phí', v('TOTAL_COST')],
      ['Lịch trình', v('SCHEDULE')], ['Thiết bị mang theo', v('EQUIPMENT')]].filter(f => f[1] !== ''),
    link: sheetLink(CFG.trip.id, gid, rowNo)
  };
}
function tripRead(f) {
  const s = CFG.trip;
  tabCache[s.id + '|' + s.tab] = { title: f.title, gid: f.gid };
  const notSent = (f.counts[''] || 0) + (f.counts['not yet'] || 0);
  return { pending: f.sets.pending.map(x => tripItem(x.v, x._row, f.gid)).reverse(),
    recent: f.sets.recent.map(x => tripItem(x.v, x._row, f.gid)).reverse(),
    info: notSent ? notSent + ' chuyến PIC chưa gửi đề xuất (Not Yet) — chưa cần duyệt' : '' };
}
async function tripDecide(rowId, action, comment) {
  const s = CFG.trip, c = s.col, rowNo = parseInt(rowId, 10);
  const t = await tabInfo(s.id, undefined, s.tab);
  const r = (await readRange(s.id, q(t.title) + '!A' + rowNo + ':' + s.last))[0] || [];
  if (!cell(r, c.PIC)) throw new Error('Dòng ' + rowNo + ' không còn là một chuyến công tác.');
  const cur = normStatus(cell(r, c.STATUS));
  if (cur === 'approved' || cur === 'rejected') return { message: 'Chuyến của ' + cell(r, c.PIC) + ' đã được xử lý trước đó (' + cell(r, c.STATUS) + ').' };

  // 1) GHI SHEET TRƯỚC
  const w = [{ range: q(t.title) + '!' + c.STATUS + rowNo, value: action === 'approve' ? 'Approved' : 'Rejected' }];
  if (comment) w.push({ range: q(t.title) + '!' + c.COMMENT + rowNo, value: comment });
  await writeCells(s.id, w);
  const notes = [];

  // 2) Duyệt → tạo thư mục báo cáo trong Drive (giống script Công tác)
  if (action === 'approve' && cell(r, c.FOLDER_NAME) && !cell(r, c.FOLDER_LINK)) {
    try {
      const f = await gw('folder', { parentId: s.parentFolderId, name: cell(r, c.FOLDER_NAME) });
      f.webViewLink = f.url;
      await writeCells(s.id, [{ range: q(t.title) + '!' + c.FOLDER_LINK + rowNo, value: '=HYPERLINK("' + f.webViewLink + '","Open Folder")' }]);
      notes.push('đã tạo thư mục báo cáo');
    } catch (e) { notes.push('⚠ chưa tạo được thư mục: ' + e.message); }
  }

  // 3) GỬI EMAIL SAU — cùng mẫu với sendApprovalEmail / sendRejectionEmail của script Công tác
  const item = tripItem(r, rowNo, t.gid);
  try {
    const trip = { pic: cell(r, c.PIC), destination: cell(r, c.DEST), startDate: cell(r, c.START), finishDate: cell(r, c.FINISH),
      workingDate: cell(r, c.DAYS), purpose: cell(r, c.PURPOSE), estimatedCost: cell(r, c.COST) };
    const to = uniqEmails([cell(r, c.EMAIL_PIC)]);
    if (!to.length) throw new Error('dòng này chưa có Email PIC (cột Y)');
    const director = cell(r, c.EMAIL_3);
    const cc = action === 'approve' ? uniqEmails([director, cell(r, c.EMAIL_CC)], to) : uniqEmails([director], to);
    const subject = '[' + (action === 'approve' ? 'Approved' : 'Rejected') + '] Business trip - ' + (trip.pic || 'PIC') + ' - '
      + (trip.destination || 'Unknown') + ' - From ' + (trip.startDate || 'N/A') + ' to ' + (trip.finishDate || 'N/A');
    const sent = await sendMail(to, cc, subject, action === 'approve' ? tripApprovalHTML(trip) : tripRejectionHTML(trip, comment),
      { senderName: s.senderName, domain: s.mailDomain });
    notes.push('đã gửi email cho ' + sent.to.join(', '));
  } catch (e) { notes.push('⚠ kết quả đã ghi nhưng email lỗi: ' + e.message); }
  return { message: (action === 'approve' ? '✅ Đã duyệt' : '❌ Đã từ chối') + ' chuyến công tác của ' + item.pic + '. ' + notes.join('; ') };
}

function tripDays(t) {
  const a = parseDMY(t.startDate), b = parseDMY(t.finishDate);
  return a && b ? Math.ceil(Math.abs(b - a) / 864e5) + 1 : (t.workingDate || 'N/A');
}
const TF = 'font-family: Calibri, sans-serif; font-size: 11pt; color: #000000;';
function tripMailShell(inner) {
  const n = nowVN();
  return '<!DOCTYPE html><html><head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8" /></head>'
    + '<body style="margin: 0; padding: 0; ' + TF + '"><table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%"><tr><td style="padding: 20px;">'
    + inner
    + '<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 30px; padding-top: 15px; border-top: 1px solid #cccccc;"><tr>'
    + '<td style="font-family: Calibri, sans-serif; font-size: 9pt; color: #666666;">Mani Medical Hanoi - Business Trip Management System</td>'
    + '<td style="text-align: right; font-family: Calibri, sans-serif; font-size: 9pt; color: #666666;">' + n.date + ' ' + n.time + '</td></tr></table>'
    + '</td></tr></table></body></html>';
}
const TRIP_SIGN = '<strong>Ha Nguyen</strong><br/>General Director<br/>Mani Medical Hanoi Co., Ltd';
function tripApprovalHTML(t) {
  const pic = t.pic || 'PIC';
  return tripMailShell(
    '<p style="margin: 0 0 15px 0; ' + TF + '">Dear all,</p>'
    + '<p style="margin: 0 0 15px 0; ' + TF + ' line-height: 1.6;">This email is to confirm the approval of the business trip proposal. Details are as follows:</p>'
    + '<ul style="margin: 0 0 20px 0; padding-left: 20px; ' + TF + ' line-height: 1.8;">'
    + '<li><strong>Traveler:</strong> ' + escH(pic) + '</li>'
    + '<li><strong>Destination:</strong> ' + escH(t.destination || 'N/A') + '</li>'
    + '<li><strong>Duration:</strong> ' + tripDays(t) + ' days, from ' + escH(t.startDate || 'N/A') + ' to ' + escH(t.finishDate || 'N/A') + '</li>'
    + '<li><strong>Purpose:</strong> ' + escH(t.purpose || 'N/A') + '</li>'
    + '<li><strong>Estimated Cost:</strong> ' + escH(t.estimatedCost || 'N/A') + '</li></ul>'
    + '<p style="margin: 0 0 10px 0; ' + TF + '">Dear ' + escH(pic) + '-san,</p>'
    + '<p style="margin: 0 0 10px 0; ' + TF + '">Please kindly:</p>'
    + '<ul style="margin: 0 0 20px 0; padding-left: 20px; ' + TF + ' line-height: 1.8;">'
    + '<li>Complete the Business Trip Report after your trip (within 3 days)</li>'
    + '<li>Submit all receipts (if any) to Accounting by the end of the month</li>'
    + '<li>Upload all related documents to the designated folder</li></ul>'
    + '<p style="margin: 0 0 30px 0; ' + TF + '">Thank you.</p>'
    + '<p style="margin: 0; ' + TF + ' line-height: 1.6;">Best regards,<br/>' + TRIP_SIGN + '</p>');
}
function tripRejectionHTML(t, comment) {
  return tripMailShell(
    '<p style="margin: 0 0 15px 0; ' + TF + '">Dear ' + escH(t.pic || 'PIC') + '-san,</p>'
    + '<p style="margin: 0 0 15px 0; ' + TF + ' line-height: 1.6;">This email is to inform you that your business trip proposal to <strong>' + escH(t.destination || 'N/A') + '</strong> for '
    + tripDays(t) + ' days, from ' + escH(t.startDate || 'N/A') + ' to ' + escH(t.finishDate || 'N/A') + ', has been rejected. Please find my comment explaining the reason for this decision below:</p>'
    + '<div style="margin: 20px 0; padding: 15px; background-color: #f8f8f8; border-left: 4px solid #d32f2f;"><p style="margin: 0; ' + TF + ' font-style: italic;">"' + escH(comment || 'No comment provided') + '"</p></div>'
    + '<p style="margin: 30px 0 0 0; ' + TF + ' line-height: 1.6;">Best regards,<br/>' + TRIP_SIGN + '</p>');
}

// ---------------- HÀNG MẪU ----------------
function sampleFindReq(sets) {
  const s = CFG.sample, c = s.col;
  return { action: 'find', backend: s.backend, tab: s.gid, firstRow: s.first, lastCol: s.last, nonEmpty: [c.NO], sets };
}
function groupRows(list) {
  const c = CFG.sample.col, map = {}, order = [];
  list.forEach(x => {
    const r = x.v, no = cell(r, c.NO); if (!no) return;
    if (!map[no]) {
      map[no] = { no, rows: [], status: cell(r, c.STATUS), pic: cell(r, c.PIC), month: cell(r, c.MONTH), purpose: cell(r, c.PURPOSE),
        purposeType: cell(r, c.PURPOSE_TYPE), partner: cell(r, c.PARTNER), customers: [], dirComment: '', mgrComment: '', total: 0, lines: [] };
      order.push(no);
    }
    const g = map[no], cust = cell(r, c.CUSTOMER);
    g.rows.push({ row: x._row, status: cell(r, c.STATUS) });
    if (cust && !g.customers.includes(cust)) g.customers.push(cust);
    if (cell(r, c.DIR_COMMENT)) g.dirComment = cell(r, c.DIR_COMMENT);
    if (cell(r, c.MGR_COMMENT)) g.mgrComment = cell(r, c.MGR_COMMENT);
    const m = money(cell(r, c.TOTAL)); g.total += m;
    g.lines.push({ customer: cust, type: cell(r, c.TYPE), material: cell(r, c.MATERIAL), qty: cell(r, c.QTY), unit: cell(r, c.UNIT).replace('#REF!', ''), money: m });
  });
  return { order, map };
}
function sampleItem(g, gid) {
  return {
    source: 'sample', id: g.no, no: g.no, amount: g.total, customers: g.customers, purpose: g.purpose, lineCount: g.lines.length, title: 'No ' + g.no + ' · ' + (g.customers.join(', ') || 'N/A'),
    pic: g.pic, when: g.month, status: g.status, comment: g.dirComment || g.mgrComment,
    fields: [['Mục đích', g.purpose], ['Loại', g.purposeType], ['Đối tác', g.partner], ['Số dòng hàng', String(g.lines.length)],
      ['Thành tiền', g.total ? Math.round(g.total).toLocaleString('vi-VN') + ' ₫' : '']].filter(f => f[1] !== ''),
    lines: g.lines, link: sheetLink(CFG.sample.id, gid, g.rows[0].row)
  };
}
const isHodApproved = v => { const s = normStatus(v); return s === normStatus(CFG.sample.status.HOD_APPROVED) || s.indexOf('approved by hod') === 0; };
function sampleInboxReq() {
  const c = CFG.sample.col, st = CFG.sample.status;
  return sampleFindReq([{ name: 'pending', col: c.STATUS, values: [st.HOD_APPROVED], prefix: ['approved by hod'] },
    { name: 'recent', col: c.STATUS, values: [st.DIR_APPROVED, st.DIR_REJECTED], last: 300 }]);
}
function sampleRead(f) {
  const st = CFG.sample.status;
  tabCache[CFG.sample.id + '|' + CFG.sample.gid] = { title: f.title, gid: f.gid };
  const P = groupRows(f.sets.pending), R = groupRows(f.sets.recent);
  const waitingHod = f.counts[normStatus(st.SENT)] || 0;
  return { pending: P.order.map(no => sampleItem(P.map[no], f.gid)),
    recent: R.order.slice(-15).reverse().map(no => sampleItem(R.map[no], f.gid)),
    info: waitingHod ? waitingHod + ' đề xuất đang chờ HOD duyệt cấp 1' : '' };
}
async function sampleDecide(no, action, comment) {
  const s = CFG.sample, c = s.col, st = s.status;
  const f = await gw('find', sampleFindReq([{ name: 'no', col: c.NO, values: [String(no).trim()] }]));
  const gs = groupRows(f.sets.no); gs.t = { title: f.title, gid: f.gid };
  const g = gs.map[String(no).trim()];
  if (!g) throw new Error('Không tìm thấy đề xuất No ' + no + '.');
  const valid = g.rows.filter(x => isHodApproved(x.status));
  if (!valid.length) return { message: 'No ' + no + ' đã được xử lý trước đó (' + g.status + ').' };

  // 1) GHI SHEET TRƯỚC (giống processApprovalLevel_ của script Hàng mẫu)
  const newStatus = action === 'approve' ? st.DIR_APPROVED : st.DIR_REJECTED, w = [];
  valid.forEach(x => {
    w.push({ range: q(gs.t.title) + '!' + c.STATUS + x.row, value: newStatus });
    if (action === 'reject') w.push({ range: q(gs.t.title) + '!' + c.DIR_COMMENT + x.row, value: comment });
  });
  await writeCells(s.id, w);

  // 2) GỬI EMAIL SAU — cùng mẫu & người nhận với processApprovalLevel_ (cấp Director) của script Hàng mẫu v5.6:
  //    To = PIC + HOD (trừ người duyệt), CC = người duyệt + mmh.backoffice + kho; ghi nhật ký vào tab _EmailLog
  const item = sampleItem(g, gs.t.gid); let note;
  const subject = (action === 'approve' ? '[Approved by Director]' : '[Rejected by Director]') + ' Sample Request_' + no + '_' + g.month + '_by ' + g.pic;
  let to = [], cc = [];
  try {
    const picEmail = Object.keys(s.emailMap).find(e => s.emailMap[e].toLowerCase() === g.pic.toLowerCase()) || (g.pic.includes('@') ? g.pic : '');
    to = uniqEmails([picEmail].concat(s.hodEmails), [Auth.email]);
    cc = uniqEmails([Auth.email].concat(s.alwaysCc, s.stockEmails), to);
    await sendMail(to, cc, subject, sampleMailHTML(g, no, action, comment), { senderName: 'MMH Sample Approval' });
    note = 'đã gửi email cho ' + to.join(', ');
    sampleLog(action, to, cc, subject, 'OK');
  } catch (e) { note = '⚠ kết quả đã ghi nhưng email lỗi: ' + e.message; sampleLog(action, to, cc, subject, 'FAILED: ' + e.message); }
  return { message: (action === 'approve' ? '✅ Đã duyệt' : '❌ Đã từ chối') + ' đề xuất hàng mẫu No ' + no + ' (' + valid.length + ' dòng). ' + note };
}

const SAMPLE_LINK = 'https://docs.google.com/spreadsheets/d/1qoMcP-xdiaRzMvwCw4WSZmaWyDTgKnsq2QPNe4X5AzU/edit?gid=1348114428#gid=1348114428';
function sampleMailHTML(g, no, action, comment) {
  const custs = g.customers.join(', ') || 'N/A', statusText = action === 'approve' ? 'Approved by Director' : 'Rejected by Director';
  const lbl = 'style="width:130px;font-weight:bold;background:#f0f0f0;color:#333;padding:8px 10px;vertical-align:top;font-size:13px;"';
  const val = 'style="padding:8px 10px;font-size:13px;"';
  let items = '<table border="1" cellpadding="5" cellspacing="0" style="border-collapse:collapse;font-family:Calibri,sans-serif;font-size:12px;margin:8px 0;width:100%;">'
    + '<tr style="background:#555;color:#fff;font-weight:bold;"><td style="width:45px;">No.</td><td style="width:55px;">Month</td><td style="width:50px;">PIC</td><td>Customer</td><td style="width:85px;">Type</td><td>Material Name</td><td style="width:50px;">Qty</td><td style="width:40px;">Unit</td></tr>';
  g.lines.forEach((l, i) => { items += '<tr style="background:' + (i % 2 ? '#f7f7f7' : '#fff') + ';"><td>' + escH(no) + '</td><td>' + escH(g.month) + '</td><td>' + escH(g.pic) + '</td><td>'
    + escH(l.customer || custs) + '</td><td>' + escH(l.type) + '</td><td>' + escH(l.material) + '</td><td>' + escH(l.qty) + '</td><td>' + escH(l.unit) + '</td></tr>'; });
  items += '</table>';
  const detail = '<table border="1" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-family:Calibri,sans-serif;font-size:13px;margin:15px 0;width:100%;max-width:750px;">'
    + '<tr><td ' + lbl + '>Requester</td><td ' + val + '>' + escH(g.pic) + '</td></tr>'
    + '<tr><td ' + lbl + '>Department</td><td ' + val + '>Vietnam Marketing & Sales Department</td></tr>'
    + '<tr><td ' + lbl + '>Purpose of Request</td><td ' + val + '>' + items + '</td></tr>'
    + '<tr><td ' + lbl + '>Deadline Approval</td><td ' + val + '>' + nowVN().date + '</td></tr>'
    + '<tr><td ' + lbl + '>Amount (if any)</td><td ' + val + '></td></tr>'
    + '<tr><td ' + lbl + '>Link File</td><td ' + val + '><a href="' + SAMPLE_LINK + '">' + SAMPLE_LINK + '</a></td></tr>'
    + '<tr><td ' + lbl + '>Approver</td><td ' + val + '>Manager - Tuyen / Hoa | General Director - Ha</td></tr>'
    + '<tr><td ' + lbl + '>Approval Status</td><td ' + val + '><b>' + statusText + '</b></td></tr></table>';
  const head = action === 'approve'
    ? '<p><b>Dear All,</b></p><p>I hereby approve proposal No <b>' + escH(no) + '</b> for customer <b>' + escH(custs) + '</b>.</p><p>Details:</p>'
    : '<p><b>Dear All,</b></p><p>Proposal No <b>' + escH(no) + '</b> for customer <b>' + escH(custs) + '</b> has been rejected:</p><p style="color:#a94442;"><b>' + escH(comment) + '</b></p><p>Details:</p>';
  return '<div style="font-family:Calibri,sans-serif;font-size:14px;color:#222;line-height:1.6;">' + head + detail
    + '<p>👉 <a href="' + SAMPLE_LINK + '">Please access this link to review the proposal details</a></p><br><p>Regards,</p></div>';
}
function sampleLog(action, to, cc, subject, result) {
  const n = nowVN();
  gw('append', { backend: CFG.sample.backend, tab: '_EmailLog', values: [n.date + ' ' + n.time + ':' + n.sec, Auth.email + ' (MMH Approval app)',
    action === 'approve' ? 'Director Approve' : 'Director Reject', to.join(','), cc.join(','), subject, result] }).catch(() => {});
}

// ---------------- CHI PHÍ (PO / Travel Bill) ----------------
// Giống getDirectorEligibleItems / handleDirectorApprove / handleDirectorReject của script "Expenses Approval" v6.
function expenseCond() {
  const c = CFG.expense.col;
  return [{ col: c.HOD, values: ['approved'] }, { col: c.LOCK, values: ['true'] }, { col: c.DIR, values: [''] }];
}
function expenseFindReq(backend, sets) {
  const s = CFG.expense;
  return { action: 'find', backend, tab: s.tab, firstRow: s.first, lastCol: s.last, nonEmpty: [s.col.DOCNO], sets };
}
function expenseInboxReq(backend) {
  const c = CFG.expense.col;
  return expenseFindReq(backend, [{ name: 'pending', col: c.PROPOSE, values: ['proposed'], all: expenseCond() },
    { name: 'recent', col: c.DIR, values: ['approved'], last: 40 }]);
}
function expenseGroups(backend, list) {
  const c = CFG.expense.col, map = {}, order = [];
  list.forEach(x => {
    const r = x.v, doc = cell(r, c.DOCNO); if (!doc) return;
    if (!map[doc]) { map[doc] = { backend, doc, rows: [], pic: cell(r, c.PIC), type: cell(r, c.TYPE), month: cell(r, c.MONTH), date: cell(r, c.DATE),
      picEmail: cell(r, c.PIC_EMAIL), hodEmail: cell(r, c.HOD_EMAIL), cc: cell(r, c.CC), status: cell(r, c.DIR), folder: cell(r, c.FOLDER),
      expType: cell(r, c.EXP_TYPE), payType: cell(r, c.PAY_TYPE), supplier: cell(r, c.SUPPLIER), reqDate: cell(r, c.REQ_DATE),
      recMonth: cell(r, c.REQ_MONTH), mgmt: cell(r, c.MGMT), hodComment: cell(r, c.HOD_COMMENT), parent: cell(r, c.PARENT), usd: 0, lines: [] }; order.push(doc); }
    const g = map[doc];
    g.rows.push(x._row);
    g.usd += money(cell(r, c.USD));
    ['reqDate:REQ_DATE', 'payType:PAY_TYPE', 'recMonth:REQ_MONTH', 'expType:EXP_TYPE', 'supplier:SUPPLIER', 'mgmt:MGMT', 'hodComment:HOD_COMMENT'].forEach(kv => {
      const [k, col] = kv.split(':'), v = cell(r, c[col]); if (v && String(g[k]).indexOf(v) < 0) g[k] = g[k] ? g[k] + ' · ' + v : v; });
    g.lines.push({ row: x._row, desc: cell(r, c.DESC), qty: cell(r, c.QTY), unit: cell(r, c.UNIT), est: money(cell(r, c.EST)),
      estPrice: cell(r, c.EST_PRICE), reqDate: cell(r, c.REQ_DATE), payType: cell(r, c.PAY_TYPE),
      approved: money(cell(r, c.APPROVED_AMT)) || money(cell(r, c.EST)), cur: (cell(r, c.CUR) || 'VND').toUpperCase(),
      proposalMonth: cell(r, c.MONTH), reqMonth: cell(r, c.REQ_MONTH), expType: cell(r, c.EXP_TYPE) || g.expType, usd: money(cell(r, c.USD)) });
  });
  return { order, map };
}
function curTotals(lines, field) { const t = {}; lines.forEach(l => { t[l.cur] = (t[l.cur] || 0) + (l[field] || 0); }); return t; }
function curText(t) { return Object.keys(t).filter(k => t[k]).map(k => Math.round(t[k]).toLocaleString('vi-VN') + ' ' + (k === 'THB' ? 'BAHT' : k)).join(' + ') || '0'; }
function expenseItem(g, info) {
  const tot = curTotals(g.lines, 'approved'), est = curTotals(g.lines, 'est'), over = checkRules(g);
  return {
    rv: { pic: g.pic, picEmail: g.picEmail, type: g.type, date: g.date, month: g.month, recMonth: g.recMonth, folder: g.folder,
      lines: g.lines.map(l => ({ row: l.row, desc: l.desc, qty: l.qty, unit: l.unit, estPrice: l.estPrice, est: l.est, approved: l.approved, cur: l.cur, expType: l.expType, reqDate: l.reqDate })) },
    over: over.map(o => o.text), overLevel: over.some(o => o.block) ? 'block' : (over.length ? 'warn' : ''), overRows: over.map(o => o.row).filter(Boolean),
    source: 'expense', id: g.backend + '|' + g.doc, no: g.doc, backend: g.backend, pic: g.pic, when: g.recMonth || g.month, whenLabel: 'Ghi nhận',
    status: g.status, docType: g.type, desc: g.lines.map(l => l.desc).filter(Boolean).join(' · '), lineCount: g.lines.length,
    amount: tot.VND || 0, amountText: curText(tot), purpose: g.expType,
    reqDate: g.reqDate, payType: g.payType, recMonth: g.recMonth, proposalMonth: g.month,
    chips: [over.length && ['⚠', over.length === 1 ? over[0].short : 'Vượt ' + over.length + ' định mức'], g.reqDate && ['📅', 'Cần ngày ' + g.reqDate], g.payType && ['💳', g.payType], g.recMonth && ['🗓', 'Ghi nhận ' + g.recMonth]].filter(Boolean),
    fields: [['Chứng từ', g.type + ' · ' + g.doc], ['PIC', g.pic], ['Tháng đề xuất', g.month], ['Ngày đề xuất', g.date], ['Ngày cần (yêu cầu)', g.reqDate],
      ['Tháng ghi nhận chi phí', g.recMonth], ['Hình thức thanh toán', g.payType], ['Loại chi phí', g.expType], ['Loại quản lý', g.mgmt],
      ['Nhà cung cấp dự kiến', g.supplier], ['Số tiền dự kiến', curText(est)], ['Số tiền HOD duyệt', curText(tot)],
      ['Quy đổi USD', g.usd ? g.usd.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' USD' : ''], ['Ghi chú HOD', g.hodComment], ['File', info.name]].filter(f => f[1]),
    lineHead: ['Dòng', 'Nội dung', 'SL', 'Đơn giá dự kiến', 'Ngày cần', 'Thanh toán', 'HOD duyệt'],
    lines: g.lines.map(l => ({ cells: [String(l.row), l.desc, (l.qty + ' ' + l.unit).trim(), l.estPrice ? l.estPrice + ' ' + l.cur : '', l.reqDate, l.payType,
      Math.round(l.approved).toLocaleString('vi-VN') + ' ' + l.cur] })),
    link: info.spreadsheetId ? sheetLink(info.spreadsheetId, info.gid, g.rows[0]) : ''
  };
}
// ---------------- ĐỊNH MỨC CHI PHÍ ----------------
// Sheet approval-rules: tab "Dinh muc" (mỗi dòng 1 định mức) + tab "Chuc danh" (PIC → Giám đốc / Trưởng phòng / Nhân viên).
// App chỉ CẢNH BÁO khi duyệt, không tự từ chối. Một định mức áp vào 1 dòng chi phí khi:
//   • nội dung (cột H) có 1 từ ở "Từ khoá" (trống = mọi dòng), VÀ có 1 từ ở "Và có thêm" (nếu điền), VÀ KHÔNG có từ nào ở "Trừ khi";
//     từ khoá viết có dấu → khớp đúng dấu; viết không dấu → khớp cả có dấu lẫn không dấu; từ ngắn (≤4 ký tự) phải đứng riêng;
//   • cột O bắt đầu bằng 1 mã ở "Loại chi phí" (trống = mọi loại);
//   • chức danh của PIC đúng "Chức danh" (trống = mọi người; PIC chưa có trong tab Chuc danh = Nhân viên);
//   • đơn vị của dòng (cột J) là 1 trong "Đơn vị của dòng" (trống = mọi đơn vị) — dòng ghi "1 lần" cho cả chuyến sẽ không bị so đơn giá.
// Đơn giá = số tiền ÷ số lượng · Thành tiền = cả dòng · Tổng chứng từ = cộng các dòng khớp trong 1 số chứng từ.
// Số tiền = số HOD duyệt (AJ), trống thì số dự kiến (L). Tiền tệ USD → dùng cột quy đổi USD (AP).
let RULES = [], RANKS = {};
function splitList(v) { return String(v || '').split(/[;\n]/).map(x => x.trim()).filter(Boolean); }
function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function fold(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').normalize('NFC'); }
function kwRe(k) {
  k = k.normalize('NFC'); const plain = fold(k) === k;
  const re = k.length >= 5 ? new RegExp(escRe(k), 'iu')       // từ dài: khớp cả khi viết dính (vd "công tácThailand")
    : new RegExp('(^|[^\\p{L}\\p{N}])' + escRe(k) + '(?=$|[^\\p{L}\\p{N}])', 'iu');   // từ ngắn: phải đứng riêng (vd "hoa" ≠ "hoá đơn")
  return t => re.test(plain ? fold(t) : String(t || '').normalize('NFC'));
}
function rankKey(s) { return fold(s).toLowerCase().replace(/\s+/g, ' ').trim(); }
function parseRules(values) {
  return (values || []).map((r, i) => {
    const name = String(r[0] || '').trim(), limit = money(r[7]);
    if (!name || !limit) return null;
    const scope = /tổng|chứng từ/i.test(r[9]) ? 'doc' : /thành tiền|dòng/i.test(r[9]) ? 'line' : 'unit';
    return { row: i + 2, name, any: splitList(r[1]).map(kwRe), also: splitList(r[2]).map(kwRe), not: splitList(r[3]).map(kwRe),
      types: splitList(r[4]).map(t => t.toLowerCase()), ranks: splitList(r[5]).map(rankKey), units: splitList(r[6]).map(rankKey),
      limit, cur: /usd|\$/i.test(r[8]) ? 'USD' : 'VND', scope, block: /chặn|cấm|block/i.test(r[10] || '') };
  }).filter(Boolean);
}
function parseRanks(values) {
  const m = {};
  (values || []).forEach(r => { const rk = String(r[2] || '').trim(); if (!rk) return;
    if (r[0]) m['n:' + rankKey(r[0])] = rk; if (r[1]) m['e:' + normEmail(r[1])] = rk; });
  return m;
}
function rankOf(g) { return RANKS['e:' + normEmail(g.picEmail)] || RANKS['n:' + rankKey(g.pic)] || CFG.rules.defaultRank; }
function ruleHits(rule, l, rank) {
  const d = l.desc || '';
  if (rule.ranks.length && rule.ranks.indexOf(rankKey(rank)) < 0) return false;
  if (rule.types.length && !rule.types.some(t => String(l.expType || '').toLowerCase().indexOf(t) === 0)) return false;
  if (rule.units.length && rule.units.indexOf(rankKey(l.unit)) < 0) return false;
  if (rule.any.length && !rule.any.some(f => f(d))) return false;
  if (rule.also.length && !rule.also.some(f => f(d))) return false;
  if (rule.not.some(f => f(d))) return false;
  return true;
}
function vndTxt(n) { return Math.round(n).toLocaleString('vi-VN') + ' ₫'; }
function curTxt(n, cur) { return cur === 'USD' ? n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' US$' : vndTxt(n); }
function shortAmt(n, cur) { return cur === 'USD' ? Math.round(n) + '$' : n >= 1e9 ? +(n / 1e9).toFixed(1) + ' tỷ' : n >= 1e6 ? +(n / 1e6).toFixed(2) + ' tr' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n)); }
function lineAmt(l, cur) { return cur === 'USD' ? (l.usd || (l.cur === 'USD' ? l.approved : 0)) : (l.cur === 'VND' ? l.approved : 0); }
function checkRules(g) {
  const out = [], rank = rankOf(g);
  RULES.forEach(rule => {
    const C = rule.cur, lines = g.lines.filter(l => lineAmt(l, C) > 0 && ruleHits(rule, l, rank));
    if (!lines.length) return;
    const pct = v => ' (vượt ' + Math.round(100 * (v - rule.limit) / rule.limit) + '%)', who = rule.ranks.length ? ' · ' + rank : '';
    if (rule.scope === 'doc') {
      const tot = lines.reduce((s, l) => s + lineAmt(l, C), 0);
      if (tot > rule.limit) out.push({ block: rule.block, row: 0, short: rule.name + ' > ' + shortAmt(rule.limit, C),
        text: rule.name + who + ': tổng ' + curTxt(tot, C) + ', định mức ' + curTxt(rule.limit, C) + pct(tot) });
      return;
    }
    lines.forEach(l => {
      const q = money(l.qty), per = rule.scope === 'line' ? '' : '/' + (l.unit || 'đv'), a = lineAmt(l, C);
      const v = rule.scope === 'line' ? a : (q > 0 ? a / q : a);   // USD: chừa 2% cho chênh lệch tỷ giá khi quy đổi
      if (v > rule.limit * (C === 'USD' ? 1.02 : 1.0001)) out.push({ block: rule.block, row: l.row, short: rule.name + ' ' + shortAmt(v, C) + per,
        text: 'Dòng ' + l.row + ' · ' + rule.name + who + ': ' + curTxt(v, C) + per + ', định mức ' + curTxt(rule.limit, C) + per + pct(v) });
    });
  });
  return out;
}
function rulesReq() { const r = CFG.rules; return { action: 'read', backend: r.backend, range: q(r.tab) + '!A2:L300' }; }
function ranksReq() { const r = CFG.rules; return { action: 'read', backend: r.backend, range: q(r.rankTab) + '!A2:C300' }; }
const rowsOf = (v, n) => (v || []).map(r => { r = r.slice(0, n).map(x => String(x == null ? '' : x)); while (r.length < n) r.push(''); return r; }).filter(r => r.some(Boolean));
async function getRules() {                       // cho màn hình sửa định mức
  const res = await gw('batch', { requests: [rulesReq(), ranksReq(), { action: 'backends' }] });
  if (!res[0].ok) throw new Error(res[0].error);
  if (res[2].ok) BACKENDS = res[2].data;
  RULES = parseRules(res[0].data); RANKS = res[1].ok ? parseRanks(res[1].data) : {};
  return { rows: rowsOf(res[0].data, 12), ranks: res[1].ok ? rowsOf(res[1].data, 3) : null, rankError: res[1].ok ? '' : res[1].error, sheet: rulesSheetLink() };
}
function rulesSheetLink() { const b = BACKENDS.find(x => x.key === CFG.rules.backend); return b && b.spreadsheetId ? 'https://docs.google.com/spreadsheets/d/' + b.spreadsheetId + '/edit' : ''; }
function padRows(rows, old, w) { const n = Math.max(rows.length, old || 0, 1), v = []; for (let i = 0; i < n; i++) v.push(rows[i] || new Array(w).fill('')); return v; }
async function saveRules(rows, oldCount, ranks, oldRanks) {
  rows = rows.map(r => r.slice(0, 12).map((x, i) => i === 7 ? (money(x) || '') : String(x == null ? '' : x).trim())).filter(r => r[0]);
  const bad = rows.find(r => !r[7]);
  if (bad) throw new Error('Định mức "' + bad[0] + '" chưa có Hạn mức.');
  const R = CFG.rules, v = padRows(rows, oldCount, 12), reqs = [{ action: 'put', backend: R.backend, range: q(R.tab) + '!A2:L' + (v.length + 1), values: v }];
  if (ranks) {
    ranks = ranks.map(r => r.slice(0, 3).map(x => String(x == null ? '' : x).trim())).filter(r => r[0] || r[1]);
    const w = padRows(ranks, oldRanks, 3);
    reqs.push({ action: 'put', backend: R.backend, range: q(R.rankTab) + '!A2:C' + (w.length + 1), values: w });
  }
  const res = await gw('batch', { requests: reqs });
  res.forEach((r, i) => { if (!r.ok) throw new Error((i ? 'Chức danh: ' : 'Định mức: ') + r.error); });
  RULES = parseRules(rows); if (ranks) RANKS = parseRanks(ranks);
  return rows.length;
}
// ---------------- RÀ SOÁT TRƯỚC KHI DUYỆT (chi phí) ----------------
// Chạy sau khi tải danh sách: đọc lịch sử đã duyệt của các file có đề xuất chờ + các chuyến công tác đã duyệt,
// rồi chấm từng đề xuất. Mỗi điểm kiểm tra: lv 'high' (rủi ro cao) · 'mid' (cần xem) · 'info' (tham khảo) · 'ok'.
const DEFAULT_CLASSES = [
  ['vé máy bay; ve may bay; máy bay; may bay; flight', '41/', 'Vé máy bay'],
  ['khách sạn; khach san; hotel', '39/; 29/', 'Khách sạn công tác (39) hoặc sự kiện (29)'],
  ['công tác phí; cong tac phi; per diem', '39/', 'Công tác phí'],
  ['taxi; grab; vận chuyển; van chuyen', '60/', 'Đi lại / vận chuyển'],
  ['khám sức khỏe; khám sức khoẻ; kham suc khoe; đồng phục; dong phuc; laptop; máy tính', '56/', 'Thiết bị, đồng phục, khám sức khoẻ'],
  ['booth; gian hàng; gian hang', '29/', 'Gian hàng sự kiện']
];
let CLASSES = [];
function classReq() { const r = CFG.rules; return { action: 'read', backend: r.backend, range: q(r.classTab) + '!A2:C200' }; }
function parseClasses(v) {
  const out = (v || []).map(r => ({ kws: splitList(r[0]).map(kwRe), codes: splitList(r[1]).map(x => x.toLowerCase()), note: String(r[2] || '').trim() }))
    .filter(c => c.kws.length && c.codes.length);
  return out.length ? out : (v === DEFAULT_CLASSES ? [] : parseClasses(DEFAULT_CLASSES));
}
const STOP = new Set('chi phi cong tac lan thang cho va the cua tien thanh toan bo sung mua do ngay nam'.split(' '));
function toks(s) { return new Set(fold(s).toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length > 1 && !STOP.has(t) && !/^\d{1,2}$/.test(t))); }
function simil(a, b) { const A = toks(a), B = toks(b); if (!A.size || !B.size) return 0; let n = 0; A.forEach(t => { if (B.has(t)) n++; }); return n / (A.size + B.size - n); }
function monthsIn(s) { const m = fold(s).toLowerCase().match(/thang\s*0?(\d{1,2})(?!\d)/g) || []; return m.map(x => +x.replace(/\D/g, '')).filter(n => n >= 1 && n <= 12).sort().join(','); }
function near(d0, y) { return d0 ? d0.getFullYear() + (y || 0) : new Date().getFullYear(); }
// Khoảng ngày ghi trong nội dung: "11-14/6", "24/4-28/4", "21-23.09.25", "13-14/11/2026", "20251005-1009", "9-11.09 & 26-28.09"
function tripRanges(desc, ref) {
  const t = String(desc || ''), out = [];
  const mk = (y, m, d) => { const x = new Date(y, m - 1, d); return x.getMonth() === m - 1 ? x : null; };
  const yr = (y, m) => { if (y) return y < 100 ? 2000 + y : y; const r = ref || new Date(); let c = r.getFullYear(); const x = new Date(c, m - 1, 15);
    if (x - r > 200 * 864e5) c--; else if (r - x > 200 * 864e5) c++; return c; };
  let m;
  const R2 = /(20\d{2})(\d{2})(\d{2})\s*-\s*(\d{2})(\d{2})(?!\d)/g;
  while ((m = R2.exec(t))) { const a = mk(+m[1], +m[2], +m[3]), b = mk(+m[1], +m[4], +m[5]); if (a && b && b >= a) out.push([a, b]); }
  const R1 = /(?<![\d\/.])(\d{1,2})(?:[\/.](\d{1,2}))?\s*-\s*(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?(?![\d\/])/g;
  while ((m = R1.exec(t))) {
    const m2 = +m[4], m1 = m[2] ? +m[2] : m2, y = yr(m[5] ? +m[5] : 0, m2);
    const a = mk(m1 > m2 ? y - 1 : y, m1, +m[1]), b = mk(y, m2, +m[3]);
    if (a && b && b >= a && (b - a) < 40 * 864e5) out.push([a, b]);
  }
  return out;
}
const dayN = r => Math.round((r[1] - r[0]) / 864e5) + 1;
const fmtD = d => ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2);
const isDayUnit = u => /^(ngay|day|days)$/.test(rankKey(u)), isNightUnit = u => /^(dem|night|nights)$/.test(rankKey(u));
function parseAnyDate(s) { // dd/mm/yyyy; trả { d, bad } — bad = có chữ nhưng không phải ngày hợp lệ
  s = String(s || '').trim(); if (!s) return {};
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!m) return { bad: true };
  const d = new Date(+m[3], m[2] - 1, +m[1]); return d.getMonth() === m[2] - 1 ? { d } : { bad: true };
}
function ymOf(s) { s = String(s || ''); let m = s.match(/^(\d{4})(\d{2})$/); if (m) return +m[1] * 12 + (+m[2] - 1); m = s.match(/^(\d{1,2})\/(\d{4})$/); return m ? +m[2] * 12 + (+m[1] - 1) : null; }
function histLines(backend, list) {
  const G = expenseGroups(backend, list || []), out = [];
  G.order.forEach(doc => { const g = G.map[doc], d = parseDMY(g.date);
    g.lines.forEach(l => out.push({ doc, pic: g.pic, date: d, desc: l.desc, amt: l.approved, cur: l.cur, qty: l.qty, unit: l.unit, code: codeOf(l.expType), backend, row: l.row })); });
  return out;
}
function tripList(rows) {
  const c = CFG.trip.col;
  return (rows || []).map(x => ({ no: cell(x.v, c.NO), pic: cell(x.v, c.PIC), co: cell(x.v, c.CO), dest: cell(x.v, c.DEST), status: cell(x.v, c.STATUS), row: x._row,
    a: parseDMY(cell(x.v, c.START)), b: parseDMY(cell(x.v, c.FINISH)) })).filter(t => t.a && t.b);
}
const DEST_ALIAS = [['hcm', 'ho chi minh', 'sai gon', 'saigon', 'tp hcm', 'tphcm', 'sgn'], ['da nang', 'danang', 'dad'], ['ha noi', 'hanoi', 'hn'],
  ['hai phong'], ['can tho'], ['nha trang', 'khanh hoa'], ['vung tau'], ['binh dinh', 'quy nhon'], ['hue'], ['vinh', 'nghe an'], ['ninh binh'], ['daklak', 'dak lak', 'buon ma thuot'],
  ['ba vi'], ['quang ninh', 'ha long'], ['binh phuoc'], ['japan', 'nhat', 'nhat ban', 'tokyo', 'osaka', 'tochigi'], ['thailand', 'thai lan', 'bangkok', 'bk'],
  ['malaysia', 'kuala lumpur'], ['singapore'], ['korea', 'han quoc', 'seoul'], ['china', 'trung quoc'], ['cambodia', 'campuchia', 'phnom penh'], ['copenhagen', 'denmark', 'dan mach']];
function destKeys(t) { const f = ' ' + fold(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' '; return DEST_ALIAS.filter(a => a.some(k => f.indexOf(' ' + k + ' ') >= 0)).map(a => a[0]); }
function samePerson(a, b) { a = rankKey(a); b = rankKey(b); return !!a && !!b && (a === b || a.split(' ').pop() === b.split(' ').pop() && (a.includes(' ') === b.includes(' '))); }
function money0(n, cur) { return cur === 'VND' || !cur ? vndTxt(n) : n.toLocaleString('en-US') + ' ' + cur; }

// ---------------- KHOẢN TƯƠNG TỰ TRONG LỊCH SỬ (tham khảo) ----------------
// Nhóm nội dung theo THỨ TỰ ƯU TIÊN: dòng thuộc nhóm đầu tiên khớp (vd "Ăn tối - KOL Dr. Dũng" là Ăn uống, không phải Phí KOL).
const REF_GROUPS = [
  ['Tạm ứng', 'tạm ứng; tam ung; advance'],
  ['Vé máy bay', 'vé máy bay; ve may bay; vmb; flight; máy bay; may bay'],
  ['Khách sạn', 'khách sạn; khach san; hotel; tiền phòng; tien phong; phòng nghỉ'],
  ['Công tác phí', 'công tác phí; cong tac phi; travel allowance; per diem'],
  ['Đi lại / vận chuyển', 'taxi; grab; di chuyển; di chuyen; xe; vận chuyển; van chuyen; chuyển hàng; ship'],
  ['Ăn uống / tiếp khách', 'tiếp khách; tiep khach; ăn tối; ăn trưa; ăn uống; an toi; an trua; an uong; teabreak; tea break; dinner; lunch'],
  ['Hoa', 'hoa; flower'],
  ['Quà tặng', 'quà; qua tet; quà tết; gift; trung thu'],
  ['Phí KOL / báo cáo viên', 'kol; báo cáo viên; chi phí báo cáo; phí báo cáo; bao cao; báo cáo; speaker; diễn giả; giảng viên; giang vien'],
  ['Chụp ảnh / media', 'chụp ảnh; chup anh; media; quay; video; photo'],
  ['In ấn / POSM', 'in ấn; in an; standee; catalogue; catalouge; catalog; posm; flyer; thư mời'],
  ['Gian hàng / booth', 'booth; gian hàng; gian hang; triển lãm; trien lam'],
  ['Quảng cáo online', 'quảng cáo; quang cao; ads; agency; adplus'],
  ['Phần mềm', 'phần mềm; phan mem; software; workspace; adobe; capcut; pancake; ladipage; tên miền; ten mien'],
  ['Hàng thực hành / vật tư', 'thực hành; thuc hanh; máy nén; may nen; dao mổ; cọ vẽ'],
  ['Khám sức khoẻ / đồng phục / thiết bị', 'khám sức khỏe; khám sức khoẻ; kham suc khoe; đồng phục; dong phuc; laptop; máy tính; may tinh'],
  ['Sự kiện / hội nghị', 'phí tham dự; hội nghị; hoi nghi; conference; workshop; sự kiện; su kien; lớp; event']
].map(g => ({ name: g[0], kws: splitList(g[1]).map(kwRe) }));
function groupOf(desc) { const g = REF_GROUPS.find(x => x.kws.some(f => f(desc))); return g ? g.name : ''; }
function codeOf(t) { const m = String(t || '').match(/^(\d+)\//); return m ? m[1] : ''; }
function shortM(n) { return n >= 1e9 ? +(n / 1e9).toFixed(2) + ' tỷ' : n >= 1e6 ? +(n / 1e6).toFixed(1) + ' tr' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n)); }
function refsFor(l, x, H, d0) {
  if (l.cur !== 'VND' || !(l.approved > 0)) return null;
  const grp = groupOf(l.desc), code = codeOf(l.expType);
  const C = H.filter(h => h.cur === 'VND' && h.amt > 0 && h.doc !== x.no && h.date && (d0 - h.date) / 864e5 <= 400 && (d0 - h.date) / 864e5 >= -30).map(h => {
    const sim = simil(l.desc, h.desc), same = grp && groupOf(h.desc) === grp;
    return { h, same, sim, score: (same ? 1 : 0) + sim + (code && h.code === code ? 0.2 : 0) };
  }).filter(c => grp ? c.same : c.sim >= 0.4);
  if (!C.length) return { row: l.row, desc: l.desc, amt: l.approved, group: grp, n: 0, items: [] };
  const amts = C.map(c => c.h.amt).sort((a, b) => a - b), n = amts.length;
  const med = n % 2 ? amts[(n - 1) / 2] : (amts[n / 2 - 1] + amts[n / 2]) / 2, below = amts.filter(a => a < l.approved).length;
  const pos = n < 3 ? '' : l.approved > amts[n - 1] ? 'cao nhất so với ' + n + ' lần trước' : l.approved < amts[0] ? 'thấp nhất so với ' + n + ' lần trước'
    : below / n >= 0.8 ? 'thuộc nhóm cao (cao hơn ' + Math.round(100 * below / n) + '% các lần trước)' : below / n <= 0.2 ? 'thuộc nhóm thấp' : 'trong khoảng thường gặp';
  const items = C.sort((a, b) => b.score - a.score || b.h.date - a.h.date).slice(0, 5).map(c => ({ date: fmtD(c.h.date) + '/' + String(c.h.date.getFullYear()).slice(2),
    pic: c.h.pic, doc: c.h.doc, desc: c.h.desc, amt: c.h.amt, qty: (c.h.qty + ' ' + c.h.unit).trim(), file: c.h.backend }));
  return { row: l.row, desc: l.desc, amt: l.approved, group: grp, n, min: amts[0], med, max: amts[n - 1], pos, items };
}
// ---------- ĐỐI TÁC HỢP TÁC (file 202603 KOL - PARTNER COOPERATION EXPENSE + tab "Doi tac" của Sheet định mức) ----------
let PARTNERS = [];
function pkey(s) { return fold(s).toLowerCase().replace(/\s+/g, ' ').trim(); }
function parsePartners(rows, keys) {
  const K = {}; (keys || []).forEach(k => { K[pkey(k[0])] = k; });
  return (rows || []).map(r => {
    const name = String(r[0] || '').trim(), k = K[pkey(name)] || [];
    const docs = []; String(r[2] || '').replace(/D\s*R\.?\s*([A-Za-zÀ-ỹĐđ]+(?:[ \t]+(?![Dd][Rr]\b)[A-ZÀ-ỸĐ][A-Za-zÀ-ỹĐđ]*)?)/gu, (m, n) => { docs.push(n.trim()); return m; });
    return { name: name.replace(/\s*\n\s*/g, ' · '), fee: String(r[1] || '').trim(), events: String(r[2] || '').trim(), invoice: /true/i.test(r[3]) ? true : /false/i.test(r[3]) ? false : null,
      contact: String(r[5] || '').trim().split('\n')[0], kws: splitList(k[1]).map(kwRe), max: money(k[2]), unit: String(k[3] || '').trim(), note: String(k[4] || '').trim(),
      doctors: docs, docRe: docs.map(n => new RegExp('(?:^|[^\\p{L}])(?:dr|bs|bsy|bác sĩ|bac si|ts)\\.?\\s*(?:[\\p{L}]+\\s+){0,3}?' + escRe(fold(n).toLowerCase()) + '(?![\\p{L}])', 'iu')) };
  }).filter(p => p.name);
}
function partnerChecks(v, add) {
  if (!PARTNERS.length) return;
  const seen = {};
  v.lines.forEach(l => {
    const d = l.desc || '', fd = fold(d).toLowerCase(), amt = l.cur === 'VND' ? l.approved : 0;
    PARTNERS.forEach(p => {
      const grp = groupOf(d), evt = !grp || grp === 'Phí KOL / báo cáo viên' || grp === 'Sự kiện / hội nghị';
      const byName = p.kws.some(f => f(d)), doc = byName || !evt ? -1 : p.docRe.findIndex(re => re.test(fd));
      if (!byName && doc < 0) return;
      const k = p.name + (byName ? '' : '|dr'); if (seen[k]) return; seen[k] = 1;
      const inv = p.invoice === false ? ' · ⚠ KHÔNG xuất hoá đơn' : p.invoice ? ' · có hoá đơn' : '';
      if (byName) {
        if (p.max && amt > p.max * 1.0001) add('mid', 'Vượt mức hợp tác đã thoả thuận', 'Dòng ' + l.row + ': ' + vndTxt(amt) + ' cho ' + p.name + ' — thoả thuận tối đa ' + vndTxt(p.max) + (p.unit ? '/' + p.unit : '') + ' (' + p.fee.replace(/\n+/g, '; ') + ').');
        if (p.invoice === false) add('mid', 'Đối tác không xuất hoá đơn', p.name + ': cần chứng từ thay thế (hợp đồng, thư phúc đáp, phiếu thu / xác nhận chuyển khoản) để kế toán ghi nhận.');
        add('info', 'Chi phí hợp tác đối tác', p.name + ' — quy định: ' + p.fee.replace(/\n+/g, '; ') + inv + (p.contact ? ' · liên hệ: ' + p.contact : '') + '.');
      } else {
        add('info', 'Bác sĩ thường hợp tác qua đối tác', 'Dòng ' + l.row + ' nhắc tới Dr. ' + p.doctors[doc] + ' — theo bảng hợp tác, sự kiện của bác sĩ này đi qua ' + p.name + ' (' + p.fee.replace(/\n+/g, '; ') + inv + '). Kiểm tra khoản chi đúng hình thức hợp tác.');
      }
    });
  });
}
function reviewItem(x, H, trips, pendAll) {
  const v = x.rv; if (!v) return null;
  const C = [], add = (lv, t, d) => C.push({ lv, t, d: d || '' });
  const d0 = parseDMY(v.date) || new Date(), recent = x.lines;
  // 1. Định mức
  if (x.over && x.over.length) x.over.forEach(o => add(x.overLevel === 'block' ? 'high' : 'mid', 'Vượt định mức chi phí', o));
  else add('ok', 'Định mức chi phí', RULES.length ? 'Không dòng nào vượt định mức (chỉ so dòng tính theo ngày/đêm).' : 'Chưa có bảng định mức.');
  // 2. Số ngày ghi trong nội dung ↔ số lượng
  let dayIssue = false, anyRange = false;
  v.lines.forEach(l => {
    const R = tripRanges(l.desc, d0); if (!R.length) return; anyRange = true;
    const days = R.reduce((s, r) => s + dayN(r), 0), q = money(l.qty), span = R.map(r => fmtD(r[0]) + '–' + fmtD(r[1])).join(', ');
    if (isDayUnit(l.unit) && q > days) { dayIssue = true; add('high', 'Khai số ngày nhiều hơn lịch trình', 'Dòng ' + l.row + ': khai ' + q + ' ' + l.unit + ' nhưng chuyến ' + span + ' chỉ có ' + days + ' ngày.'); }
    if (isNightUnit(l.unit) && q > days - R.length) { dayIssue = true; add('high', 'Khai số đêm nhiều hơn lịch trình', 'Dòng ' + l.row + ': khai ' + q + ' đêm nhưng chuyến ' + span + ' chỉ có ' + (days - R.length) + ' đêm.'); }
  });
  if (!dayIssue) add('ok', 'Số ngày / số đêm', anyRange ? 'Khớp với ngày ghi trong nội dung.' : 'Nội dung không ghi ngày đi – không đối chiếu được.');
  // 3. Phép tính: SL × đơn giá = thành tiền; HOD sửa số tiền
  let calc = false;
  v.lines.forEach(l => {
    const q = money(l.qty), p = money(l.estPrice);
    if (q > 0 && p > 0 && l.est > 0 && Math.abs(q * p - l.est) > Math.max(1, l.est * 0.01)) { calc = true;
      add('mid', 'Thành tiền không khớp SL × đơn giá', 'Dòng ' + l.row + ': ' + q + ' × ' + money0(p, l.cur) + ' = ' + money0(q * p, l.cur) + ' nhưng ghi ' + money0(l.est, l.cur) + '.'); }
    if (l.est > 0 && l.approved > 0 && Math.abs(l.approved - l.est) > 1) add('info', 'HOD đã sửa số tiền', 'Dòng ' + l.row + ': đề xuất ' + money0(l.est, l.cur) + ' → HOD duyệt ' + money0(l.approved, l.cur) + '.');
  });
  if (!calc) add('ok', 'Phép tính', 'Số lượng × đơn giá khớp thành tiền.');
  // 4. Trùng lặp — chỉ báo khi thật sự giống: cùng số tiền VÀ (cùng người / nội dung gần như y hệt / số tiền lẻ hiếm gặp),
  //    không khác nơi đến, không khác ngày đi, không khác "tháng N". Mức chuẩn (vd công tác phí 3 × 380.000) trùng nhau là bình thường.
  let dup = false;
  v.lines.forEach(l => {
    if (l.cur !== 'VND' || l.approved < 1e6) return;
    const odd = l.approved % 1000 !== 0, lr = tripRanges(l.desc, d0), ld = destKeys(l.desc), lm = monthsIn(l.desc), std = groupOf(l.desc) === 'Công tác phí';
    const M = H.concat(pendAll).filter(h => {
      if (h.doc === x.no || h.cur !== 'VND' || Math.abs(h.amt - l.approved) > 1) return false;
      const days = h.date ? Math.abs(d0 - h.date) / 864e5 : 999, sameP = samePerson(h.pic || '', v.pic), sim = simil(l.desc, h.desc);
      const hr = tripRanges(h.desc, h.date || d0), hd = destKeys(h.desc), hm = monthsIn(h.desc);
      if (lr.length && hr.length && !lr.some(a => hr.some(b => a[0] <= b[1] && b[0] <= a[1]))) return false;   // khác ngày đi
      if (ld.length && hd.length && !ld.some(k => hd.indexOf(k) >= 0)) return false;                           // khác nơi đến
      if (lm && hm && lm !== hm) return false;                                                                // khác "tháng N"
      if (std) return sameP && lr.length && hr.length;          // công tác phí: chỉ trùng khi cùng người & trùng ngày đi
      h._sim = sim;
      return (sim >= 0.8 && days <= 60) || (odd && days <= 120 && (sameP || sim >= 0.3)) || (sameP && sim >= 0.5 && days <= 45);
    }).sort((a, b) => b._sim - a._sim);
    if (!M.length) return;
    dup = true; const h = M[0];
    add('high', 'Có thể trùng với khoản khác', 'Dòng ' + l.row + ' (' + money0(l.approved, l.cur) + ') giống ' + (h.pending ? 'đề xuất đang chờ ' : 'khoản đã duyệt ') + h.doc
      + (h.date ? ' ngày ' + fmtD(h.date) + '/' + h.date.getFullYear() : '') + ': "' + h.desc + '"' + (M.length > 1 ? ' (và ' + (M.length - 1) + ' khoản khác)' : '') + '.');
  });
  if (!dup) add('ok', 'Trùng lặp', '');
  // 5. Khoản tương tự trong lịch sử (mọi file chi phí) → tham khảo + cảnh báo khi cao bất thường
  const refs = v.lines.filter(l => l.cur === 'VND' && l.approved >= 3e5).sort((a, b) => b.approved - a.approved).slice(0, 4)
    .map(l => refsFor(l, x, H, d0)).filter(Boolean);
  refs.forEach(r => { if (r.n >= 3 && r.amt > r.max && r.amt > r.med * 1.3 && r.amt - r.med >= 2e6 && (r.flag = true))
    add('mid', 'Cao hơn các khoản tương tự', 'Dòng ' + r.row + (r.group ? ' (' + r.group + ')' : '') + ': ' + vndTxt(r.amt) + ' — cao nhất so với ' + r.n + ' lần trước (trung vị ' + vndTxt(r.med) + ', cao nhất trước đây ' + vndTxt(r.max) + ').'); });
  // 6. Phân loại chi phí (cột O) ↔ nội dung
  let cls = false;
  v.lines.forEach(l => {
    const M = CLASSES.filter(c => c.kws.some(f => f(l.desc))); if (!M.length) return;
    const t = String(l.expType || '').toLowerCase();
    if (!M.some(c => c.codes.some(code => t.indexOf(code) === 0))) { cls = true;
      add('mid', 'Có thể phân loại sai', 'Dòng ' + l.row + ' "' + l.desc + '" đang gắn ' + (l.expType || '(trống)') + ', thường phải là ' + M.map(c => c.codes.join(' / ') + (c.note ? ' (' + c.note + ')' : '')).join(' hoặc ') + '.'); }
  });
  if (!cls) add('ok', 'Phân loại chi phí', 'Loại chi phí khớp nội dung.');
  // 7. Ngày tháng
  let dt = false;
  const rq = {}; v.lines.forEach(l => { if (l.reqDate) rq[l.reqDate] = 1; });
  Object.keys(rq).forEach(s => { const p = parseAnyDate(s);
    if (p.bad) { dt = true; add('mid', 'Ngày cần không hợp lệ', '"' + s + '" không phải ngày dd/mm/yyyy (có thể nhập ngược tháng/ngày).'); }
    else if (p.d && (d0 - p.d) / 864e5 > 20) { dt = true; add('mid', 'Ngày cần trước ngày đề xuất', 'Ngày cần ' + s + ' sớm hơn ngày đề xuất ' + v.date + ' — có thể là chi phí đã phát sinh (đề xuất sau) hoặc nhập nhầm.'); } });
  const ym0 = d0.getFullYear() * 12 + d0.getMonth(), ymR = ymOf(v.recMonth);
  if (ymR !== null && ym0 - ymR >= 2) { dt = true; add('mid', 'Ghi nhận chi phí vào kỳ cũ', 'Tháng ghi nhận ' + v.recMonth + ' cách ngày đề xuất ' + (ym0 - ymR) + ' tháng.'); }
  if (!dt) add('ok', 'Ngày tháng', 'Ngày cần và tháng ghi nhận hợp lý.');
  // 8. Chi phí công tác → BẮT BUỘC có chuyến công tác ĐÃ DUYỆT trên file Business trip
  const tripLines = v.lines.filter(l => !/tam ung|advance/.test(fold(l.desc).toLowerCase()) && (/travel/i.test(v.type) || /^(39|41)$/.test(codeOf(l.expType))
    || /cong tac|business trip|travel allowance|per diem/.test(fold(l.desc).toLowerCase())));
  if (tripLines.length) {
    if (!trips) add('high', 'Chưa kiểm tra được chuyến công tác', 'Không đọc được file Business trip — cần tự kiểm tra chuyến đã được duyệt chưa.');
    else {
      const who = t => samePerson(t.pic, v.pic) || splitList(t.co.replace(/,/g, ';')).some(n => samePerson(n, v.pic));
      const st = t => /^approved/i.test(t.status) ? 'ok' : /^rejected/i.test(t.status) ? 'rej' : 'wait';
      const label = t => 'chuyến số ' + t.no + ' ' + t.dest + ' ' + fmtD(t.a) + '–' + fmtD(t.b) + '/' + t.b.getFullYear() + (samePerson(t.pic, v.pic) ? '' : ' (đi cùng ' + t.pic + ')');
      const seenT = {};
      tripLines.forEach(l => {
        const R = tripRanges(l.desc, d0), dk = destKeys(l.desc);
        let T = [];
        if (R.length) R.forEach(r => trips.forEach(t => { if (who(t) && t.a <= new Date(+r[1] + 864e5) && t.b >= new Date(+r[0] - 864e5)) T.push(t); }));
        else {   // không ghi ngày → tìm theo nơi đến + khoảng thời gian quanh ngày đề xuất / ngày cần
          const ref = [d0].concat(l.reqDate && parseAnyDate(l.reqDate).d ? [parseAnyDate(l.reqDate).d] : []);
          T = trips.filter(t => who(t) && ref.some(d => Math.abs(d - t.a) / 864e5 <= 60) && (!dk.length || dk.some(k => destKeys(t.dest).indexOf(k) >= 0)));
        }
        const key = T.map(t => t.no).join(',') || 'none:' + (R.length ? R.map(r => +r[0]).join() : dk.join());
        if (seenT[key]) return; seenT[key] = 1;
        const where = 'Dòng ' + l.row + ' "' + l.desc + '"';
        if (!T.length) add('high', 'Không thấy chuyến công tác được duyệt', where + ': ' + v.pic + ' không có chuyến công tác nào trên file Business trip'
          + (R.length ? ' trùng ngày ' + R.map(r => fmtD(r[0]) + '–' + fmtD(r[1])).join(', ') : dk.length ? ' tới ' + dk.join('/') + ' trong khoảng ±60 ngày' : ' quanh thời gian này (nội dung không ghi ngày, nơi đến)') + '.');
        else if (T.some(t => st(t) === 'ok')) add('ok', 'Chuyến công tác đã được duyệt', where + ': ' + label(T.find(t => st(t) === 'ok')) + (R.length ? '' : ' (khớp theo nơi đến & thời gian — nên xem lại)') + '.');
        else if (T.some(t => st(t) === 'rej')) add('high', 'Chuyến công tác đã bị TỪ CHỐI', where + ': ' + label(T.find(t => st(t) === 'rej')) + ' có trạng thái "' + T.find(t => st(t) === 'rej').status + '".');
        else add('high', 'Chuyến công tác CHƯA được duyệt', where + ': ' + label(T[0]) + ' đang ở trạng thái "' + (T[0].status || 'trống') + '" — nên duyệt chuyến công tác trước.');
      });
    }
  }
  // 9. Tạm ứng
  v.lines.forEach(l => {
    if (!/tạm ứng|tam ung|advance/i.test(fold(l.desc).toLowerCase() + ' ' + l.desc.toLowerCase())) return;
    const P = H.filter(h => /tam ung|advance/.test(fold(h.desc).toLowerCase()) && h.date && (d0 - h.date) / 864e5 <= 95);
    add('mid', 'Khoản tạm ứng', 'Dòng ' + l.row + ' là tạm ứng ' + money0(l.approved, l.cur) + '. Kiểm tra đã quyết toán các khoản tạm ứng trước chưa'
      + (P.length ? ': trong 3 tháng qua đã tạm ứng ' + P.length + ' lần, tổng ' + vndTxt(P.reduce((s, h) => s + h.amt, 0)) + ' (' + P.map(h => h.doc).join(', ') + ').' : '.'));
  });
  partnerChecks(v, add);
  const lv = C.some(c => c.lv === 'high') ? 'high' : C.some(c => c.lv === 'mid') ? 'mid' : 'low';
  return { lv, refs: refs.filter(r => r.flag).map(r => Object.assign(r, { items: r.items.slice(0, 3) })), checks: C.sort((a, b) => ({ high: 0, mid: 1, info: 2, ok: 3 }[a.lv] - { high: 0, mid: 1, info: 2, ok: 3 }[b.lv])) };
}
async function reviewInbox(data, force) {
  const P = data.pending.filter(x => x.source === 'expense' && x.rv); if (!P.length) return data;
  const c = CFG.expense.col, t = CFG.trip, s = CFG.expense;
  // lịch sử đã duyệt của TẤT CẢ file chi phí (chỉ lấy tới cột AK cho nhẹ) — để tìm khoản tương tự & trùng lặp giữa các file
  const backends = Array.from(new Set(expenseKeys().concat(P.map(x => x.backend))));
  const reqs = backends.map(b => ({ action: 'find', backend: b, tab: s.tab, firstRow: s.first, lastCol: 'AK', nonEmpty: [c.DOCNO],
    sets: [{ name: 'hist', col: c.DIR, values: ['approved'], last: 400 }] }))
    .concat([{ action: 'find', backend: t.backend, tab: t.tab, firstRow: t.first, lastCol: t.last, nonEmpty: [t.col.NO, t.col.PIC],
      sets: [{ name: 'all', col: t.col.NO, prefix: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], last: 500 }] }]);
  // lịch sử đã duyệt + chuyến công tác: dùng lại trong 10 phút (sau khi duyệt / Làm mới thì đọc lại)
  const ck = backends.join(','), C = !force && REVIEW_C && REVIEW_C.k === ck && Date.now() - REVIEW_C.at < 10 * 60 * 1000 ? REVIEW_C : null;
  let HA = [], trips = null;
  if (C) { HA = C.HA; trips = C.trips; }
  else {
    const refsP = gw('xRefs').then(r => { PARTNERS = parsePartners(r.partners, r.partnerKeys); }).catch(() => {});
    const res = await gwAll(reqs);
    await refsP;
    backends.forEach((b, i) => { if (res[i].ok) HA = HA.concat(histLines(b, res[i].data.sets.hist)); });
    const tr = res[backends.length]; trips = tr.ok ? tripList(tr.data.sets.all) : null;
    if (res.every(r => r.ok)) REVIEW_C = { k: ck, at: Date.now(), HA, trips };
  }
  const pendAll = [];
  P.forEach(x => x.rv.lines.forEach(l => pendAll.push({ doc: x.no, pending: true, date: parseDMY(x.rv.date), desc: l.desc, amt: l.approved, cur: l.cur })));
  P.forEach(x => { try { x.review = reviewItem(x, HA, trips, pendAll); } catch (e) { x.review = { lv: 'low', checks: [{ lv: 'info', t: 'Không rà soát được', d: e.message }] }; } });
  data.reviewedAt = Date.now();
  try { localStorage.setItem('mmh_inbox', JSON.stringify(Object.assign({ at: Date.now() }, data))); } catch (e) {}
  return data;
}
function expenseRead(backend, f, info) {
  info = Object.assign({}, info, { gid: f.gid });
  const P = expenseGroups(backend, f.sets.pending), R = expenseGroups(backend, f.sets.recent);
  return { pending: P.order.map(d => expenseItem(P.map[d], info)), recent: R.order.slice(-10).reverse().map(d => expenseItem(R.map[d], info)) };
}
function expenseMoneyEN(n, cur) { return Math.round(n).toLocaleString('en-US') + ' ' + (cur === 'THB' ? 'BAHT' : cur); }
function expenseMoneyFmt(n, cur) {
  if (cur === 'VND') return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', minimumFractionDigits: 0 }).format(n);
  if (cur === 'THB' || cur === 'BAHT') return new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(n);
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}
function expenseTotalFmt(lines, field) { const t = curTotals(lines, field); const p = Object.keys(t).filter(k => t[k] > 0).map(k => expenseMoneyFmt(t[k], k)); return p.length ? p.join(' + ') : expenseMoneyFmt(0, 'USD'); }
const EXP_TD = 'border:1px solid #d0d0d0; padding:6px;';
const EXP_TH = 'border:1px solid #d0d0d0; padding:8px; background-color:#f0f0f0; text-align:center; font-family:Calibri, sans-serif; font-size:11pt; font-weight:700;';
function expenseHead() { return '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta http-equiv="x-apple-disable-message-reformatting"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head><body style="margin:0; padding:0; background:#ffffff;">'; }
let PROFILES = null;
async function expenseProfiles() {
  if (PROFILES) return PROFILES;
  try { PROFILES = await gw('profiles'); } catch (e) { PROFILES = {}; }
  return PROFILES;
}
function sameMail(a, b) { const k = e => String(e || '').toLowerCase().trim().split('@')[0]; return !!k(a) && k(a) === k(b); }
function folderIdOf(v) { const m = String(v || '').match(/folders\/([A-Za-z0-9_-]{20,})/) || String(v || '').match(/^([A-Za-z0-9_-]{20,})$/); return m ? m[1] : ''; }
function v7Mail(head, body, table, after, link) {
  const n = nowVN();
  return '<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body style="margin:0;padding:0;background:#ffffff;"><div style="max-width:960px;margin:0 auto;padding:20px;font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#000000;line-height:1.45;">'
    + '<h2 style="margin:0 0 12px;font-size:14pt;font-weight:700;color:#000;">' + head + '</h2>' + body + table + after
    + '<p style="margin:18px 0 0;"><a href="' + escH(link) + '" style="color:#1a73e8;text-decoration:underline;font-weight:600;">Open Expense Sheet</a></p>'
    + '<p style="margin:22px 0 0;padding-top:10px;border-top:1px solid #e0e0e0;font-size:9pt;color:#666;">Automated notification from Expense Approval System | ' + n.date + ' ' + n.time + '</p></div></body></html>';
}
const V7TD = 'border:1px solid #d0d0d0;padding:6px;';
function v7Table(cols, rows, foot) {
  let h = '<table cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;margin:10px 0;font-size:10.5pt;"><thead><tr>'
    + cols.map(c => '<th style="' + V7TD + 'background:#f2f2f2;text-align:' + (c[1] || 'left') + ';font-weight:700;">' + c[0] + '</th>').join('') + '</tr></thead><tbody>'
    + rows.map(r => '<tr>' + r.map((v, i) => '<td style="' + V7TD + 'text-align:' + (cols[i][1] || 'left') + ';' + (cols[i][1] === 'right' ? 'white-space:nowrap;' : '') + '">' + v + '</td>').join('') + '</tr>').join('') + '</tbody>';
  const pad = cols.length - foot.span - foot.cells.length;
  h += '<tfoot><tr style="background:#f5f5f5;font-weight:700;"><td colspan="' + foot.span + '" style="' + V7TD + 'text-align:right;">' + foot.label + '</td>'
    + foot.cells.map(c => '<td style="' + V7TD + 'text-align:right;white-space:nowrap;">' + c + '</td>').join('') + (pad > 0 ? '<td colspan="' + pad + '" style="' + V7TD + '"></td>' : '') + '</tr></tfoot>';
  return h + '</table>';
}
function v7Amt(n, cur) { return (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: (!cur || cur === 'VND') ? 0 : 2 }) + (cur ? ' ' + cur : ''); }
function v7Tot(lines, f) { const t = curTotals(lines, f); const p = Object.keys(t).filter(k => t[k] > 0).map(k => v7Amt(t[k], k)); return p.length ? p.join(' + ') : '0'; }
function v7Month(k) { k = String(k || ''); return k.length === 6 ? k.slice(0, 4) + '-' + k.slice(4) : k; }
function v7List(title, list) { return '<div style="margin:14px 0 0;"><b>' + title + '</b><ul style="margin:6px 0 0;padding-left:18px;">' + list.map(i => '<li style="margin:3px 0;">' + i + '</li>').join('') + '</ul></div>'; }
// Mẫu email chung (Director duyệt / từ chối) — kiểu tối giản Calibri 11pt như các script chi phí
function expenseMail(g, action, comment, link) {
  const ok = action === 'approve';
  const cols = [['Row', 'center'], ['Description'], ['Qty', 'center'], ['Proposal Month', 'center'], ['Expensed Record Month', 'center'], ['Payment Type'],
    ['Estimate Amount', 'right'], [ok ? 'Approved Amount' : 'HOD Approved Amount', 'right']].concat(ok ? [] : [['Director Comment']]);
  const rows = g.lines.map(l => [l.row, escH(l.desc || 'No description'), escH((l.qty + ' ' + l.unit).trim()), v7Month(l.proposalMonth), v7Month(l.reqMonth),
    escH(l.payType || ''), v7Amt(l.est, l.cur), v7Amt(l.approved, l.cur)].concat(ok ? [] : [escH(comment)]));
  const table = v7Table(cols, rows, { span: 6, label: ok ? 'Total:' : 'Total Rejected:', cells: [v7Tot(g.lines, 'est'), v7Tot(g.lines, 'approved')] });
  const info = '<p><b>Document:</b> ' + escH(g.type) + ' - ' + escH(g.doc) + '<br><b>PIC:</b> ' + escH(g.pic)
    + (g.reqDate ? '<br><b>Required date:</b> ' + escH(g.reqDate) : '') + (g.payType ? '<br><b>Payment type:</b> ' + escH(g.payType) : '')
    + '<br><b>' + (ok ? 'Approved' : 'Reviewed') + ' by Director:</b> ' + escH(Auth.email) + '</p>';
  if (ok) {
    const folder = g.folderUrl ? 'Please upload the required documents for Accounting at: <a href="' + escH(g.folderUrl) + '" style="color:#1a73e8;font-weight:600;">📁 ' + escH(g.doc) + '</a>'
      : 'Please submit the required documents to Accounting';
    return v7Mail('DIRECTOR FINAL APPROVAL', '<p>Dear ' + escH(g.pic) + ',</p><p>Your expense request has been approved by the Director and is ready for processing.</p>' + info, table,
      v7List('Next steps', [folder, 'Update actual purchase info (After Purchase Update) after paying', 'Accounting will verify documents and process payment']), link);
  }
  return v7Mail('EXPENSE REQUEST REJECTED BY DIRECTOR', '<p>Dear ' + escH(g.pic) + ',</p><p>Your expense request has <b>not</b> been approved by the Director. Please review the comment below and update your submission if necessary.</p>'
    + info + '<div style="margin:10px 0;padding:10px 14px;background:#f8f8f8;border-left:4px solid #d32f2f;font-style:italic;">"' + escH(comment) + '"</div>', table,
    v7List('Next steps', ["Review the Director's comment carefully", 'Correct the row(s) in the sheet (rows are unlocked)', 'Re-submit through your HOD for approval']), link);
}
async function expenseDecide(id, action, comment) {
  const s = CFG.expense, c = s.col, i = id.indexOf('|'), backend = id.slice(0, i), doc = id.slice(i + 1);
  const info = (BACKENDS.find(b => b.key === backend) || { name: backend });
  const prof = (await expenseProfiles())[backend] || { kind: 'v6', pics: {} }, kind = prof.kind || 'v6', pics = prof.pics || {};
  const f = await gw('find', expenseFindReq(backend, [{ name: 'doc', col: c.DOCNO, values: [doc], all: [{ col: c.PROPOSE, values: ['proposed'] }].concat(expenseCond()) }]));
  const G = expenseGroups(backend, f.sets.doc), g = G.map[doc];
  if (!g) return { message: doc + ': không còn khoản nào chờ Director duyệt (đã xử lý trước đó).' };
  const T = q(f.title), link = info.spreadsheetId ? sheetLink(info.spreadsheetId, f.gid) : '', notes = [];
  // Người nhận: v6 lấy cột AE/AF/AG; v7 ưu tiên PIC_MAPPING theo tên PIC (cột D), cột AE/AF/AG là dự phòng
  const map = pics[g.pic] || Object.values(pics).find(m => sameMail(m.picEmail, g.picEmail)) || null;
  const picMail = kind === 'v7' && map ? map.picEmail : g.picEmail;
  const hodMail = kind === 'v7' && map ? map.hodEmail : g.hodEmail;
  const ccMail = kind === 'v7' ? (map ? map.ccEmails : (g.cc || 'vtt.hoa@mani.inc; mmh.hanoi1@mani.inc')) : g.cc;
  // 1) GHI SHEET TRƯỚC (giống handleDirectorApprove / handleDirectorReject / handleDirectorUpdate)
  if (action === 'approve') {
    await writeTo(backend, g.rows.map(r => ({ range: T + '!' + c.DIR + r, value: 'Approved' })));
    // 2) Thư mục chứng từ: v6 tạo khi R trống; v7 luôn đảm bảo có (dùng lại nếu đã có); bản v6 cũ không tạo
    const fm = await gw('formulas', { backend, range: T + '!' + c.FOLDER + g.rows[0] + ':' + c.FOLDER + g.rows[g.rows.length - 1] }).catch(() => []);
    const existing = (fm.map(x => String(x[0] || '').match(/HYPERLINK\(\s*"([^"]+)"/i)).find(Boolean) || [])[1] || '';
    if (existing) g.folderUrl = existing;
    else if (kind !== 'v6old') {
      try {
        const pid = (map && map.parentFolderId) || (kind === 'v7' ? folderIdOf(g.parent) : '');
        if (!pid) throw new Error('chưa cấu hình thư mục cha cho PIC ' + (g.pic || g.picEmail));
        const fo = await gw('folder', { parentId: pid, name: doc });
        g.folderUrl = fo.url;
        const label = kind === 'v7' ? '📁 ' + doc.replace(/"/g, '""') : '📁 ' + doc;
        const sep = kind === 'v7' ? '","' : '", "';
        await writeTo(backend, g.rows.map(r => ({ range: T + '!' + c.FOLDER + r, value: '=HYPERLINK("' + fo.url + sep + label + '")' })));
        notes.push('đã tạo thư mục chứng từ');
      } catch (e) { notes.push('⚠ chưa tạo được thư mục: ' + e.message); }
    }
  } else {
    const w = [];
    g.rows.forEach(r => { w.push({ range: T + '!' + c.DIR + r, value: comment }, { range: T + '!' + c.HOD + r, value: '' },
      { range: T + '!' + c.LOCK + r, value: false }, { range: T + '!' + c.PROPOSE + r, value: '' }); });
    await writeTo(backend, w);
  }
  // 3) GỬI EMAIL SAU — MỘT MẪU CHUNG cho mọi file chi phí; người nhận vẫn theo đúng file (v6: AE/AF/AG, v7: bảng PIC)
  try {
    const to = rawEmails([picMail, hodMail]);
    const cc = action === 'approve' ? rawEmails([ccMail], to) : [];
    const subject = (action === 'approve' ? '[Director Approved] - ' : '[Director Rejected] - ') + g.pic + ' - ' + g.type + ' - ' + doc;
    const sent = await sendMail(to, cc, subject, expenseMail(g, action, comment, link),
      { senderName: 'MMH Expense Approval', replyTo: '', domain: 'mani.inc' });
    notes.push('đã gửi email cho ' + sent.to.join(', '));
  } catch (e) { notes.push('⚠ kết quả đã ghi nhưng email lỗi: ' + e.message); }
  return { message: (action === 'approve' ? '✅ Đã duyệt ' : '❌ Đã từ chối ') + g.type + ' ' + doc + ' (' + g.rows.length + ' dòng). ' + notes.join('; ') };
}
async function writeTo(backend, cells) { return gw('write', { backend, cells }); }

// ---------------- API cho giao diện ----------------
CFG.trip && (BACKEND_OF[CFG.trip.id] = CFG.trip.backend);
CFG.sample && (BACKEND_OF[CFG.sample.id] = CFG.sample.backend);
const DECIDERS = { trip: tripDecide, sample: sampleDecide, expense: expenseDecide };

let BACKENDS = [];
function expenseKeys() {
  let k = []; try { k = JSON.parse(localStorage.getItem('mmh_exp_keys') || '[]'); } catch (e) {}
  return k.length ? k : CFG.expense.defaultBackends;
}
let META_AT = 0, REVIEW_C = null;
async function getInbox(force) {
  const out = { user: Auth.email, canApprove: true,
    sources: [{ key: 'sample', label: CFG.sample.label }, { key: 'trip', label: CFG.trip.label }, { key: 'expense', label: CFG.expense.label }],
    pending: [], recent: [], errors: [] };
  let keys = expenseKeys();
  const run = async (expKeys, withBase) => {
    // danh sách backend, định mức, cấp bậc, phân loại ít đổi → chỉ đọc lại sau 10 phút hoặc khi bấm Làm mới
    const meta = withBase && (force || !BACKENDS.length || Date.now() - META_AT > 10 * 60 * 1000);
    const reqs = withBase ? (meta ? [{ action: 'backends' }, rulesReq(), ranksReq(), classReq()] : []).concat([sampleInboxReq(), tripFindReq()]) : [];
    const res = await gwAll(reqs.concat(expKeys.map(expenseInboxReq)));
    let i = 0;
    if (withBase) {
      if (meta) {
        if (res[0].ok) BACKENDS = res[0].data;
        if (res[1].ok) RULES = parseRules(res[1].data); else out.errors.push('Định mức chi phí: ' + res[1].error);
        if (res[2].ok) RANKS = parseRanks(res[2].data);
        CLASSES = res[3].ok ? parseClasses(res[3].data) : parseClasses(DEFAULT_CLASSES);
        if (res[0].ok && res[1].ok && res[2].ok) META_AT = Date.now();
        i = 4;
      }
      [['sample', sampleRead], ['trip', tripRead]].forEach(([key, fn]) => {
        const r0 = res[i++], src = out.sources.find(x => x.key === key);
        try { if (!r0.ok) throw new Error(r0.error); const r = fn(r0.data); out.pending.push(...r.pending); out.recent.push(...r.recent); if (r.info) src.info = r.info; }
        catch (e) { out.errors.push(CFG[key].label + ': ' + e.message); }
      });
    }
    expKeys.forEach(k => {
      const r0 = res[i++], info = BACKENDS.find(b => b.key === k) || { key: k, name: k };
      try { if (!r0.ok) throw new Error(r0.error); const r = expenseRead(k, r0.data, info); out.pending.push(...r.pending); out.recent.push(...r.recent); }
      catch (e) { out.errors.push('Chi phí (' + info.name + '): ' + e.message); }
    });
  };
  await run(keys, true);
  const all = BACKENDS.filter(b => b.key.indexOf(CFG.expense.prefix) === 0 && b.hasSheet).map(b => b.key);
  if (all.length) {
    const fresh = all.filter(k => keys.indexOf(k) < 0);
    if (fresh.length) await run(fresh, false);          // backend chi phí mới đăng ký → đọc luôn
    try { localStorage.setItem('mmh_exp_keys', JSON.stringify(all)); } catch (e) {}
  }
  try { localStorage.setItem('mmh_inbox', JSON.stringify(Object.assign({ at: Date.now() }, out))); } catch (e) {}
  return out;
}
function cachedInbox() { try { return JSON.parse(localStorage.getItem('mmh_inbox') || 'null'); } catch (e) { return null; } }
let busy = false;
async function decide(source, id, action, comment) {
  if (action === 'reject' && !comment) throw new Error('Cần ghi lý do khi từ chối.');
  if (busy) throw new Error('Đang xử lý thao tác trước, đợi một chút.');
  busy = true;
  try { return await DECIDERS[source](id, action, comment); } finally { busy = false; }
}
