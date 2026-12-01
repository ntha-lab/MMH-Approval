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
function rawEmails(list, exclude) { // tách & bỏ trùng nhưng GIỮ NGUYÊN địa chỉ như trong Sheet (giống parseEmails của script chi phí)
  const seen = new Set((exclude || []).map(normEmail)), out = [];
  list.forEach(raw => String(raw || '').split(/[;,]/).forEach(p => { const e = p.trim(); const k = normEmail(e); if (e.includes('@') && !seen.has(k)) { seen.add(k); out.push(e); } }));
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
      proposalMonth: cell(r, c.MONTH), reqMonth: cell(r, c.REQ_MONTH) });
  });
  return { order, map };
}
function curTotals(lines, field) { const t = {}; lines.forEach(l => { t[l.cur] = (t[l.cur] || 0) + (l[field] || 0); }); return t; }
function curText(t) { return Object.keys(t).filter(k => t[k]).map(k => Math.round(t[k]).toLocaleString('vi-VN') + ' ' + (k === 'THB' ? 'BAHT' : k)).join(' + ') || '0'; }
function expenseItem(g, info) {
  const tot = curTotals(g.lines, 'approved'), est = curTotals(g.lines, 'est');
  return {
    source: 'expense', id: g.backend + '|' + g.doc, no: g.doc, backend: g.backend, pic: g.pic, when: g.recMonth || g.month, whenLabel: 'Ghi nhận',
    status: g.status, docType: g.type, desc: g.lines.map(l => l.desc).filter(Boolean).join(' · '), lineCount: g.lines.length,
    amount: tot.VND || 0, amountText: curText(tot), purpose: g.expType,
    reqDate: g.reqDate, payType: g.payType, recMonth: g.recMonth, proposalMonth: g.month,
    chips: [g.reqDate && ['📅', 'Cần ngày ' + g.reqDate], g.payType && ['💳', g.payType], g.recMonth && ['🗓', 'Ghi nhận ' + g.recMonth]].filter(Boolean),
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
function expenseApprovedHTML(g, link, director) {
  const rows = g.lines.map(l => '<tr><td style="' + EXP_TD + ' text-align:center;">' + l.row + '</td><td style="' + EXP_TD + '">' + escH(l.desc || 'No description') + '</td><td style="' + EXP_TD + ' text-align:center;">'
    + escH(l.proposalMonth) + '</td><td style="' + EXP_TD + ' text-align:center;">' + escH(l.reqMonth) + '</td><td style="' + EXP_TD + ' text-align:right;">' + expenseMoneyEN(l.est, l.cur)
    + '</td><td style="' + EXP_TD + ' text-align:right;">' + expenseMoneyEN(l.approved, l.cur) + '</td></tr>').join('');
  const folder = g.folderUrl ? '<li style="margin:4px 0;">Please update required documents for Accounting at: <a href="' + escH(g.folderUrl) + '" style="color:#1a73e8; text-decoration:underline; font-weight:600;" target="_blank">' + escH(g.doc) + '</a></li>'
    : '<li style="margin:4px 0;">Please update required documents for Accounting</li>';
  const tf = 'border:1px solid #d0d0d0; padding:10px; font-family:Calibri, sans-serif; font-size:11pt; color:#000000;';
  return expenseHead() + '<div style="max-width:900px; margin:0 auto; padding:20px; font-family:Calibri, Arial, sans-serif; font-size:11pt; color:#000000; line-height:1.4;">'
    + '<h2 style="margin:0 0 12px 0; font-size:14pt; font-weight:700; color:#000000;">DIRECTOR FINAL APPROVAL</h2>'
    + '<p style="margin:0 0 8px 0;">Dear ' + escH(g.pic || 'Unknown PIC') + ',</p><p style="margin:0 0 12px 0;">Your expense request has been approved by the Director and is ready for processing.</p>'
    + '<div style="margin:12px 0 16px 0;"><span style="font-weight:700;">Document:&nbsp;</span><span>' + escH(g.type) + ' - ' + escH(g.doc) + '</span><br><span style="font-weight:700;">Approved by Director:&nbsp;</span><span>' + escH(director) + '</span></div>'
    + '<table role="table" cellspacing="0" cellpadding="0" style="width:100%; border-collapse:collapse; margin:12px 0;"><thead><tr>'
    + ['Row', 'Description', 'Proposal Month', 'Expensed Record Month', 'Estimate Amount', 'Approved Amount'].map(h => '<th style="' + EXP_TH + '">' + h + '</th>').join('')
    + '</tr></thead><tbody>' + rows + '</tbody><tfoot><tr style="background-color: #f5f5f5; font-weight: bold;"><td colspan="4" style="text-align:right; ' + tf + '">Total:</td>'
    + '<td style="text-align:right; ' + tf + '">' + expenseTotalFmt(g.lines, 'est') + '</td><td style="text-align:right; ' + tf + '">' + expenseTotalFmt(g.lines, 'approved') + '</td></tr></tfoot></table>'
    + '<div style="margin:16px 0 0 0;"><div style="font-weight:700; margin:0 0 6px 0;">Next steps</div><ul style="margin:0; padding-left:18px;">' + folder
    + '<li style="margin:4px 0;">Accounting will verify and process payment</li><li style="margin:4px 0;">Track status in the expense sheet</li></ul></div>'
    + '<p style="margin:16px 0 0 0;"><a href="' + escH(link || '#') + '" style="color:#000000; text-decoration:underline;">Open Expense Sheet</a></p></div></body></html>';
}
function expenseRejectedHTML(g, link, comment) {
  const rows = g.lines.map((l, i) => '<tr><td style="' + EXP_TD + ' text-align:center;">' + l.row + '</td><td style="' + EXP_TD + ' text-align:center;">' + (i + 1) + '</td><td style="' + EXP_TD + '">' + escH(l.desc || 'No description')
    + '</td><td style="' + EXP_TD + ' text-align:center;">' + escH(l.qty) + '</td><td style="' + EXP_TD + ' text-align:center;">' + escH(l.unit) + '</td><td style="' + EXP_TD + ' text-align:right;">' + expenseMoneyFmt(l.approved, l.cur)
    + '</td><td style="' + EXP_TD + ' text-align:left;">' + escH(comment) + '</td></tr>').join('');
  const th = 'border:1px solid #d0d0d0; padding:8px; font-weight:700;';
  return expenseHead() + '<div style="max-width:1000px; margin:0 auto; padding:20px; font-family:Calibri, Arial, sans-serif; font-size:11pt; color:#000000; line-height:1.4;">'
    + '<h2 style="margin:0 0 12px 0; font-size:14pt; font-weight:700; color:#000000;">EXPENSE REQUEST REJECTED BY DIRECTOR</h2>'
    + '<p style="margin:0 0 8px 0;">Dear ' + escH(g.pic || 'Unknown PIC') + ',</p><p style="margin:0 0 12px 0;">Your expense request has <span style="font-weight:700;">not</span> been approved by the Director. Please review the comments below and update your submission if necessary.</p>'
    + '<div style="margin:12px 0;"><div style="font-weight:700;">Document:</div><div>' + escH(g.type) + ' - ' + escH(g.doc) + '</div></div>'
    + '<table style="width:100%; border-collapse:collapse; margin:16px 0; font-size:10pt;"><thead><tr style="background:#f5f5f5;">'
    + '<th style="' + th + ' text-align:center;">Row</th><th style="' + th + ' text-align:center;">No</th><th style="' + th + '">Description</th><th style="' + th + ' text-align:center;">Qty</th><th style="' + th + ' text-align:center;">Unit</th><th style="' + th + ' text-align:right;">Approved Amount</th><th style="' + th + '">Director Comment</th>'
    + '</tr></thead><tbody>' + rows + '</tbody><tfoot><tr style="background:#f5f5f5;"><td colspan="5" style="border:1px solid #d0d0d0; padding:8px; text-align:right; font-weight:700;">Total Rejected:</td><td style="border:1px solid #d0d0d0; padding:8px; text-align:right; font-weight:700;">'
    + expenseTotalFmt(g.lines, 'approved') + '</td><td style="border:1px solid #d0d0d0;"></td></tr></tfoot></table>'
    + '<div style="margin:16px 0 0 0; border-left:3px solid #d32f2f; padding-left:12px;"><div style="font-weight:700; margin:0 0 6px 0;">Next steps</div><ul style="margin:0; padding-left:18px;"><li style="margin:4px 0;">Review the Director\'s comments carefully</li><li style="margin:4px 0;">Make necessary corrections to your expense request</li><li style="margin:4px 0;">Re-submit through your HOD for approval</li></ul></div>'
    + '<p style="margin:16px 0 0 0;"><a href="' + escH(link || '#') + '" style="color:#000000; text-decoration:underline;">Open Expense Management Sheet</a></p>'
    + '<div style="margin-top:20px; font-size:10pt;"><div><span style="font-weight:700;">Generated:</span> ' + new Date().toLocaleString() + '</div><div>This is an automated notification from the Expense Approval System.</div></div></div></body></html>';
}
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
    + rows.map(r => '<tr>' + r.map((v, i) => '<td style="' + V7TD + 'text-align:' + (cols[i][1] || 'left') + ';">' + v + '</td>').join('') + '</tr>').join('') + '</tbody>';
  const pad = cols.length - foot.span - foot.cells.length;
  h += '<tfoot><tr style="background:#f5f5f5;font-weight:700;"><td colspan="' + foot.span + '" style="' + V7TD + 'text-align:right;">' + foot.label + '</td>'
    + foot.cells.map(c => '<td style="' + V7TD + 'text-align:right;">' + c + '</td>').join('') + (pad > 0 ? '<td colspan="' + pad + '" style="' + V7TD + '"></td>' : '') + '</tr></tfoot>';
  return h + '</table>';
}
function v7Amt(n, cur) { return (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: (!cur || cur === 'VND') ? 0 : 2 }) + (cur ? ' ' + cur : ''); }
function v7Tot(lines, f) { const t = curTotals(lines, f); const p = Object.keys(t).filter(k => t[k] > 0).map(k => v7Amt(t[k], k)); return p.length ? p.join(' + ') : '0'; }
function v7Month(k) { k = String(k || ''); return k.length === 6 ? k.slice(0, 4) + '-' + k.slice(4) : k; }
function v7List(title, list) { return '<div style="margin:14px 0 0;"><b>' + title + '</b><ul style="margin:6px 0 0;padding-left:18px;">' + list.map(i => '<li style="margin:3px 0;">' + i + '</li>').join('') + '</ul></div>'; }
function v6oldApprovedHTML(g, link, director) {
  const rows = g.lines.map((l, i) => '<tr style="background-color: ' + (i % 2 === 0 ? '#ffffff' : '#f8f9fa') + ';"><td style="border: 1px solid #dee2e6; padding: 8px; text-align: center;">' + l.row + '</td><td style="border: 1px solid #dee2e6; padding: 8px; text-align: center;">' + (i + 1)
    + '</td><td style="border: 1px solid #dee2e6; padding: 8px;">' + escH(l.desc || 'No description') + '</td><td style="border: 1px solid #dee2e6; padding: 8px; text-align: center;">' + escH(l.qty || 'N/A') + '</td><td style="border: 1px solid #dee2e6; padding: 8px; text-align: center;">'
    + escH(l.unit || 'N/A') + '</td><td style="border: 1px solid #dee2e6; padding: 8px; text-align: right;">' + expenseMoneyFmt(l.approved, l.cur) + '</td></tr>').join('');
  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; } .container { background-color: white; padding: 20px; border-radius: 8px; max-width: 900px; margin: 0 auto; } table { width: 100%; border-collapse: collapse; margin: 15px 0; } th, td { padding: 8px; border: 1px solid #dee2e6; text-align: left; font-size: 12px; } th { background-color: #2196F3; color: white; font-weight: bold; text-align: center; } .header { background-color: #e3f2fd; padding: 15px; border-radius: 6px; margin-bottom: 20px; } .button { display: inline-block; padding: 12px 24px; background-color: #2196F3; color: white; text-decoration: none; border-radius: 4px; margin: 10px 0; } .success-banner { background-color: #4CAF50; color: white; padding: 15px; text-align: center; font-weight: bold; margin-bottom: 20px; border-radius: 6px; }</style></head><body><div class="container">'
    + '<div class="success-banner">✅ DIRECTOR APPROVED - EXPENSE REQUEST FINALIZED</div><h2 style="color: #1976d2;">Director Final Approval Notification</h2><p>Dear ' + escH(g.pic) + ',</p><p><strong>Great news!</strong> Your expense request has received final approval from the Director and is now ready for processing.</p>'
    + '<div class="header"><strong>Document:</strong> ' + escH(g.type) + ' - ' + escH(g.doc) + '<br><strong>Approved by Director:</strong> ' + escH(director) + '<br><strong>Status:</strong> ✅ Final Approval Complete<br><strong>Next Step:</strong> Document processing by Accounting</div>'
    + '<h3>Approved Items Details:</h3><table><thead><tr><th>Row</th><th>No</th><th>Name/Description</th><th>Qty</th><th>Unit</th><th>Approved Amount</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr style="background-color: #e3f2fd; font-weight: bold;"><td colspan="5" style="text-align: right;">Final Approved Total:</td><td style="text-align: right;">' + expenseTotalFmt(g.lines, 'approved') + '</td></tr></tfoot></table>'
    + '<div style="background-color: #e8f5e8; padding: 15px; border-radius: 6px; margin: 20px 0;"><h4 style="color: #2e7d32; margin-top: 0;">📋 What Happens Next:</h4><ul style="margin-bottom: 0;"><li><strong>Document Submission:</strong> Please submit hard copies of all receipts/documents to Accounting</li><li><strong>Processing:</strong> Accounting will verify documents and process payment</li><li><strong>Payment:</strong> Approved amount will be processed according to company payment schedule</li><li><strong>Status Tracking:</strong> Monitor status in the expense management sheet</li></ul></div>'
    + '<div style="text-align: center; margin: 20px 0;"><a href="' + escH(link) + '" class="button">View Details in Expense Sheet</a></div>'
    + '<div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin-top: 20px; font-size: 12px; color: #6c757d;"><strong>Important Notes:</strong><ul style="margin: 5px 0;"><li>This is the final approval - no further approvals required</li><li>Please submit hard documents to Accounting within 3 business days</li><li>Keep this email for your records</li></ul><hr style="border: none; border-top: 1px solid #ddd; margin: 10px 0;"><strong>Director Final Approval</strong> | Generated by Expense Approval System v6.2 | ' + new Date().toISOString() + '</div></div></body></html>';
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
  // 3) GỬI EMAIL SAU — đúng mẫu & người nhận của phiên bản script trong file đó
  try {
    const to = rawEmails([picMail, hodMail]);
    const cc = action === 'approve' ? rawEmails([ccMail], to) : [];
    let subject, html;
    if (kind === 'v7') {
      subject = (action === 'approve' ? '[Director Approved] - ' : '[Director Rejected] - ') + g.pic + ' - ' + g.type + ' - ' + doc;
      if (action === 'approve') {
        const folder = g.folderUrl ? 'Please upload the required documents for Accounting at: <a href="' + escH(g.folderUrl) + '" style="color:#1a73e8;font-weight:600;">📁 ' + escH(doc) + '</a>' : 'Please submit the required documents to Accounting';
        html = v7Mail('DIRECTOR FINAL APPROVAL', '<p>Dear ' + escH(g.pic) + ',</p><p>Your expense request has been approved by the Director and is ready for processing.</p><p><b>Document:</b> ' + escH(g.type) + ' - ' + escH(doc) + '<br><b>Approved by Director:</b> ' + escH(Auth.email) + '</p>',
          v7Table([['Row', 'center'], ['Description'], ['Proposal Month', 'center'], ['Expensed Record Month', 'center'], ['Estimate Amount', 'right'], ['Approved Amount', 'right']],
            g.lines.map(l => [l.row, escH(l.desc), v7Month(l.proposalMonth), v7Month(l.reqMonth), v7Amt(l.est, l.cur), v7Amt(l.approved, l.cur)]), { span: 4, label: 'Total:', cells: [v7Tot(g.lines, 'est'), v7Tot(g.lines, 'approved')] }),
          v7List('Next steps', [folder, 'Update actual purchase info via 📝 PIC Menu > After Purchase Update', 'Accounting will verify and process payment']), link);
      } else {
        html = v7Mail('EXPENSE REQUEST REJECTED BY DIRECTOR', '<p>Dear ' + escH(g.pic) + ',</p><p>Your expense request has <b>not</b> been approved by the Director. Please review the comments below and update your submission if necessary.</p><p><b>Document:</b> ' + escH(g.type) + ' - ' + escH(doc) + '</p>',
          v7Table([['Row', 'center'], ['No', 'center'], ['Description'], ['Qty', 'center'], ['Unit', 'center'], ['Approved Amount', 'right'], ['Director Comment']],
            g.lines.map((l, k) => [l.row, k + 1, escH(l.desc), escH(l.qty), escH(l.unit), v7Amt(l.approved, l.cur), escH(comment)]), { span: 5, label: 'Total Rejected:', cells: [v7Tot(g.lines, 'approved')] }),
          v7List('Next steps', ["Review the Director's comments carefully", 'Correct the row(s) in the sheet (rows are unlocked)', 'Re-submit via 📝 PIC Menu > Expense Proposal (goes through HOD again)']), link);
      }
    } else {
      subject = (action === 'approve' ? '[Director Approved]' : '[Director Rejected]') + ' - ' + g.type + ' - ' + doc;
      html = action === 'approve' ? (kind === 'v6old' ? v6oldApprovedHTML(g, link, Auth.email) : expenseApprovedHTML(g, link, Auth.email)) : expenseRejectedHTML(g, link, comment);
    }
    const sent = await sendMail(to, cc, subject, html, { senderName: prof.senderName || '', replyTo: '', domain: prof.mailDomain || undefined });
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
async function getInbox() {
  const out = { user: Auth.email, canApprove: true,
    sources: [{ key: 'sample', label: CFG.sample.label }, { key: 'trip', label: CFG.trip.label }, { key: 'expense', label: CFG.expense.label }],
    pending: [], recent: [], errors: [] };
  let keys = expenseKeys();
  const run = async (expKeys, withBase) => {
    const reqs = withBase ? [{ action: 'backends' }, sampleInboxReq(), tripFindReq()] : [];
    const res = await gw('batch', { requests: reqs.concat(expKeys.map(expenseInboxReq)) });
    let i = 0;
    if (withBase) {
      if (res[0].ok) BACKENDS = res[0].data;
      i = 1;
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
