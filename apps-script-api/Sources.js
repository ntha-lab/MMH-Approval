// ============================================================
// Đọc & ghi quyết định cho từng luồng.
// Mỗi mục trả về giao diện có dạng:
// { source, id, title, pic, when, status, waitingFor, fields:[[nhãn,giá trị]], lines:[...], link }
// ============================================================

// ---------------------- CÔNG TÁC ----------------------

function tripSheet_() {
  var s = SOURCES.trip;
  var sh = SpreadsheetApp.openById(s.spreadsheetId).getSheetByName(s.sheetName);
  if (!sh) throw new Error('không thấy tab "' + s.sheetName + '"');
  return sh;
}

function tripItem_(r, rowNo, sh) {
  var c = SOURCES.trip.col, v = function (k) { return r[c[k] - 1]; };
  return {
    source: 'trip',
    id: String(rowNo),
    title: (v('DEST') || '(chưa ghi điểm đến)') + ' · ' + fmtDate_(v('START')) + ' → ' + fmtDate_(v('FINISH')),
    pic: String(v('PIC') || ''),
    when: monthKey_(v('MONTH')),
    status: String(v('STATUS') || ''),
    comment: String(v('COMMENT') || ''),
    fields: [
      ['No.', fmtDate_(v('NO'))],
      ['Số ngày', fmtDate_(v('DAYS'))],
      ['Đi cùng', fmtDate_(v('CO'))],
      ['Mục đích', fmtDate_(v('PURPOSE'))],
      ['Kết quả mong đợi', fmtDate_(v('EXPECTED'))],
      ['Chi phí dự kiến', fmtDate_(v('COST'))],
      ['Tổng chi phí', fmtDate_(v('TOTAL_COST'))],
      ['Lịch trình', fmtDate_(v('SCHEDULE'))],
      ['Thiết bị mang theo', fmtDate_(v('EQUIPMENT'))]
    ].filter(function (f) { return f[1] !== ''; }),
    link: sheetLink_(SOURCES.trip.spreadsheetId, sh.getSheetId(), rowNo)
  };
}

function tripRead_() {
  var s = SOURCES.trip, c = s.col, sh = tripSheet_();
  var last = sh.getLastRow();
  if (last < s.firstDataRow) return { pending: [], recent: [] };
  var data = sh.getRange(s.firstDataRow, 1, last - s.firstDataRow + 1, c.EMAIL_CC).getValues();
  var pending = [], decided = [], stale = 0;
  var cutoff = new Date(Date.now() - 90 * 864e5); // chuyến bắt đầu > 90 ngày trước mà chưa duyệt: coi là tồn đọng cũ
  for (var i = 0; i < data.length; i++) {
    var r = data[i], rowNo = s.firstDataRow + i;
    if (!String(r[c.NO - 1]).trim() || !String(r[c.PIC - 1]).trim()) continue;
    var st = normStatus_(r[c.STATUS - 1]);
    if (!st) {
      var start = r[c.START - 1];
      if (start instanceof Date && start < cutoff) { stale++; continue; }
      var it = tripItem_(r, rowNo, sh); it.waitingFor = 'Director'; pending.push(it);
    } else if (st === 'approved' || st === 'rejected') decided.push(tripItem_(r, rowNo, sh));
  }
  return { pending: pending.reverse(), recent: decided.slice(-15).reverse(),
    info: stale ? stale + ' chuyến cũ (>90 ngày) chưa có trạng thái, không hiện ở đây' : '' };
}

