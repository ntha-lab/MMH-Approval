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
    last: 'AB',
    pendingStatus: ['Already sent propose email', 'Already sent proposal email'],
    mailDomain: 'mani.inc',            // giống mmhMail_ của script Công tác (từ 20/11/2026)
    senderName: 'Mani Medical Hanoi - Business Trip System'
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
