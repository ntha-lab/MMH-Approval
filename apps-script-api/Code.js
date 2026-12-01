// ============================================================
// MMH APPROVAL API — cổng dữ liệu cho app MMH Approval (GitHub Pages / điện thoại)
// App gửi POST (Content-Type: text/plain) với JSON: { key, action, ... }
//   action "inbox"  → danh sách chờ duyệt + lịch sử
//   action "decide" → { source, id, decision: "approve"|"reject", comment }
// Bảo vệ bằng khoá bí mật APP_KEY lưu trong Script Properties (Cài đặt dự án → Thuộc tính tập lệnh).
// Web app chạy bằng quyền người deploy (Director) nên đọc/ghi Sheet và gửi mail bằng tài khoản đó.
// ============================================================

function doGet() {
  return json_({ ok: true, service: 'MMH Approval API', hint: 'Dùng POST từ app MMH Approval.' });
}

function doPost(e) {
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    checkKey_(req.key);
    if (req.action === 'inbox') return json_({ ok: true, data: getInbox() });
    if (req.action === 'decide') return json_({ ok: true, data: decide(req.source, req.id, req.decision, req.comment) });
    throw new Error('action không hợp lệ');
  } catch (err) {
    return json_({ ok: false, error: err.message || String(err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function checkKey_(key) {
  var real = PropertiesService.getScriptProperties().getProperty('APP_KEY');
  if (!real) throw new Error('API chưa có APP_KEY. Vào Cài đặt dự án → Thuộc tính tập lệnh, thêm APP_KEY.');
  if (String(key || '') !== real) {
    Utilities.sleep(800); // làm chậm đoán khoá
    throw new Error('Sai mã truy cập.');
  }
}

/** Danh sách chờ duyệt + lịch sử gần đây của mọi luồng. */
function getInbox() {
  var out = { user: APPROVERS[0], sources: [], pending: [], recent: [], errors: [] };
  var readers = { trip: tripRead_, sample: sampleRead_ };
  Object.keys(SOURCES).forEach(function (key) {
    var src = { key: key, label: SOURCES[key].label };
    out.sources.push(src);
    try {
      var r = readers[key]();
      out.pending = out.pending.concat(r.pending);
      out.recent = out.recent.concat(r.recent);
      if (r.info) src.info = r.info;
    } catch (e) {
      out.errors.push(SOURCES[key].label + ': ' + e.message);
    }
  });
  return out;
}

/** Ghi quyết định của Director (người deploy) cho 1 đề xuất. */
function decide(source, id, action, comment) {
  var user = APPROVERS[0];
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