function tripDecide_(rowId, action, comment, user) {
  var s = SOURCES.trip, c = s.col, sh = tripSheet_();
  var rowNo = parseInt(rowId, 10);
  if (!rowNo || rowNo < s.firstDataRow) throw new Error('Dòng không hợp lệ.');
  var r = sh.getRange(rowNo, 1, 1, c.EMAIL_CC).getValues()[0];
  if (!String(r[c.PIC - 1]).trim()) throw new Error('Dòng ' + rowNo + ' không còn là một chuyến công tác.');
  if (normStatus_(r[c.STATUS - 1])) return { ok: true, skipped: true, message: 'Chuyến này đã được xử lý trước đó (' + r[c.STATUS - 1] + ').' };

  var newStatus = action === 'approve' ? s.status.APPROVED : s.status.REJECTED;
  // 1) GHI SHEET TRƯỚC
  sh.getRange(rowNo, c.STATUS).setValue(newStatus);
  if (comment) sh.getRange(rowNo, c.COMMENT).setValue(comment);
  SpreadsheetApp.flush();

  var notes = [];
  // 2) Duyệt → tạo thư mục báo cáo (giống script Công tác)
  if (action === 'approve') {
    try {
      var name = String(r[c.FOLDER_NAME - 1] || '').trim();
      if (name && !String(r[c.FOLDER_LINK - 1] || '').trim()) {
        var parent = DriveApp.getFolderById(s.parentFolderId);
        var it = parent.getFoldersByName(name);
        var folder = it.hasNext() ? it.next() : parent.createFolder(name);
        sh.getRange(rowNo, c.FOLDER_LINK).setRichTextValue(
          SpreadsheetApp.newRichTextValue().setText('Open Folder').setLinkUrl(folder.getUrl()).build());
        notes.push('đã tạo thư mục báo cáo');
      }
    } catch (fe) { notes.push('⚠ chưa tạo được thư mục: ' + fe.message); }
  }

  // 3) GỬI EMAIL SAU
  var item = tripItem_(r, rowNo, sh);
  try {
    var to = uniqEmails_([r[c.EMAIL_PIC - 1]]);
    var cc = uniqEmails_([r[c.EMAIL_2 - 1], r[c.EMAIL_3 - 1], r[c.EMAIL_CC - 1], user], to);
    var verb = action === 'approve' ? 'APPROVED' : 'REJECTED';
    var html = '<p>Dear ' + esc_(item.pic) + ',</p><p>Your business trip proposal has been <b>' + verb + '</b>.</p>'
      + (comment ? '<p><b>Comment:</b> ' + esc_(comment) + '</p>' : '')
      + mailTable_([['Destination / Date', item.title]].concat(item.fields))
      + '<p><a href="' + item.link + '">Open in Google Sheet</a></p><p>MMH Approval</p>';
    sendMail_(to, cc, '[Business Trip ' + (action === 'approve' ? 'Approved' : 'Rejected') + '] ' + item.pic + ' - ' + item.title, html);
    notes.push('đã gửi email cho ' + to.join(', '));
  } catch (me) { notes.push('⚠ kết quả đã ghi nhưng email lỗi: ' + me.message); }

  return { ok: true, message: (action === 'approve' ? '✅ Đã duyệt' : '❌ Đã từ chối') + ' chuyến công tác của ' + item.pic + '. ' + notes.join('; ') };
}

// ---------------------- HÀNG MẪU ----------------------

function sampleSheet_() {
  var s = SOURCES.sample, ss = SpreadsheetApp.openById(s.spreadsheetId);
  var sh = ss.getSheets().filter(function (x) { return x.getSheetId() === s.sheetGid; })[0];
  if (!sh) throw new Error('không thấy tab có gid ' + s.sheetGid);
  return sh;
}

/** Gom các dòng theo No (giống hộp thoại duyệt của script Hàng mẫu). */
function sampleGroups_(sh) {
  var s = SOURCES.sample, c = s.col, last = sh.getLastRow();
  if (last < s.firstDataRow) return { order: [], map: {} };
  var data = sh.getRange(s.firstDataRow, 1, last - s.firstDataRow + 1, c.LAST).getValues();
  var map = {}, order = [];
  for (var i = 0; i < data.length; i++) {
    var r = data[i], no = String(r[c.NO - 1]).trim();
    if (!no) continue;
    if (!map[no]) {
      map[no] = { no: no, rows: [], status: String(r[c.STATUS - 1] || ''), pic: String(r[c.PIC - 1] || '').trim(),
        month: monthKey_(r[c.MONTH - 1]), purpose: String(r[c.PURPOSE - 1] || ''), purposeType: String(r[c.PURPOSE_TYPE - 1] || ''),
        customers: [], partner: String(r[c.PARTNER - 1] || ''), dirComment: '', mgrComment: '', total: 0, lines: [] };
      order.push(no);
    }
    var g = map[no];
    g.rows.push({ row: s.firstDataRow + i, status: String(r[c.STATUS - 1] || '') });
    var cust = String(r[c.CUSTOMER - 1] || '').trim();
    if (cust && g.customers.indexOf(cust) < 0) g.customers.push(cust);
    if (r[c.DIR_COMMENT - 1]) g.dirComment = String(r[c.DIR_COMMENT - 1]);
    if (r[c.MGR_COMMENT - 1]) g.mgrComment = String(r[c.MGR_COMMENT - 1]);
    var money = typeof r[c.TOTAL - 1] === 'number' ? r[c.TOTAL - 1] : 0;
    g.total += money;
    g.lines.push({ type: String(r[c.TYPE - 1] || ''), material: String(r[c.MATERIAL - 1] || ''),
      qty: fmtDate_(r[c.QTY - 1]), unit: String(r[c.UNIT - 1] || '').replace('#REF!', ''), money: money });
  }
  return { order: order, map: map };
}

