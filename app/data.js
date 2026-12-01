// ============================================================
// MMH Approval — đọc/ghi Google Sheet trực tiếp bằng tài khoản Google của người dùng.
// Không cần server: đăng nhập Google (OAuth) → gọi Sheets / Drive / Gmail API.
// Logic duyệt giống script gốc: kiểm tra lại trạng thái → GHI SHEET TRƯỚC → gửi email SAU.
// ============================================================

const CFG = {
  approvers: ['nt.ha@manimedicalhanoi.com'],
  primaryDomain: 'manimedicalhanoi.com',
  altDomain: 'mani.inc',
  trip: {
    label: 'Công tác',
    id: '15dAQYOG1aJRX-jByVmRFeSFOIPRtdVW7wDvwC_nxJUA',
    tab: 'MMH Travel report',
    first: 5,                        // dòng 3 tiêu đề, dòng 4 gợi ý
    parentFolderId: '1HMrQ4xZWSEUIvD7varHG-m4s4nOKpX1o',
    col: { NO: 'B', MONTH: 'C', PIC: 'D', START: 'E', FINISH: 'F', DAYS: 'G', DEST: 'H', CO: 'I', PURPOSE: 'J',
      EXPECTED: 'K', COST: 'L', TOTAL_COST: 'M', SCHEDULE: 'N', EQUIPMENT: 'O', FOLDER_NAME: 'P', FOLDER_LINK: 'Q',
      STATUS: 'S', COMMENT: 'T', EMAIL_PIC: 'Y', EMAIL_2: 'Z', EMAIL_3: 'AA', EMAIL_CC: 'AB' },
    last: 'AB'
  },
  sample: {
    label: 'Hàng mẫu',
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

const SCOPES = 'openid email https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/gmail.send';

// ---------------- đăng nhập Google ----------------
const Auth = {
  token: '', exp: 0, email: '', client: null, waiters: [],
  init() {
    if (!window.MMH_GOOGLE_CLIENT_ID) throw new Error('Chưa cài mã ứng dụng Google (MMH_GOOGLE_CLIENT_ID trong config.js).');
    if (this.client) return;
    this.client = google.accounts.oauth2.initTokenClient({
      client_id: window.MMH_GOOGLE_CLIENT_ID, scope: SCOPES, hint: CFG.approvers[0],
      callback: (r) => {
        const ws = this.waiters; this.waiters = [];
        if (r.error) { ws.forEach(w => w.reject(new Error('Đăng nhập Google thất bại: ' + r.error))); return; }
        this.token = r.access_token; this.exp = Date.now() + (r.expires_in - 60) * 1000;
        ws.forEach(w => w.resolve(this.token));
      },
      error_callback: (e) => { const ws = this.waiters; this.waiters = []; ws.forEach(w => w.reject(new Error(e.message || 'Đã đóng cửa sổ đăng nhập'))); }
    });
  },
  get(interactive) {
    if (this.token && Date.now() < this.exp) return Promise.resolve(this.token);
    this.init();
    return new Promise((resolve, reject) => {
      this.waiters.push({ resolve, reject });
      if (this.waiters.length === 1) this.client.requestAccessToken({ prompt: interactive ? 'consent' : '' });
    });
  },
  signOut() { if (this.token) google.accounts.oauth2.revoke(this.token, () => {}); this.token = ''; this.exp = 0; this.email = ''; }
};

async function gapi(url, opts) {
  const t = await Auth.get(false);
  opts = opts || {};
  opts.headers = Object.assign({ Authorization: 'Bearer ' + t }, opts.headers || {});
  const r = await fetch(url, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401) { Auth.token = ''; }
    throw new Error((j.error && j.error.message) || ('Lỗi Google API ' + r.status));
  }
  return j;
}

async function whoAmI() {
  const j = await gapi('https://www.googleapis.com/oauth2/v3/userinfo');
  Auth.email = normEmail(j.email);
  return Auth.email;
}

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
function parseDMY(s) { const m = String(s).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], m[2] - 1, +m[1]) : null; }
function money(s) { const n = parseFloat(String(s).replace(/[^\d.-]/g, '')); return isNaN(n) ? 0 : n; }
function escH(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function sheetLink(id, gid, row) { return 'https://docs.google.com/spreadsheets/d/' + id + '/edit#gid=' + gid + (row ? '&range=A' + row : ''); }

const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets/';
async function readRange(id, range) {
  const j = await gapi(SHEETS + id + '/values/' + encodeURIComponent(range) + '?valueRenderOption=FORMATTED_VALUE');
  return j.values || [];
}
async function writeCells(id, data) { // data: [{range, value}]
  return gapi(SHEETS + id + '/values:batchUpdate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data: data.map(d => ({ range: d.range, values: [[d.value]] })) })
  });
}
const tabCache = {};
async function tabInfo(id, byGid, byName) {
  const key = id + '|' + (byGid || byName);
  if (tabCache[key]) return tabCache[key];
  const j = await gapi(SHEETS + id + '?fields=sheets.properties(sheetId,title)');
  const p = j.sheets.map(s => s.properties).find(p => byGid !== undefined ? p.sheetId === byGid : p.title === byName);
  if (!p) throw new Error('Không thấy tab ' + (byName || ('gid ' + byGid)));
  return (tabCache[key] = { title: p.title, gid: p.sheetId });
}
function q(title) { return "'" + title.replace(/'/g, "''") + "'"; }

// ---------------- gửi email (Gmail) ----------------
function b64u(str) { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function mimeWord(s) { return '=?UTF-8?B?' + btoa(unescape(encodeURIComponent(s))) + '?='; }
async function sendMail(to, cc, subject, html) {
  if (!to.length) throw new Error('không có người nhận');
  const msg = ['To: ' + to.join(', '), cc.length ? 'Cc: ' + cc.join(', ') : '', 'Subject: ' + mimeWord(subject),
    'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
    btoa(unescape(encodeURIComponent(html)))].filter((l, i) => l !== '' || i > 2).join('\r\n');
  return gapi('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ raw: b64u(msg) })
  });
}
function mailTable(rows) {
  return '<table style="border-collapse:collapse;font:14px Arial,sans-serif">' + rows.map(r =>
    '<tr><td style="padding:6px 10px;border:1px solid #ddd;background:#f6f6f6;font-weight:bold;vertical-align:top">' + escH(r[0])
    + '</td><td style="padding:6px 10px;border:1px solid #ddd;white-space:pre-wrap">' + escH(r[1]) + '</td></tr>').join('') + '</table>';
}

// ---------------- CÔNG TÁC ----------------
async function tripRows() {
  const s = CFG.trip, t = await tabInfo(s.id, undefined, s.tab);
  const rows = await readRange(s.id, q(t.title) + '!A' + s.first + ':' + s.last);
  return { t, rows };
}
function tripItem(r, rowNo, gid) {
  const c = CFG.trip.col, v = k => cell(r, c[k]);
  return {
    source: 'trip', id: String(rowNo),
    title: (v('DEST') || '(chưa ghi điểm đến)') + ' · ' + v('START') + ' → ' + v('FINISH'),
    pic: v('PIC'), when: v('MONTH'), status: v('STATUS'), comment: v('COMMENT'),
    fields: [['No.', v('NO')], ['Số ngày', v('DAYS')], ['Đi cùng', v('CO')], ['Mục đích', v('PURPOSE')],
      ['Kết quả mong đợi', v('EXPECTED')], ['Chi phí dự kiến', v('COST')], ['Tổng chi phí', v('TOTAL_COST')],
      ['Lịch trình', v('SCHEDULE')], ['Thiết bị mang theo', v('EQUIPMENT')]].filter(f => f[1] !== ''),
    link: sheetLink(CFG.trip.id, gid, rowNo)
  };
}
async function tripRead() {
  const s = CFG.trip, c = s.col, { t, rows } = await tripRows();
  const pending = [], decided = []; let stale = 0;
  const cutoff = Date.now() - 90 * 864e5;
  rows.forEach((r, i) => {
    const rowNo = s.first + i;
    if (!cell(r, c.NO) || !cell(r, c.PIC)) return;
    const st = normStatus(cell(r, c.STATUS));
    if (!st) {
      const d = parseDMY(cell(r, c.START));
      if (d && d.getTime() < cutoff) { stale++; return; }
      pending.push(tripItem(r, rowNo, t.gid));
    } else if (st === 'approved' || st === 'rejected') decided.push(tripItem(r, rowNo, t.gid));
  });
  return { pending: pending.reverse(), recent: decided.slice(-15).reverse(),
    info: stale ? stale + ' chuyến cũ (>90 ngày) chưa có trạng thái, không hiện ở đây' : '' };
}
async function tripDecide(rowId, action, comment) {
  const s = CFG.trip, c = s.col, rowNo = parseInt(rowId, 10);
  const t = await tabInfo(s.id, undefined, s.tab);
  const r = (await readRange(s.id, q(t.title) + '!A' + rowNo + ':' + s.last))[0] || [];
  if (!cell(r, c.PIC)) throw new Error('Dòng ' + rowNo + ' không còn là một chuyến công tác.');
  if (normStatus(cell(r, c.STATUS))) return { message: 'Chuyến này đã được xử lý trước đó (' + cell(r, c.STATUS) + ').' };

  // 1) GHI SHEET TRƯỚC
  const w = [{ range: q(t.title) + '!' + c.STATUS + rowNo, value: action === 'approve' ? 'Approved' : 'Rejected' }];
  if (comment) w.push({ range: q(t.title) + '!' + c.COMMENT + rowNo, value: comment });
  await writeCells(s.id, w);
  const notes = [];

  // 2) Duyệt → tạo thư mục báo cáo trong Drive (giống script Công tác)
  if (action === 'approve' && cell(r, c.FOLDER_NAME) && !cell(r, c.FOLDER_LINK)) {
    try {
      const name = cell(r, c.FOLDER_NAME);
      const qs = "name = '" + name.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "' and '" + s.parentFolderId + "' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
      const found = await gapi('https://www.googleapis.com/drive/v3/files?supportsAllDrives=true&includeItemsFromAllDrives=true&fields=files(id,webViewLink)&q=' + encodeURIComponent(qs));
      const f = found.files && found.files[0] ? found.files[0] : await gapi('https://www.googleapis.com/drive/v3/files?supportsAllDrives=true&fields=id,webViewLink', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', parents: [s.parentFolderId] }) });
      await writeCells(s.id, [{ range: q(t.title) + '!' + c.FOLDER_LINK + rowNo, value: '=HYPERLINK("' + f.webViewLink + '","Open Folder")' }]);
      notes.push('đã tạo thư mục báo cáo');
    } catch (e) { notes.push('⚠ chưa tạo được thư mục: ' + e.message); }
  }

  // 3) GỬI EMAIL SAU
  const item = tripItem(r, rowNo, t.gid);
  try {
    const to = uniqEmails([cell(r, c.EMAIL_PIC)]);
    const cc = uniqEmails([cell(r, c.EMAIL_2), cell(r, c.EMAIL_3), cell(r, c.EMAIL_CC), Auth.email], to);
    const verb = action === 'approve' ? 'APPROVED' : 'REJECTED';
    await sendMail(to, cc, '[Business Trip ' + (action === 'approve' ? 'Approved' : 'Rejected') + '] ' + item.pic + ' - ' + item.title,
      '<p>Dear ' + escH(item.pic) + ',</p><p>Your business trip proposal has been <b>' + verb + '</b>.</p>'
      + (comment ? '<p><b>Comment:</b> ' + escH(comment) + '</p>' : '')
      + mailTable([['Destination / Date', item.title]].concat(item.fields))
      + '<p><a href="' + item.link + '">Open in Google Sheet</a></p><p>Best regards,<br>Nguyen Ha</p>');
    notes.push('đã gửi email cho ' + to.join(', '));
  } catch (e) { notes.push('⚠ kết quả đã ghi nhưng email lỗi: ' + e.message); }
  return { message: (action === 'approve' ? '✅ Đã duyệt' : '❌ Đã từ chối') + ' chuyến công tác của ' + item.pic + '. ' + notes.join('; ') };
}

// ---------------- HÀNG MẪU ----------------
async function sampleGroups() {
  const s = CFG.sample, c = s.col, t = await tabInfo(s.id, s.gid);
  const rows = await readRange(s.id, q(t.title) + '!A' + s.first + ':' + s.last);
  const map = {}, order = [];
  rows.forEach((r, i) => {
    const no = cell(r, c.NO); if (!no) return;
    if (!map[no]) {
      map[no] = { no, rows: [], status: cell(r, c.STATUS), pic: cell(r, c.PIC), month: cell(r, c.MONTH), purpose: cell(r, c.PURPOSE),
        purposeType: cell(r, c.PURPOSE_TYPE), partner: cell(r, c.PARTNER), customers: [], dirComment: '', mgrComment: '', total: 0, lines: [] };
      order.push(no);
    }
    const g = map[no], cust = cell(r, c.CUSTOMER);
    g.rows.push({ row: s.first + i, status: cell(r, c.STATUS) });
    if (cust && !g.customers.includes(cust)) g.customers.push(cust);
    if (cell(r, c.DIR_COMMENT)) g.dirComment = cell(r, c.DIR_COMMENT);
    if (cell(r, c.MGR_COMMENT)) g.mgrComment = cell(r, c.MGR_COMMENT);
    const m = money(cell(r, c.TOTAL)); g.total += m;
    g.lines.push({ type: cell(r, c.TYPE), material: cell(r, c.MATERIAL), qty: cell(r, c.QTY), unit: cell(r, c.UNIT).replace('#REF!', ''), money: m });
  });
  return { t, order, map };
}
function sampleItem(g, gid) {
  return {
    source: 'sample', id: g.no, title: 'No ' + g.no + ' · ' + (g.customers.join(', ') || 'N/A'),
    pic: g.pic, when: g.month, status: g.status, comment: g.dirComment || g.mgrComment,
    fields: [['Mục đích', g.purpose], ['Loại', g.purposeType], ['Đối tác', g.partner], ['Số dòng hàng', String(g.lines.length)],
      ['Thành tiền', g.total ? Math.round(g.total).toLocaleString('vi-VN') + ' ₫' : '']].filter(f => f[1] !== ''),
    lines: g.lines, link: sheetLink(CFG.sample.id, gid, g.rows[0].row)
  };
}
const isHodApproved = v => { const s = normStatus(v); return s === normStatus(CFG.sample.status.HOD_APPROVED) || s.indexOf('approved by hod') === 0; };
async function sampleRead() {
  const st = CFG.sample.status, gs = await sampleGroups();
  const pending = [], recent = []; let waitingHod = 0;
  gs.order.forEach(no => {
    const g = gs.map[no], s = normStatus(g.status);
    if (isHodApproved(g.status)) pending.push(sampleItem(g, gs.t.gid));
    else if (s === normStatus(st.SENT)) waitingHod++;
    else if (s === normStatus(st.DIR_APPROVED) || s === normStatus(st.DIR_REJECTED)) recent.push(no);
  });
  return { pending, recent: recent.slice(-15).reverse().map(no => sampleItem(gs.map[no], gs.t.gid)),
    info: waitingHod ? waitingHod + ' đề xuất đang chờ HOD duyệt cấp 1' : '' };
}
async function sampleDecide(no, action, comment) {
  const s = CFG.sample, c = s.col, st = s.status, gs = await sampleGroups(), g = gs.map[String(no).trim()];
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

  // 2) GỬI EMAIL SAU: To = PIC + HOD, CC = kho
  const item = sampleItem(g, gs.t.gid); let note;
  try {
    let picEmail = Object.keys(s.emailMap).find(e => s.emailMap[e].toLowerCase() === g.pic.toLowerCase()) || (g.pic.includes('@') ? g.pic : '');
    const to = uniqEmails([picEmail].concat(s.hodEmails), [Auth.email]);
    const cc = uniqEmails(s.stockEmails, to);
    const custs = g.customers.join(', ') || 'N/A';
    await sendMail(to, cc, (action === 'approve' ? '[Approved by Director]' : '[Rejected by Director]') + ' Sample Request_' + no + '_' + g.month + '_by ' + g.pic,
      '<p><b>Dear All,</b></p>' + (action === 'approve'
        ? '<p>I hereby approve proposal No <b>' + escH(no) + '</b> for customer <b>' + escH(custs) + '</b>.</p>'
        : '<p>Proposal No <b>' + escH(no) + '</b> for customer <b>' + escH(custs) + '</b> has been rejected:</p><p style="color:#a94442"><b>' + escH(comment) + '</b></p>')
      + '<p>Details:</p>' + mailTable(g.lines.map(l => [l.type + ' · ' + l.material, l.qty + ' ' + l.unit]))
      + '<p><a href="' + item.link + '">Open in Google Sheet</a></p><p>Best regards,<br>Nguyen Ha</p>');
    note = 'đã gửi email cho ' + to.join(', ');
  } catch (e) { note = '⚠ kết quả đã ghi nhưng email lỗi: ' + e.message; }
  return { message: (action === 'approve' ? '✅ Đã duyệt' : '❌ Đã từ chối') + ' đề xuất hàng mẫu No ' + no + ' (' + valid.length + ' dòng). ' + note };
}

// ---------------- API cho giao diện ----------------
const READERS = { trip: tripRead, sample: sampleRead };
const DECIDERS = { trip: tripDecide, sample: sampleDecide };

async function getInbox() {
  const out = { user: Auth.email, canApprove: CFG.approvers.map(normEmail).includes(Auth.email), sources: [], pending: [], recent: [], errors: [] };
  await Promise.all(Object.keys(READERS).map(async key => {
    const src = { key, label: CFG[key].label }; out.sources.push(src);
    try { const r = await READERS[key](); out.pending.push(...r.pending); out.recent.push(...r.recent); if (r.info) src.info = r.info; }
    catch (e) { out.errors.push(CFG[key].label + ': ' + e.message); }
  }));
  out.sources.sort((a, b) => a.key < b.key ? 1 : -1);
  return out;
}
let busy = false;
async function decide(source, id, action, comment) {
  if (!CFG.approvers.map(normEmail).includes(Auth.email)) throw new Error('Tài khoản ' + Auth.email + ' không có quyền duyệt cấp Director.');
  if (action === 'reject' && !comment) throw new Error('Cần ghi lý do khi từ chối.');
  if (busy) throw new Error('Đang xử lý thao tác trước, đợi một chút.');
  busy = true;
  try { return await DECIDERS[source](id, action, comment); } finally { busy = false; }
}
