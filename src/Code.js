// ============================================================
// MMH APPROVAL HUB — web app
// doGet hiển thị giao diện; giao diện gọi getInbox() và decide() qua google.script.run.
// Web app chạy bằng quyền người deploy (Director) nên đọc/ghi được các Sheet và gửi mail;
// mỗi lần gọi đều kiểm tra người đang mở có nằm trong APPROVERS không.
// ============================================================

function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('MMH Approval')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

/** Danh sách chờ duyệt + lịch sử gần đây của mọi luồng. */
function getInbox() {
  var user = requireApprover_();
  var out = { user: user, sources: [], pending: [], recent: [], errors: [] };
  var readers = { trip: tripRead_, sample: sampleRead_ };
  Object.keys(SOURCES).forEach(function (key) {
    out.sources.push({ key: key, label: SOURCES[key].label });
    try {
      var r = readers[key]();
      out.pending = out.pending.concat(r.pending);
      out.recent = out.recent.concat(r.recent);
      if (r.info) out.sources[out.sources.length - 1].info = r.info;
    } catch (e) {
      out.errors.push(SOURCES[key].label + ': ' + e.message);
    }
  });
  return out;
}

/**
 * Ghi quyết định.
 * @param {string} source  'trip' | 'sample'
 * @param {string} id      mã đề xuất (trip: số dòng; sample: No)
 * @param {string} action  'approve' | 'reject'
 * @param {string} comment bắt buộc khi reject
 */
function decide(source, id, action, comment) {
  var user = requireApprover_();
  action = action === 'reject' ? 'reject' : 'approve';
  comment = String(comment || '').trim();
  if (action === 'reject' && !comment) throw new Error('Cần ghi lý do khi từ chối.');

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Hệ thống đang xử lý thao tác khác, thử lại sau ít giây.');
  try {
    if (source === 'trip') return tripDecide_(id, action, comment, user);
    if (source === 'sample') return sampleDecide_(id, action, comment, user);
    throw new Error('Luồng không hợp lệ: ' + source);
  } finally {
    lock.releaseLock();
  }
}

// ---------------- helpers ----------------

function requireApprover_() {
  var email = '';
  try { email = normEmail_(Session.getActiveUser().getEmail()); } catch (e) { email = ''; }
  if (!email) throw new Error('Không xác định được tài khoản. Hãy đăng nhập bằng email @' + PRIMARY_DOMAIN + ' (chỉ 1 tài khoản Google trên trình duyệt).');
  var ok = APPROVERS.some(function (a) { return normEmail_(a) === email; });
  if (!ok) throw new Error('Tài khoản ' + email + ' không có quyền phê duyệt trên web app này.');
  return email;
}

function normEmail_(e) {
  e = String(e || '').toLowerCase().trim();
  return e.replace('@' + ALT_DOMAIN, '@' + PRIMARY_DOMAIN);
}

function uniqEmails_(list, exclude) {
  var seen = {}, out = [];
  (exclude || []).forEach(function (x) { seen[normEmail_(x)] = true; });
  list.forEach(function (raw) {
    String(raw || '').split(/[;,]/).forEach(function (p) {
      var e = normEmail_(p);
      if (e && e.indexOf('@') > 0 && !seen[e]) { seen[e] = true; out.push(e); }
    });
  });
  return out;
}

function fmtDate_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) {
    return Utilities.formatDate(v, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy');
  }
  return String(v === null || v === undefined ? '' : v).trim();
}

function monthKey_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) {
    return Utilities.formatDate(v, 'Asia/Ho_Chi_Minh', 'yyyyMM');
  }
  return String(v === null || v === undefined ? '' : v).trim();
}

function normStatus_(s) { return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(); }

function esc_(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Bảng HTML đơn giản cho email. rows: [[nhãn, giá trị], ...] */
function mailTable_(rows) {
  return '<table style="border-collapse:collapse;font:14px Arial,sans-serif">' + rows.map(function (r) {
    return '<tr><td style="padding:6px 10px;border:1px solid #ddd;background:#f6f6f6;font-weight:bold;vertical-align:top">'
      + esc_(r[0]) + '</td><td style="padding:6px 10px;border:1px solid #ddd;white-space:pre-wrap">' + esc_(r[1]) + '</td></tr>';
  }).join('') + '</table>';
}

function sendMail_(to, cc, subject, html) {
  if (!to.length) throw new Error('không có địa chỉ người nhận');
  var opts = { htmlBody: html, name: SENDER_NAME };
  if (cc.length) opts.cc = cc.join(',');
  MailApp.sendEmail(to.join(','), subject, '', opts);
}

function sheetLink_(spreadsheetId, gid, row) {
  return 'https://docs.google.com/spreadsheets/d/' + spreadsheetId + '/edit' + (gid !== undefined ? '#gid=' + gid + (row ? '&range=A' + row : '') : '');
}