function sampleItem_(g, sh) {
  return {
    source: 'sample',
    id: g.no,
    title: 'No ' + g.no + ' · ' + (g.customers.join(', ') || 'N/A'),
    pic: g.pic,
    when: g.month,
    status: g.status,
    comment: g.dirComment || g.mgrComment,
    fields: [
      ['Mục đích', g.purpose], ['Loại', g.purposeType], ['Đối tác', g.partner],
      ['Số dòng hàng', String(g.lines.length)],
      ['Thành tiền', g.total ? Math.round(g.total).toLocaleString('vi-VN') + ' ₫' : '']
    ].filter(function (f) { return f[1] !== ''; }),
    lines: g.lines,
    link: sheetLink_(SOURCES.sample.spreadsheetId, SOURCES.sample.sheetGid, g.rows[0].row)
  };
}

function sampleRead_() {
  var st = SOURCES.sample.status, sh = sampleSheet_(), gs = sampleGroups_(sh);
  var pending = [], recent = [], waitingHod = 0;
  gs.order.forEach(function (no) {
    var g = gs.map[no], s = normStatus_(g.status);
    if (s === normStatus_(st.HOD_APPROVED) || s.indexOf('approved by hod') === 0) {
      var it = sampleItem_(g, sh); it.waitingFor = 'Director'; pending.push(it);
    } else if (s === normStatus_(st.SENT)) {
      waitingHod++;
    } else if (s === normStatus_(st.DIR_APPROVED) || s === normStatus_(st.DIR_REJECTED)) {
      recent.push(no);
    }
  });
  recent = recent.slice(-15).reverse().map(function (no) { return sampleItem_(gs.map[no], sh); });
  return { pending: pending, recent: recent, info: waitingHod ? waitingHod + ' đề xuất đang chờ HOD duyệt cấp 1' : '' };
}

function sampleDecide_(no, action, comment, user) {
  var s = SOURCES.sample, c = s.col, st = s.status, sh = sampleSheet_();
  var g = sampleGroups_(sh).map[String(no).trim()];
  if (!g) throw new Error('Không tìm thấy đề xuất No ' + no + '.');
  var valid = g.rows.filter(function (x) {
    var v = normStatus_(x.status);
    return v === normStatus_(st.HOD_APPROVED) || v.indexOf('approved by hod') === 0;
  });
  if (!valid.length) return { ok: true, skipped: true, message: 'No ' + no + ' đã được xử lý trước đó (' + g.status + ').' };

  var newStatus = action === 'approve' ? st.DIR_APPROVED : st.DIR_REJECTED;
  // 1) GHI SHEET TRƯỚC (giống processApprovalLevel_ của script Hàng mẫu)
  valid.forEach(function (x) {
    sh.getRange(x.row, c.STATUS).setValue(newStatus);
    if (action === 'reject') sh.getRange(x.row, c.DIR_COMMENT).setValue(comment);
  });
  SpreadsheetApp.flush();

  // 2) GỬI EMAIL SAU: To = PIC + HOD, CC = kho (giống script v5.6)
  var item = sampleItem_(g, sh), note;
  try {
    var picEmail = '';
    Object.keys(s.emailMap).forEach(function (e) { if (s.emailMap[e].toLowerCase() === g.pic.toLowerCase()) picEmail = e; });
    if (!picEmail && g.pic.indexOf('@') > 0) picEmail = g.pic;
    var to = uniqEmails_([picEmail].concat(s.hodEmails), [user]);
    var cc = uniqEmails_(s.stockEmails, to);
    var custs = g.customers.join(', ') || 'N/A';
    var html = '<p><b>Dear All,</b></p>' + (action === 'approve'
        ? '<p>I hereby approve proposal No <b>' + esc_(no) + '</b> for customer <b>' + esc_(custs) + '</b>.</p>'
        : '<p>Proposal No <b>' + esc_(no) + '</b> for customer <b>' + esc_(custs) + '</b> has been rejected:</p><p style="color:#a94442"><b>' + esc_(comment) + '</b></p>')
      + '<p>Details:</p>'
      + mailTable_(g.lines.map(function (l) { return [l.type + ' · ' + l.material, l.qty + ' ' + l.unit]; }))
      + '<p><a href="' + item.link + '">Open in Google Sheet</a></p><p>Best regards,<br>Nguyen Ha</p>';
    var prefix = action === 'approve' ? '[Approved by Director]' : '[Rejected by Director]';
    sendMail_(to, cc, prefix + ' Sample Request_' + no + '_' + g.month + '_by ' + g.pic, html);
    note = 'đã gửi email cho ' + to.join(', ');
  } catch (me) { note = '⚠ kết quả đã ghi nhưng email lỗi: ' + me.message; }

  return { ok: true, message: (action === 'approve' ? '✅ Đã duyệt' : '❌ Đã từ chối') + ' đề xuất hàng mẫu No ' + no
    + ' (' + valid.length + ' dòng). ' + note };
}
