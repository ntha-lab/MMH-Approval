// ============================================================
// MMH Approval — đọc/ghi Google Sheet qua CỔNG CHUNG (MMH Gateway, Apps Script).
// Backend gọi bằng key trong danh bạ MMH-BACK-END/projects.json (business-trip, sample-request).
// Logic duyệt giống script gốc: kiểm tra lại trạng thái → GHI SHEET TRƯỚC → gửi email SAU.
// ============================================================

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
    last: 'AB'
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
async function gw(action, body) {
  body = Object.assign({ action: action, key: store('mmh_key') }, body || {});
  const r = await fetch(apiUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'Lỗi không rõ');
  return j.data;
}
const Auth = { email: 'nt.ha@manimedicalhanoi.com' }; // cổng chạy bằng tài khoản Director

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
async function sendMail(to, cc, subject, html) {
  if (!to.length) throw new Error('không có người nhận');
  return gw('mail', { to, cc, subject, html, senderName: 'MMH Approval' });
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
    sets: [{ name: 'pending', col: c.STATUS, values: [''] }, { name: 'recent', col: c.STATUS, values: ['approved', 'rejected'], last: 15 }] };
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
  const s = CFG.trip, c = s.col;
  tabCache[s.id + '|' + s.tab] = { title: f.title, gid: f.gid };
  const pending = []; let stale = 0;
  const cutoff = Date.now() - 90 * 864e5;
  f.sets.pending.forEach(x => {
    const d = parseDMY(cell(x.v, c.START));
    if (d && d.getTime() < cutoff) { stale++; return; }
    pending.push(tripItem(x.v, x._row, f.gid));
  });
  return { pending: pending.reverse(), recent: f.sets.recent.map(x => tripItem(x.v, x._row, f.gid)).reverse(),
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
      const f = await gw('folder', { parentId: s.parentFolderId, name: cell(r, c.FOLDER_NAME) });
      f.webViewLink = f.url;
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
    g.lines.push({ type: cell(r, c.TYPE), material: cell(r, c.MATERIAL), qty: cell(r, c.QTY), unit: cell(r, c.UNIT).replace('#REF!', ''), money: m });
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
CFG.trip && (BACKEND_OF[CFG.trip.id] = CFG.trip.backend);
CFG.sample && (BACKEND_OF[CFG.sample.id] = CFG.sample.backend);
const DECIDERS = { trip: tripDecide, sample: sampleDecide };

async function getInbox() {
  const out = { user: Auth.email, canApprove: true, sources: [{ key: 'sample', label: CFG.sample.label }, { key: 'trip', label: CFG.trip.label }],
    pending: [], recent: [], errors: [] };
  const res = await gw('batch', { requests: [sampleInboxReq(), tripFindReq()] });
  [['sample', sampleRead], ['trip', tripRead]].forEach(([key, fn], i) => {
    const src = out.sources.find(x => x.key === key);
    try {
      if (!res[i].ok) throw new Error(res[i].error);
      const r = fn(res[i].data); out.pending.push(...r.pending); out.recent.push(...r.recent); if (r.info) src.info = r.info;
    } catch (e) { out.errors.push(CFG[key].label + ': ' + e.message); }
  });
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
