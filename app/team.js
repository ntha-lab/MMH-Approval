// ============================================================
// MMH Approval — HOD duyệt chi phí · PO của tôi · Đề xuất PO · Người dùng
// Mọi thao tác ghi Sheet / gửi email do CỔNG CHUNG làm, đúng như script gốc của file chi phí (xem MMH-BACK-END/gateway/src/Expense.js).
// Dùng chung tiện ích của index.html (esc, toast, vnd, short, col, ini, store, PAGE …).
// ============================================================
var TEAM = null, TEAM_STALE = false, PO = null, PO_RID = '', HODSEL = {};
var TEAM_PAGES = { hod: 1, mine: 1, po: 1, users: 1, actual: 1, overview: 1, budget: 1, pl: 1 }, ACTF = 'over', ACTPIC = '', ACTOPEN = {}, OVP = 'fy', OVFROM = '', OVTO = '', OVOPEN = {};

function isDir() { return !!(ME && ME.full); }
function navHtml() {
  if (!ME) return '';
  var t = TEAM || cachedTeam() || {}, nHod = (t.hod || []).filter(function (x) { return x.canHod; }), nDocs = docsOf(nHod).length;
  var items = isDir()
    ? [['inbox', '👑 Director duyệt', DATA && DATA.pending ? DATA.pending.length : ''], ['hod', '🧑‍💼 HOD duyệt', nDocs || ''], ['actual', '🧾 Thực tế', nAct() || ''], ['overview', '📊 Tổng quan', ''], ['mine', '📄 PO của tôi', ''], ['po', '＋ Đề xuất PO', ''], ['users', '👥 Người dùng', '']]
    : [['hod', '🧑‍💼 Chờ tôi duyệt', nDocs || ''], ['actual', '🧾 Thực tế', nAct() || ''], ['overview', '📊 Tổng quan', ''], ['mine', '📄 PO của tôi', ''], ['po', '＋ Đề xuất PO', '']];
  var bn = typeof budgetNav === 'function' ? budgetNav() : [], at = items.map(function (i) { return i[0]; }).indexOf('overview') + 1;
  items = items.slice(0, at).concat(bn, items.slice(at));
  if (isDir()) items.push(['rules', '📏 Định mức chi phí', '']);
  var GRP = { inbox: 'Phê duyệt', hod: 'Phê duyệt', actual: 'Phê duyệt', overview: 'Báo cáo', budget: 'Báo cáo', pl: 'Báo cáo', mine: 'Của tôi', po: 'Của tôi', users: 'Quản trị', rules: 'Quản trị' }, last = '';
  return '<div class="wrap nav">' + items.map(function (i) {
    var g = GRP[i[0]] || '', hd = g && g !== last ? '<div class="ng">' + g + '</div>' : ''; last = g || last;
    return hd + '<button class="' + (PAGE === i[0] ? 'on' : '') + '" onclick="go(\'' + i[0] + '\')">' + '<span>' + i[1].replace(/^[^A-Za-zÀ-ỹĐđ]+/, '') + '</span>' + (i[2] !== '' ? '<b>' + i[2] + '</b>' : '') + '</button>';
  }).join('') + '<span class="me">' + esc(ME.name || ME.pic || '') + ' · ' + (isDir() ? 'Director' : 'HOD') + '</span></div>';
}
function paintNav() { var n = document.getElementById('nav'); if (n) n.innerHTML = navHtml(); var on = n && n.querySelector('button.on span'), t = document.getElementById('ptitle'); if (t) t.textContent = on ? on.textContent : ''; }
function go(p) {
  if (typeof sideOpen === 'function') sideOpen(false);
  if (p === 'inbox') { PAGE = 'inbox'; paintNav(); load(); return; }
  if (p === 'rules') { rulesView(); return; }
  PAGE = p; paintNav(); document.getElementById('bulk').hidden = true;
  if (p === 'hod' || p === 'mine' || p === 'actual' || p === 'overview') teamLoad(); else if (p === 'po') poView(); else if (p === 'users') usersView();
  else if (p === 'budget') budgetView(); else if (p === 'pl') plView();
}

// ---------- dữ liệu HOD / PO của tôi ----------
function teamLoad(force) {
  if (!TEAM) { TEAM = cachedTeam(); if (TEAM) { TEAM_STALE = true; teamRender(); } }
  if (!force && TEAM && TEAM.fresh && Date.now() - TEAM.at < 90 * 1000) { TEAM_STALE = false; sync(); teamRender(); return Promise.resolve(); }
  if (!TEAM) document.getElementById('main').innerHTML = '<div class="loading">Đang đọc các file chi phí…</div>';
  TEAM_STALE = true; sync();
  return teamInbox().then(function (d) {
    d.at = Date.now(); d.fresh = 1; TEAM = d; TEAM_STALE = false; sync(); paintNav();
    if (!isDir()) badge({ pending: docsOf(d.hod.filter(function (x) { return x.canHod; })).map(function (g) { return { source: 'expense', id: g.key, pic: g.pic, desc: g.lines[0].desc }; }) });
    if (PAGE === 'hod' || PAGE === 'mine' || PAGE === 'actual' || PAGE === 'overview') teamRender();
    if (d.errors && d.errors.length) toast('Không đọc được: ' + d.errors.join('; '), true);
  }).catch(function (e) { TEAM_STALE = false; sync(); toast(e.message || String(e), true); });
}
function docsOf(list) {
  var m = {}, order = [];
  (list || []).forEach(function (x) { var k = x.backend + '|' + x.docNo; if (!m[k]) { m[k] = { key: k, backend: x.backend, file: x.file, docNo: x.docNo, docType: x.docType, pic: x.pic, date: x.date, hod: x.hod, canHod: x.canHod, lines: [] }; order.push(k); } m[k].lines.push(x); });
  return order.map(function (k) { return m[k]; });
}
function sumCur(lines, f) { var t = {}; lines.forEach(function (l) { t[l.cur] = (t[l.cur] || 0) + (Number(l[f]) || 0); }); return Object.keys(t).filter(function (c) { return t[c]; }).map(function (c) { return Math.round(t[c]).toLocaleString('vi-VN') + ' ' + c; }).join(' + ') || '0'; }
function teamRender() { if (PAGE === 'hod') hodRender(); else if (PAGE === 'mine') mineRender(); else if (PAGE === 'actual') actualRender(); else if (PAGE === 'overview') overviewRender(); }

// ---------- HOD duyệt ----------
function hodRender() {
  var docs = docsOf(TEAM.hod), mineDocs = docs.filter(function (d) { return d.canHod; }), other = docs.filter(function (d) { return !d.canHod; });
  var h = '<section class="team"><div class="thead"><h2>' + (isDir() ? 'Đề xuất chi phí đang chờ HOD' : 'Chi phí chờ tôi duyệt (HOD)') + '</h2>'
    + '<span class="note">' + mineDocs.length + ' chứng từ chờ bạn' + (isDir() ? ' · ' + other.length + ' chờ HOD khác' : '') + '</span>'
    + '<button class="btn" onclick="teamLoad(true)">↻ Làm mới</button></div>'
    + '<p class="help">Duyệt ở đây = bấm "Submit HOD Decisions" trên Sheet: ghi HOD Approval (AH), ghi chú (AI), số tiền duyệt (AJ) rồi gửi email cho Director (CC PIC). '
    + 'Từ chối: ghi lý do, mở khoá dòng để PIC sửa và đề xuất lại, gửi email cho PIC.</p>';
  if (!docs.length) h += '<div class="empty"><b>Không có chi phí nào chờ HOD duyệt 🎉</b></div>';
  h += mineDocs.map(hodCard).join('');
  if (other.length) {
    var byHod = {}, ho = []; other.forEach(function (d) { var k = hodName(d.hod); if (!byHod[k]) { byHod[k] = []; ho.push(k); } byHod[k].push(d); });
    h += ho.map(function (k) { return '<h3 class="sub2">Nhóm ' + esc(k) + ' — đang chờ HOD duyệt (chỉ xem) · ' + byHod[k].length + ' chứng từ</h3>' + byHod[k].map(hodCard).join(''); }).join('');
  }
  var done = docsOf(TEAM.done || []).slice(-15).reverse();
  if (done.length) h += '<h3 class="sub2">Tôi đã xử lý gần đây</h3><div class="tbx"><table class="grid"><thead><tr><th>Chứng từ</th><th>PIC</th><th>Nội dung</th><th class="num">Duyệt</th><th>HOD</th><th>Director</th></tr></thead><tbody>'
    + done.map(function (d) { var l = d.lines[0]; return '<tr><td class="no"><div class="dn">' + noHtml(d.docNo) + '</div></td><td>' + esc(d.pic) + '</td><td>' + esc(d.lines.map(function (x) { return x.desc; }).join(' · ')) + '</td><td class="num">' + esc(sumCur(d.lines, 'apr')) + '</td><td>' + stTag(l.hodSt) + '</td><td>' + stTag(l.dir === 'Not yet' ? '' : l.dir) + '</td></tr>'; }).join('')
    + '</tbody></table></div>';
  document.getElementById('main').innerHTML = h + '<div class="spacer"></div></section>';
}
function hodName(e) { var u = String(e || '').toLowerCase(); return /tt\.tuyen/.test(u) ? 'Tuyên (tt.tuyen)' : /vtt\.hoa/.test(u) ? 'Hòa (vtt.hoa)' : /nt\.ha/.test(u) ? 'Nguyen Ha' : (e || '?'); }
function stTag(s) { s = s || ''; return s === 'Approved' ? '<span class="st ok">Đã duyệt</span>' : s === 'Rejected' ? '<span class="st no">Từ chối</span>' : '<span class="st w">Chờ</span>'; }
function hodCard(d) {
  var k = d.key.replace(/'/g, "\\'"), can = d.canHod;
  return '<div class="doc' + (can ? '' : ' ro') + '"><div class="dh"><div><span class="type expense">₫ ' + esc(d.docType) + '</span> <b class="dno">' + esc(d.docNo) + '</b>'
    + '<div class="note">' + esc(d.pic) + ' · đề xuất ' + esc(d.date) + ' · ' + esc(String(d.file || '').replace(/^\d+\.\s*/, '')) + (can ? '' : ' · <b>chờ HOD: ' + esc(d.hod) + '</b>') + '</div></div>'
    + '<div class="num"><b>' + esc(sumCur(d.lines, 'amount')) + '</b><div class="note">' + d.lines.length + ' dòng</div>' + teamRisk(d) + '</div></div>'
    + teamReviewHtml(d)
    + '<div class="scroll"><table class="lines"><tr><th>Dòng</th><th>Nội dung</th><th>SL</th><th style="text-align:right">Đơn giá</th><th style="text-align:right">Thành tiền</th><th>Ngày cần</th><th>Loại chi phí · Thanh toán · NCC</th>' + (can ? '<th style="text-align:right">Số tiền duyệt</th>' : '') + '</tr>'
    + d.lines.map(function (l) {
      return '<tr><td>' + l.row + '</td><td>' + esc(l.desc) + '</td><td>' + esc((l.qty + ' ' + l.unit).trim()) + '</td><td style="text-align:right;white-space:nowrap">' + Math.round(l.price).toLocaleString('vi-VN') + '</td>'
        + '<td style="text-align:right;white-space:nowrap">' + Math.round(l.amount).toLocaleString('vi-VN') + ' ' + esc(l.cur) + '</td><td>' + esc(l.required) + '</td>'
        + '<td class="note">' + esc([l.exp, l.pay, l.sup].filter(Boolean).join(' · ')) + '</td>'
        + (can ? '<td style="text-align:right"><input class="amt" inputmode="numeric" id="amt-' + esc(d.backend) + '-' + l.row + '" value="' + Math.round(l.amount).toLocaleString('vi-VN') + '" onblur="this.value=money(this.value)?Math.round(money(this.value)).toLocaleString(\'vi-VN\'):\'0\'"></td>' : '') + '</tr>';
    }).join('') + '</table></div>'
    + (can ? '<div class="act"><input id="cmt-' + esc(d.key) + '" placeholder="Ghi chú HOD (bắt buộc khi từ chối)"><button class="btn ap" onclick="hodAct(\'' + k + '\',\'approve\',this)">✓ Duyệt</button><button class="btn rj" onclick="hodAct(\'' + k + '\',\'reject\',this)">✕ Từ chối</button></div>' : '')
    + '</div>';
}
function teamRv(d) { return TEAM && TEAM.reviews ? TEAM.reviews[d.key] : null; }
function teamRisk(d) {
  var r = teamRv(d); if (!r) return TEAM_STALE ? '<span class="rk wait">Đang rà soát…</span>' : '';
  var n = r.checks.filter(function (c) { return c.lv === 'high' || c.lv === 'mid'; }).length;
  return '<span class="rk ' + r.lv + '">' + (r.lv === 'high' ? '⛔ Rủi ro cao · ' + n : r.lv === 'mid' ? '⚠ Cần xem · ' + n : '✓ Rủi ro thấp') + '</span>';
}
function teamReviewHtml(d) { var r = teamRv(d); return r ? reviewHtml(r) + refsHtml(r.refs) : ''; }
function hodAct(key, action, btn) {
  var d = docsOf(TEAM.hod).filter(function (x) { return x.key === key; })[0]; if (!d) return;
  var cmt = (document.getElementById('cmt-' + key) || {}).value || ''; cmt = cmt.trim();
  if (action === 'reject' && !cmt) { toast('Cần ghi lý do vào ô "Ghi chú HOD" trước khi Từ chối.', true); return; }
  var dec = d.lines.map(function (l) { var el = document.getElementById('amt-' + d.backend + '-' + l.row); return { row: l.row, action: action, comment: cmt, amount: el ? money(el.value) : l.amount }; });
  var tot = dec.reduce(function (s, x) { return s + (x.amount || 0); }, 0);
  var rv = teamRv(d), warn = action === 'approve' && rv && rv.lv !== 'low' ? '⚠ RÀ SOÁT:\n - ' + rv.checks.filter(function (c) { return c.lv === 'high' || c.lv === 'mid'; }).map(function (c) { return c.t; }).join('\n - ') + '\n\n' : '';
  if (!confirm(warn + (action === 'approve' ? 'Duyệt ' : 'Từ chối ') + d.docType + ' ' + d.docNo + ' (' + d.pic + ')' + (action === 'approve' ? '\nSố tiền duyệt: ' + Math.round(tot).toLocaleString('vi-VN') + ' ' + (d.lines[0].cur || '') : '\nLý do: ' + cmt) + '\n\nGhi vào Sheet và gửi email ngay?')) return;
  var bs = btn.parentNode.querySelectorAll('button'); bs.forEach(function (b) { b.disabled = true; }); btn.textContent = 'Đang xử lý…';
  hodDecide(d.backend, dec).then(function (r) {
    toast((r.approved ? '✅ Đã duyệt ' + r.approved + ' dòng. ' : '') + (r.rejected ? '❌ Đã từ chối ' + r.rejected + ' dòng. ' : '') + (r.skipped ? '\nℹ️ ' + r.skipped + ' dòng đã được xử lý trước đó.' : '') + (r.mail && r.mail.length ? '\n' + r.mail.join('\n') : ''), !r.approved && !r.rejected);
    teamLoad(true);
  }).catch(function (e) { bs.forEach(function (b) { b.disabled = false; }); btn.textContent = action === 'approve' ? '✓ Duyệt' : '✕ Từ chối'; toast(e.message || String(e), true); });
}

// ---------- PO của tôi ----------
function mineRender() {
  var docs = docsOf(TEAM.mine).reverse();
  var h = '<section class="team"><div class="thead"><h2>PO / Travel Bill của tôi</h2><span class="note">' + docs.length + ' chứng từ trong 4 tháng gần đây</span>'
    + '<button class="btn" onclick="teamLoad(true)">↻ Làm mới</button><button class="btn pr" onclick="go(\'po\')">＋ Đề xuất PO</button></div>';
  if (!docs.length) h += '<div class="empty"><b>Chưa có đề xuất nào</b>Bấm “＋ Đề xuất PO” để tạo mới.</div>';
  else h += '<div class="tbx"><table class="grid"><thead><tr><th>Chứng từ</th><th>Nội dung</th><th class="num">Số tiền</th><th>Tiến trình</th></tr></thead><tbody>'
    + docs.map(function (d) {
      var l = d.lines[0], st = l.st === 'Proposed', rej = d.lines.filter(function (x) { return x.hodSt === 'Rejected' || x.dir === 'Rejected'; });
      var steps = '<div class="steps"><span class="' + (st || rej.length ? 'ok' : '') + '">Đề xuất</span><span class="' + (l.hodSt === 'Approved' ? 'ok' : l.hodSt === 'Rejected' ? 'no' : '') + '">HOD</span><span class="' + (l.dir === 'Approved' ? 'ok' : l.dir === 'Rejected' ? 'no' : '') + '">Director</span></div>';
      var note = rej.length ? '<div class="note" style="color:var(--bad)">' + esc(rej.map(function (x) { return (x.hodSt === 'Rejected' ? 'HOD: ' + x.hodC : 'Director: ' + x.dirC); }).filter(Boolean)[0] || 'Bị từ chối') + '</div>'
        : !st ? '<div class="note">Chưa đề xuất (đang soạn trên Sheet)</div>' : '';
      return '<tr><td class="no"><span class="type expense">₫ ' + esc(d.docType) + '</span><div class="dn">' + noHtml(d.docNo) + '</div></td><td><div class="ttl">' + esc(d.lines.map(function (x) { return x.desc; }).join(' · ')) + '</div><div class="sub">' + esc(l.exp || '') + (d.lines.length > 1 ? ' · ' + d.lines.length + ' dòng' : '') + '</div>'
        + (l.folder ? '<a class="lk" href="' + esc(l.folder) + '" target="_blank" rel="noopener">📁 Thư mục chứng từ</a>' : '') + '</td>'
        + '<td class="num"><b>' + esc(sumCur(d.lines, l.dir === 'Approved' || l.hodSt === 'Approved' ? 'apr' : 'amount')) + '</b></td><td>' + steps + note + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  document.getElementById('main').innerHTML = h + '<div class="spacer"></div></section>';
}

// ---------- Đề xuất PO ----------
function poView() {
  document.getElementById('main').innerHTML = '<div class="loading">Đang lấy danh mục từ file chi phí của bạn…</div>';
  poInfo().then(function (info) {
    PO = { info: info, docType: 'PO', no: info.nextNo.PO, date: info.today, required: info.today, expMonth: '', lines: [poLine(info)] };
    PO_RID = 'po-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    poRender();
  }).catch(function (e) { document.getElementById('main').innerHTML = '<div class="empty"><b>Không mở được form đề xuất</b>' + esc(e.message || e) + '</div>'; });
}
function poLine(info, prev) { return { desc: '', qty: '1', unit: prev ? prev.unit : 'lần', price: '', expType: prev ? prev.expType : '', payType: prev ? prev.payType : info.payTypes[0], supplier: prev ? prev.supplier : '' }; }
function poMonth() { return PO.expMonth || String(PO.required || PO.date).slice(0, 7).replace('-', ''); }
function poNo() { return PO.docType + '/' + PO.info.pic + '-' + PO.no + '-' + String(PO.date).replace(/-/g, ''); }
function poRender() {
  var I = PO.info, opt = function (list, v, ph) { return (ph ? '<option value="">' + esc(ph) + '</option>' : '') + list.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join(''); };
  var who = I.role === 'director' ? 'Bạn là Director: đề xuất sẽ <b>tự duyệt cả HOD & Director</b>, tạo thư mục chứng từ và gửi email "Director Expense Plan" cho kế toán.'
    : I.role === 'hod' ? 'Bạn kiêm HOD: đề xuất sẽ <b>tự duyệt cấp HOD</b> và gửi email cho Director để duyệt cuối.' : 'Đề xuất sẽ gửi email cho HOD của bạn để duyệt.';
  var tot = PO.lines.reduce(function (s, l) { return s + money(l.qty) * money(l.price); }, 0);
  var h = '<section class="team"><div class="thead"><h2>Đề xuất PO / Travel Bill</h2><span class="note">File: ' + esc(String(I.file || I.backend).replace(/^\d+\.\s*/, '')) + ' · PIC: <b>' + esc(I.pic) + '</b></span></div>'
    + '<p class="help">' + who + ' App ghi dòng mới vào tab Expense Approval (chỉ các cột nhập tay, công thức giữ nguyên) rồi bấm "Confirm Proposal" giống hệt trên Sheet.</p>'
    + '<div class="form"><label>Loại chứng từ<select onchange="PO.docType=this.value;PO.no=PO.info.nextNo[this.value];poRender()">' + opt(I.docTypes, PO.docType) + '</select></label>'
    + '<label>No.<input inputmode="numeric" value="' + esc(PO.no) + '" oninput="PO.no=this.value;poPaintNo()"></label>'
    + '<label>Ngày đề xuất<input type="date" value="' + esc(PO.date) + '" onchange="PO.date=this.value;poPaintNo()"></label>'
    + '<label>Ngày cần (Required date)<input type="date" value="' + esc(PO.required) + '" onchange="PO.required=this.value;poPaintNo()"></label>'
    + '<label>Tháng ghi nhận chi phí<input inputmode="numeric" placeholder="yyyyMM" value="' + esc(PO.expMonth) + '" oninput="PO.expMonth=this.value" id="po-em"></label>'
    + '<div class="docno">Số chứng từ: <b id="po-no">' + esc(poNo()) + '</b> · Tỷ giá: ' + esc(I.rate || '—') + '</div></div>'
    + '<div class="pls">' + PO.lines.map(function (l, i) {
      var f = function (k, lb, ph, cls, im) { return '<label class="' + (cls || '') + '">' + lb + '<input' + (im ? ' inputmode="' + im + '"' : '') + ' placeholder="' + esc(ph || '') + '" value="' + esc(l[k]) + '" oninput="PO.lines[' + i + '].' + k + '=this.value;poPaintTot()"></label>'; };
      return '<div class="pl"><div class="pn">' + (i + 1) + (PO.lines.length > 1 ? '<button class="mini x" title="Xoá dòng" onclick="PO.lines.splice(' + i + ',1);poRender()">✕</button>' : '') + '</div>'
        + f('desc', 'Nội dung', 'vd Công tác HCM 5-7/12 - công tác phí', 'd') + f('qty', 'SL', '', 'q', 'decimal') + f('unit', 'Đơn vị', 'lần', 'u') + f('price', 'Đơn giá (VND)', '', 'p', 'numeric')
        + '<div class="lt"><span>Thành tiền</span><b id="po-lt-' + i + '">' + (money(l.qty) * money(l.price) ? Math.round(money(l.qty) * money(l.price)).toLocaleString('vi-VN') : '—') + '</b></div>'
        + '<label class="e">Loại chi phí<select onchange="PO.lines[' + i + '].expType=this.value">' + opt(I.expTypes, l.expType, '— chọn —') + '</select></label>'
        + '<label class="y">Thanh toán<select onchange="PO.lines[' + i + '].payType=this.value">' + opt(I.payTypes, l.payType) + '</select></label>'
        + f('supplier', 'Nhà cung cấp', '', 's') + '</div>';
    }).join('') + '</div>'
    + '<div class="act" style="margin-top:12px"><button class="btn" onclick="PO.lines.push(poLine(PO.info,PO.lines[PO.lines.length-1]));poRender()">＋ Thêm dòng</button>'
    + '<span class="sp"></span><span>Tổng: <b id="po-tot">' + Math.round(tot).toLocaleString('vi-VN') + ' VND</b></span><button class="btn pr" id="po-send" onclick="poSend()">Gửi đề xuất</button></div>'
    + (I.recent && I.recent.length ? '<h3 class="sub2">Đề xuất gần đây của bạn trong file này</h3><div class="note">' + docsOf(I.recent).reverse().map(function (d) { return esc(d.docNo) + ' — ' + esc(d.lines.map(function (x) { return x.desc; }).join(' · ')); }).join('<br>') + '</div>' : '')
    + '<div class="spacer"></div></section>';
  document.getElementById('main').innerHTML = h;
  var em = document.getElementById('po-em'); if (em && !PO.expMonth) em.placeholder = poMonth() + ' (theo ngày cần)';
}
function poPaintNo() { var e = document.getElementById('po-no'); if (e) e.textContent = poNo(); var m = document.getElementById('po-em'); if (m && !PO.expMonth) m.placeholder = poMonth() + ' (theo ngày cần)'; }
function poPaintTot() {
  var t = 0; PO.lines.forEach(function (l, i) { var v = money(l.qty) * money(l.price); t += v; var c = document.getElementById('po-lt-' + i); if (c) c.textContent = v ? Math.round(v).toLocaleString('vi-VN') : '—'; });
  var e = document.getElementById('po-tot'); if (e) e.textContent = Math.round(t).toLocaleString('vi-VN') + ' VND';
}
function poSend() {
  var I = PO.info, errs = [];
  PO.lines.forEach(function (l, i) { var t = 'Dòng ' + (i + 1) + ': ';
    if (!l.desc.trim()) errs.push(t + 'thiếu nội dung'); if (!(money(l.qty) > 0)) errs.push(t + 'số lượng'); if (!l.unit.trim()) errs.push(t + 'đơn vị');
    if (!(money(l.price) > 0)) errs.push(t + 'đơn giá'); if (!l.expType) errs.push(t + 'chưa chọn loại chi phí'); });
  if (!(parseInt(PO.no, 10) > 0)) errs.push('Số "No." phải là số');
  if (!/^20\d{2}(0[1-9]|1[0-2])$/.test(poMonth())) errs.push('Tháng ghi nhận phải dạng yyyyMM');
  if (errs.length) { toast(errs.join('\n'), true); return; }
  var tot = PO.lines.reduce(function (s, l) { return s + money(l.qty) * money(l.price); }, 0);
  if (!confirm('Gửi đề xuất ' + poNo() + '\n' + PO.lines.length + ' dòng · tổng ' + Math.round(tot).toLocaleString('vi-VN') + ' VND\nTháng ghi nhận ' + poMonth() + '\n\n'
    + (I.role === 'director' ? 'Tự duyệt cả 2 cấp, tạo thư mục, email kế toán.' : I.role === 'hod' ? 'Tự duyệt cấp HOD, email Director.' : 'Email HOD để duyệt.'))) return;
  var b = document.getElementById('po-send'); b.disabled = true; b.textContent = 'Đang ghi Sheet & gửi email…';
  poAdd({ rid: PO_RID, docType: PO.docType, no: parseInt(PO.no, 10), date: PO.date, required: PO.required, expMonth: poMonth(),
    items: PO.lines.map(function (l) { return { desc: l.desc.trim(), qty: money(l.qty), unit: l.unit.trim(), price: money(l.price), expType: l.expType, payType: l.payType, supplier: l.supplier.trim() }; }) })
    .then(function (r) {
      if (!r.ok) { b.disabled = false; b.textContent = 'Gửi đề xuất'; toast('Chưa gửi được:\n' + (r.errors || []).join('\n') + (r.note ? '\n' + r.note : ''), true); if (r.rows) PO_RID = 'po-' + Date.now().toString(36); return; }
      var x = r.result || {};
      toast('✅ Đã đề xuất ' + r.docNo + ' (' + r.rows.length + ' dòng, Sheet dòng ' + r.rows.join(', ') + ').'
        + (x.autoDirector ? '\nĐã tự duyệt cả 2 cấp.' : x.autoHod ? '\nĐã tự duyệt cấp HOD, chờ Director.' : '\nChờ HOD duyệt.')
        + (x.folders && x.folders.created ? '\n📁 Đã tạo thư mục chứng từ.' : '') + (x.mail && x.mail.length ? '\n' + x.mail.join('\n') : '') + (r.repeat ? '\n(đã gửi trước đó)' : ''));
      TEAM = null; PAGE = 'mine'; paintNav(); teamLoad();
    }).catch(function (e) { b.disabled = false; b.textContent = 'Gửi đề xuất'; toast(e.message || String(e), true); });
}

// ---------- Người dùng (Director) ----------
var USERS = [], LAST_CODE = '';
function copyCode() { try { navigator.clipboard.writeText(LAST_CODE).then(function () { toast('Đã chép link và mã'); }); } catch (e) { toast('Không chép được, hãy chép tay.', true); } }
function usersView() {
  document.getElementById('main').innerHTML = '<div class="loading">Đang đọc danh sách người dùng…</div>';
  usersList().then(function (u) { USERS = u; usersRender(); }).catch(function (e) { document.getElementById('main').innerHTML = '<div class="empty"><b>Không đọc được tab “Nguoi dung”</b>' + esc(e.message || e) + '</div>'; });
}
function usersRender() {
  var h = '<section class="team"><div class="thead"><h2>Người dùng app</h2>' + (RSHEET || rulesSheetLink() ? '<a class="lk" target="_blank" rel="noopener" href="' + esc(rulesSheetLink()) + '">Mở Sheet ↗</a>' : '') + '</div>'
    + '<p class="help">Mỗi người dùng <b>mã truy cập cá nhân</b>: HOD chỉ thấy và duyệt chi phí của nhóm mình, đề xuất PO của chính mình. Mã chỉ hiện <b>một lần</b> khi cấp — '
    + 'Sheet chỉ lưu dạng mã hoá. Mất mã / nghi lộ: bấm “Cấp mã mới” (mã cũ hết hiệu lực ngay). Thêm người: điền dòng mới ở tab “Nguoi dung” của Sheet định mức.</p>'
    + '<div class="tbx"><table class="grid"><thead><tr><th>Email</th><th>Tên PIC</th><th>Vai trò</th><th>File chi phí</th><th>Mã cá nhân</th><th></th></tr></thead><tbody>'
    + USERS.map(function (u) {
      return '<tr><td>' + esc(u.email) + '</td><td>' + esc(u.pic) + '</td><td>' + esc(u.role) + '</td><td>' + esc(u.backend) + '</td><td>' + (u.hash ? '<span class="st ok">Đã cấp ' + esc(u.date) + '</span>' : '<span class="st w">Chưa cấp</span>') + '</td>'
        + '<td style="white-space:nowrap"><button class="btn" onclick="usersIssue(' + u.row + ')">' + (u.hash ? '↻ Cấp mã mới' : '🔑 Cấp mã') + '</button>' + (u.hash ? ' <button class="btn" onclick="usersRevoke(' + u.row + ')">Thu hồi</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table></div><div class="spacer"></div></section>';
  document.getElementById('main').innerHTML = h;
}
function usersIssue(row) {
  var u = USERS.filter(function (x) { return x.row === row; })[0]; if (!u) return;
  if (u.hash && !confirm('Cấp mã mới cho ' + u.email + '? Mã cũ sẽ hết hiệu lực ngay.')) return;
  userIssue(row).then(function (code) {
    var link = location.origin + location.pathname.replace(/index\.html$/, '');
    var d = document.createElement('div'); d.className = 'sheet';
    d.innerHTML = '<div class="in"><h3>🔑 Mã cho ' + esc(u.pic || u.email) + '</h3><div class="note">Gửi riêng cho ' + esc(u.email) + ' (Zalo / email). Mã chỉ hiện lần này.</div>'
      + '<div class="code">' + esc(code) + '</div><div class="note">Cách dùng: mở <b>' + esc(link) + '</b> → nhập mã vào ô “Mã truy cập” (giữ nguyên dấu gạch) → Lưu và mở. Cài app: nút 📲.</div>'
      + '<button class="bb" onclick="copyCode()">📋 Chép link + mã</button>'
      + '<button class="bb" style="background:var(--soft);color:var(--ink)" onclick="this.closest(\'.sheet\').remove()">Đóng</button></div>';
    LAST_CODE = 'MMH Approval\nLink: ' + link + '\nMã truy cập: ' + code;
    document.body.appendChild(d); usersView();
  }).catch(function (e) { toast(e.message || String(e), true); });
}
function usersRevoke(row) {
  var u = USERS.filter(function (x) { return x.row === row; })[0]; if (!u || !confirm('Thu hồi mã của ' + u.email + '? Người này sẽ không mở được app nữa.')) return;
  userRevoke(row).then(function () { toast('Đã thu hồi mã của ' + u.email); usersView(); }).catch(function (e) { toast(e.message || String(e), true); });
}

// ---------- 🧾 THỰC TẾ so với PHÊ DUYỆT ----------
// Chứng từ Director đã duyệt (13 tháng): so Amount Approval (AJ) với Actual Amount (V, phần AFTER PURCHASE).
//   vượt duyệt ⛔ · tiêu ít hơn 🔽 (cũng cần review) · quá ngày cần (N) mà chưa có thực tế ⏰
var EXP_CODE = { '19': 'Lương bổ sung / tài trợ', '29': 'Tổ chức sự kiện', '31': 'Quảng cáo online', '33': 'POSM / ấn phẩm', '34': 'Nghiên cứu thị trường', '36': 'Vật tư workshop',
  '39': 'Công tác (VN)', '41': 'Vé máy bay', '56': 'Thiết bị / đồng phục / khám SK', '57': 'Chi phí khác / tiếp khách', '60': 'Đi lại / vận chuyển', '6': 'Đồng phục (G&A)', '18': 'Chi phí khác (G&A)', '27': 'Phần mềm' };
function actRows() {
  return ((TEAM && TEAM.act) || []).map(function (a) { return { backend: a[0], row: a[1], docNo: a[2], docType: a[3], pic: a[4], hod: a[5], date: a[6], required: a[7], month: String(a[8] || ''), desc: a[9],
    cur: String(a[10] || 'VND').toUpperCase(), est: +a[11] || 0, apr: +a[12] || 0, act: +a[13] || 0, actQty: a[14], actPrice: +a[15] || 0, payReq: a[16], pay: a[17], hard: a[18], acc: a[19], code: String(a[20] || ''), stage: a[21] }; });
}
function dmy(s) { var m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!m) return null; var d = new Date(+m[3], m[2] - 1, +m[1]); return d.getMonth() === m[2] - 1 ? d : null; }
function actDocs() {
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var m = {}, order = [];
  actRows().filter(function (l) { return l.stage === 'dir'; }).forEach(function (l) { var k = l.backend + '|' + l.docNo; if (!m[k]) { m[k] = { key: k, backend: l.backend, docNo: l.docNo, docType: l.docType, pic: l.pic, hod: l.hod, date: l.date, cur: l.cur, lines: [] }; order.push(k); } m[k].lines.push(l); });
  return order.map(function (k) {
    var d = m[k], req = null;
    d.apr = d.lines.reduce(function (s, l) { return s + (l.apr || l.est); }, 0);
    d.act = d.lines.reduce(function (s, l) { return s + l.act; }, 0);
    d.miss = d.lines.filter(function (l) { return !(l.act > 0); });
    d.lines.forEach(function (l) { var r = dmy(l.required) || dmy(l.date); if (r && (!req || r > req)) req = r; });
    d.req = req; d.reqText = req ? ('0' + req.getDate()).slice(-2) + '/' + ('0' + (req.getMonth() + 1)).slice(-2) + '/' + req.getFullYear() : '';
    d.late = req ? Math.round((today - req) / 864e5) : 0;
    var tol = Math.max(1000, d.apr * 0.001);
    d.diff = d.act - d.apr;
    d.st = d.act > d.apr + tol ? 'over' : !d.miss.length && d.act < d.apr - tol ? 'under' : d.miss.length && d.late > 0 ? 'late' : d.miss.length ? 'wait' : 'ok';
    d.sev = d.st === 'over' && (d.diff > d.apr * 0.1 || d.diff > 2e6) ? 'high' : d.st === 'over' ? 'mid' : d.st === 'late' && d.late > 30 ? 'high' : '';
    return d;
  });
}
function nAct() { if (!TEAM || !TEAM.act) return 0; return actDocs().filter(function (d) { return d.st === 'over' || d.st === 'late'; }).length; }
function money0(n, cur) { return Math.round(n).toLocaleString('vi-VN') + ' ' + (cur || 'VND'); }
function actualRender() {
  var docs = actDocs(), cnt = function (st) { return docs.filter(function (d) { return d.st === st; }); };
  var over = cnt('over'), under = cnt('under'), late = cnt('late'), ok = cnt('ok'), wait = cnt('wait');
  var sum = function (L, f) { return L.reduce(function (s, d) { return s + (d.cur === 'VND' ? f(d) : 0); }, 0); };
  var card = function (k, icon, lb, L, sub, c) { return '<div class="kpi click' + (ACTF === k ? ' kon' : '') + '" onclick="ACTF=\'' + k + '\';actualRender()"><span class="bar" style="background:' + c + '"></span><div class="lb">' + icon + ' ' + lb + '</div><div class="v">' + L.length + '</div><div class="s">' + sub + '</div></div>'; };
  var pics = {}; docs.forEach(function (d) { pics[d.pic] = 1; });
  var L = (ACTF === 'all' ? docs : cnt(ACTF)).filter(function (d) { return !ACTPIC || d.pic === ACTPIC; });
  L.sort(ACTF === 'late' ? function (a, b) { return b.late - a.late; } : function (a, b) { return Math.abs(b.diff) - Math.abs(a.diff); });
  var h = '<section class="team"><div class="thead"><h2>Thực tế so với phê duyệt</h2><span class="note">' + docs.length + ' chứng từ Director đã duyệt trong 13 tháng' + (isDir() ? '' : ' · nhóm của bạn') + '</span><button class="btn" onclick="teamLoad(true)">↻ Làm mới</button></div>'
    + '<p class="help">So <b>số tiền duyệt</b> (Amount Approval – cột AJ) với <b>số thực tế</b> (Actual Amount – cột V, phần AFTER PURCHASE) của từng chứng từ. '
    + '<b>Tiêu ít hơn</b> cũng cần xem lại (ước tính dư, tách khoản, hoặc chưa nhập đủ). <b>Quá ngày cần</b>: đã qua ngày cần (cột N) mà dòng chưa có số thực tế.</p>'
    + '<div class="kpis k4">' + card('over', '⛔', 'Thực tế VƯỢT duyệt', over, over.length ? 'vượt tổng ' + short(sum(over, function (d) { return d.diff; })) + ' ₫' : 'không có', 'var(--bad)')
    + card('under', '🔽', 'Tiêu ÍT HƠN duyệt', under, under.length ? 'thấp hơn tổng ' + short(-sum(under, function (d) { return d.diff; })) + ' ₫' : 'không có', 'var(--warn)')
    + card('late', '⏰', 'Quá ngày cần, CHƯA có thực tế', late, late.length ? 'đang treo ' + short(sum(late, function (d) { return d.apr; })) + ' ₫ đã duyệt' : 'không có', '#35506B')
    + card('ok', '✅', 'Khớp phê duyệt', ok, wait.length + ' chứng từ chưa tới ngày cần', 'var(--ok)') + '</div>'
    + '<div class="tb"><div class="seg">' + [['over', 'Vượt'], ['under', 'Ít hơn'], ['late', 'Quá hạn'], ['wait', 'Chưa tới hạn'], ['ok', 'Khớp'], ['all', 'Tất cả']].map(function (x) { return '<button class="' + (ACTF === x[0] ? 'on' : '') + '" onclick="ACTF=\'' + x[0] + '\';actualRender()">' + x[1] + '</button>'; }).join('') + '</div>'
    + '<select class="sel" onchange="ACTPIC=this.value;actualRender()"><option value="">Mọi PIC</option>' + Object.keys(pics).sort().map(function (p) { return '<option' + (p === ACTPIC ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select></div>';
  if (!L.length) h += '<div class="empty"><b>Không có chứng từ nào ở mục này</b></div>';
  else h += '<div class="tbx"><table class="grid"><thead><tr><th>Chứng từ</th><th>PIC · Nhóm</th><th>Ngày cần</th><th class="num">Duyệt</th><th class="num">Thực tế</th><th class="num">Chênh lệch</th><th>Thanh toán · Chứng từ</th></tr></thead><tbody>'
    + L.map(function (d) {
      var pct = d.apr ? Math.round(100 * d.diff / d.apr) : 0, l0 = d.lines[0], k = d.key.replace(/'/g, "\\'");
      var diff = d.st === 'late' || d.st === 'wait' ? '<span class="note">chưa có thực tế (' + d.miss.length + '/' + d.lines.length + ' dòng)</span>'
        : '<b style="color:' + (d.diff > 0 ? 'var(--bad)' : d.diff < 0 ? 'var(--warn)' : 'var(--ok)') + '">' + (d.diff > 0 ? '+' : '') + Math.round(d.diff).toLocaleString('vi-VN') + '</b><div class="note">' + (d.diff > 0 ? '+' : '') + pct + '%</div>';
      var tag = d.st === 'over' ? '<span class="rk ' + (d.sev || 'mid') + '">⛔ Vượt duyệt</span>' : d.st === 'under' ? '<span class="rk mid">🔽 Ít hơn</span>' : d.st === 'late' ? '<span class="rk ' + (d.sev || 'mid') + '">⏰ Quá ' + d.late + ' ngày</span>' : d.st === 'ok' ? '<span class="rk low">✓ Khớp</span>' : '<span class="rk wait">Chưa tới hạn</span>';
      var h2 = '<tr class="r" onclick="ACTOPEN[\'' + k + '\']=!ACTOPEN[\'' + k + '\'];actualRender()"><td class="no"><span class="type expense">₫ ' + esc(d.docType) + '</span><div class="dn">' + noHtml(d.docNo) + '</div>' + tag + '</td>'
        + '<td><span class="av"><i style="background:' + col(d.pic) + '">' + esc(ini(d.pic)) + '</i>' + esc(d.pic) + '</span><div class="note">' + esc(hodName(d.hod)) + '</div></td>'
        + '<td>' + esc(d.reqText) + '</td><td class="num">' + money0(d.apr, d.cur) + '</td><td class="num">' + (d.act ? money0(d.act, d.cur) : '<span class="note">—</span>') + '</td><td class="num">' + diff + '</td>'
        + '<td>' + payTags(d) + '</td></tr>';
      if (ACTOPEN[d.key]) h2 += '<tr class="det"><td colspan="7"><table class="lines" style="min-width:720px"><tr><th>Dòng</th><th>Nội dung</th><th style="text-align:right">Duyệt</th><th style="text-align:right">Thực tế (SL × đơn giá)</th><th style="text-align:right">Chênh</th><th>Đề nghị TT</th><th>TT · CT · KT</th></tr>'
        + d.lines.map(function (l) { var df = l.act ? l.act - (l.apr || l.est) : null;
          return '<tr' + (df > 0 ? ' class="ovl"' : '') + '><td>' + l.row + '</td><td>' + esc(l.desc) + '</td><td style="text-align:right">' + money0(l.apr || l.est, l.cur) + '</td><td style="text-align:right">' + (l.act ? money0(l.act, l.cur) + '<div class="note">' + esc(l.actQty) + ' × ' + Math.round(l.actPrice).toLocaleString('vi-VN') + '</div>' : '<span class="note">chưa nhập</span>') + '</td>'
            + '<td style="text-align:right">' + (df === null ? '' : (df > 0 ? '+' : '') + Math.round(df).toLocaleString('vi-VN')) + '</td><td>' + esc(l.payReq) + '</td><td class="note">' + esc([l.pay || '—', l.hard || '—', l.acc || '—'].join(' · ')) + '</td></tr>'; }).join('')
        + '</table><div style="margin-top:8px" class="note">File: ' + esc(d.backend) + ' · Ngày đề xuất ' + esc(d.date) + '</div></td></tr>';
      return h2;
    }).join('') + '</tbody></table></div>';
  document.getElementById('main').innerHTML = h + '<div class="spacer"></div></section>';
}
function payTags(d) {
  var all = function (f, v) { return d.lines.every(function (l) { return String(l[f] || '').toLowerCase() === v; }); };
  return '<div class="steps"><span class="' + (all('pay', 'done') ? 'ok' : '') + '" title="Z - Status of payment to supplier">Thanh toán</span><span class="' + (all('hard', 'done') ? 'ok' : '') + '" title="AA - Hard document received">Chứng từ</span><span class="' + (all('acc', 'confirm') ? 'ok' : d.lines.some(function (l) { return /request/i.test(l.acc); }) ? 'no' : '') + '" title="AB - Approval document by Accountant">Kế toán</span></div>';
}

// ---------- 📊 TỔNG QUAN theo NHÓM → THÀNH VIÊN ----------
function ymNow(off) { var d = new Date(); d.setMonth(d.getMonth() + (off || 0)); return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2); }
// Kỳ (năm tài chính) bắt đầu THÁNG 9: kỳ 68 = 09/2026–08/2027 (số kỳ = năm bắt đầu − 1958)
function fyStart(off) { var d = new Date(), y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1; return y + (off || 0); }
function ovRange() {
  var d = new Date(), y = d.getFullYear(), mo = d.getMonth() + 1, q0 = Math.floor((mo - 1) / 3) * 3 + 1, f = fyStart(0), p = fyStart(-1);
  return { m: [ymNow(0), ymNow(0), 'Tháng này'], pm: [ymNow(-1), ymNow(-1), 'Tháng trước'], q: [y + ('0' + q0).slice(-2), y + ('0' + (q0 + 2)).slice(-2), 'Quý này'],
    fy: [f + '09', (f + 1) + '08', 'Kỳ ' + (f - 1958) + ' (09/' + f + ' – 08/' + (f + 1) + ')'],
    pfy: [p + '09', (p + 1) + '08', 'Kỳ ' + (p - 1958) + ' (09/' + p + ' – 08/' + (p + 1) + ')'],
    all: ['000000', '999999', 'Từ đầu kỳ ' + (p - 1958) + ' tới nay'],
    custom: [OVFROM || '000000', OVTO || '999999', 'Từ ' + mLabel(OVFROM) + ' đến ' + mLabel(OVTO)] }[OVP] || ['000000', '999999', ''];
}
function mLabel(k) { k = String(k || ''); return k.length === 6 ? k.slice(4) + '/' + k.slice(0, 4) : '…'; }
function ovMonths() { var m = {}; actRows().forEach(function (l) { if (/^\d{6}$/.test(l.month)) m[l.month] = 1; }); return Object.keys(m).sort().reverse(); }
function ovPick(which, v) {
  if (which === 'one') { OVFROM = OVTO = v; } else if (which === 'from') { OVFROM = v; if (!OVTO || OVTO < v) OVTO = v; } else { OVTO = v; if (!OVFROM || OVFROM > v) OVFROM = v; }
  OVP = 'custom'; OVOPEN = {}; overviewRender();
}
function overviewRender() {
  var R = ovRange(), rows = actRows().filter(function (l) { return l.month >= R[0] && l.month <= R[1]; });
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var G = {}, gOrder = [];
  rows.forEach(function (l) {
    var g = hodName(l.hod), p = l.pic;
    if (!G[g]) { G[g] = { name: g, m: {}, order: [] }; gOrder.push(g); }
    var P = G[g].m[p]; if (!P) { P = G[g].m[p] = { pic: p, docs: {}, apr: 0, act: 0, actApr: 0, wait: 0, nwait: {}, late: 0, codes: {}, cur: l.cur, lines: [] }; G[g].order.push(p); }
    P.docs[l.docNo] = 1; P.lines.push(l);
    if (l.stage === 'dir') {
      var a = l.apr || l.est; P.apr += a; P.codes[l.code] = (P.codes[l.code] || 0) + a;
      if (l.act > 0) { P.act += l.act; P.actApr += a; }
      else { var r = dmy(l.required) || dmy(l.date); if (r && r < today) P.late++; }
    } else if (l.stage === 'pend' || l.stage === 'hod') { P.wait += l.est; P.nwait[l.docNo] = 1; }
  });
  var tot = { apr: 0 }; gOrder.forEach(function (g) { G[g].order.forEach(function (p) { tot.apr += G[g].m[p].apr; }); });
  var h = '<section class="team"><div class="thead"><h2>Tổng quan chi phí theo nhóm</h2><span class="note">' + esc(R[2]) + ' · theo tháng ghi nhận chi phí (cột AM)' + (isDir() ? '' : ' · nhóm của bạn') + '</span><button class="btn" onclick="teamLoad(true)">↻ Làm mới</button></div>'
    + '<div class="tb"><div class="seg">' + [['m', 'Tháng này'], ['pm', 'Tháng trước'], ['q', 'Quý này'], ['fy', 'Kỳ ' + (fyStart(0) - 1958)], ['pfy', 'Kỳ ' + (fyStart(-1) - 1958)], ['all', 'Tất cả']].map(function (x) { return '<button class="' + (OVP === x[0] ? 'on' : '') + '" onclick="OVP=\'' + x[0] + '\';OVOPEN={};overviewRender()">' + x[1] + '</button>'; }).join('') + '</div>'
    + ovSel('one', 'Tháng', OVP === 'custom' && OVFROM === OVTO ? OVFROM : '') + ovSel('from', 'Từ', OVP === 'custom' ? OVFROM : '') + ovSel('to', 'Đến', OVP === 'custom' ? OVTO : '') + '</div>';
  if (!gOrder.length) h += '<div class="empty"><b>Không có chi phí nào trong khoảng này</b></div>';
  gOrder.sort(function (a, b) { return gSum(G[b], 'apr') - gSum(G[a], 'apr'); });
  if (gOrder.length && typeof chHBars === 'function') h += ovCharts(G, gOrder, rows, R);
  gOrder.forEach(function (g, gi) {
    var grp = G[g], ps = grp.order.slice().sort(function (a, b) { return grp.m[b].apr - grp.m[a].apr; });
    var gApr = gSum(grp, 'apr'), gAct = gSum(grp, 'act'), gActApr = gSum(grp, 'actApr'), gWait = gSum(grp, 'wait'), gLate = gSum(grp, 'late');
    h += '<div class="doc" id="ovg' + gi + '"><div class="dh"><div><b class="dno">👥 Nhóm ' + esc(g) + '</b><div class="note">' + ps.length + ' thành viên · ' + (tot.apr ? Math.round(100 * gApr / tot.apr) : 0) + '% tổng đã duyệt</div></div>'
      + '<div class="num"><b>' + short(gApr) + ' ₫</b><div class="note">đã duyệt</div></div></div>'
      + '<div class="ovk"><div><span>Đã duyệt</span><b>' + short(gApr) + '</b></div><div><span>Thực tế (dòng đã nhập)</span><b>' + short(gAct) + '</b><i class="' + (gAct > gActApr ? 'up' : 'dn') + '">' + varTxt(gAct, gActApr) + '</i></div>'
      + '<div><span>Đang chờ duyệt</span><b>' + short(gWait) + '</b></div><div><span>Quá hạn chưa có thực tế</span><b' + (gLate ? ' style="color:var(--bad)"' : '') + '>' + gLate + ' dòng</b></div></div>'
      + '<div class="tbx" style="border:0"><table class="grid"><thead><tr><th>Thành viên</th><th class="num">Chứng từ</th><th style="min-width:180px">Đã duyệt</th><th class="num">Thực tế</th><th class="num">Chênh (so với duyệt)</th><th class="num">Đang chờ</th><th class="num">Quá hạn</th><th>Chi nhiều nhất</th></tr></thead><tbody>'
      + ps.map(function (p) {
        var P = grp.m[p], w = gApr ? Math.round(100 * P.apr / gApr) : 0, top = Object.keys(P.codes).sort(function (a, b) { return P.codes[b] - P.codes[a]; }).slice(0, 2);
        var ok = (g + '|' + p).replace(/'/g, "\\'"), open = OVOPEN[g + '|' + p];
        return '<tr class="r" onclick="OVOPEN[\'' + ok + '\']=!OVOPEN[\'' + ok + '\'];overviewRender()" title="Bấm để xem từng khoản chi"><td><span class="av"><i style="background:' + col(p) + '">' + esc(ini(p)) + '</i>' + esc(p) + '</span><div class="note">' + (open ? '▾ ẩn chi tiết' : '▸ xem từng khoản') + '</div></td><td class="num">' + Object.keys(P.docs).length + '</td>'
          + '<td><div class="ovbar"><i style="width:' + w + '%"></i></div><b>' + money0(P.apr, P.cur) + '</b></td><td class="num">' + (P.act ? money0(P.act, P.cur) : '—') + '</td>'
          + '<td class="num">' + (P.actApr ? '<b style="color:' + (P.act > P.actApr ? 'var(--bad)' : P.act < P.actApr ? 'var(--warn)' : 'var(--ok)') + '">' + varTxt(P.act, P.actApr) + '</b>' : '—') + '</td>'
          + '<td class="num">' + (P.wait ? money0(P.wait, P.cur) + '<div class="note">' + Object.keys(P.nwait).length + ' chứng từ</div>' : '—') + '</td>'
          + '<td class="num">' + (P.late ? '<b style="color:var(--bad)">' + P.late + '</b>' : '—') + '</td>'
          + '<td class="note">' + top.map(function (c) { return esc(EXP_CODE[c] || ('Mã ' + c)) + ' ' + short(P.codes[c]); }).join('<br>') + '</td></tr>'
          + (open ? '<tr class="det"><td colspan="8">' + ovLines(P.lines) + '</td></tr>' : '');
      }).join('') + '</tbody></table></div></div>';
  });
  h += '<p class="note">“Thực tế” và “Chênh” chỉ tính các dòng đã nhập số thực tế (cột V); “Quá hạn” = dòng đã duyệt, qua ngày cần mà chưa có thực tế. Bấm 🧾 Thực tế để xem chi tiết từng chứng từ.</p>';
  document.getElementById('main').innerHTML = h + '<div class="spacer"></div></section>';
}
// Biểu đồ tổng quan: so sánh nhóm · theo tháng (chồng theo nhóm) · theo loại chi phí
function ovCharts(G, gOrder, rows, R) {
  var T = { apr: 0, act: 0, actApr: 0, wait: 0, late: 0 };
  gOrder.forEach(function (g) { ['apr', 'act', 'actApr', 'wait', 'late'].forEach(function (f) { T[f] += gSum(G[g], f); }); });
  var band = '<div class="ovband">' + [['Đã duyệt', short(T.apr) + ' ₫', gOrder.length + ' nhóm'], ['Thực tế (dòng đã nhập)', short(T.act) + ' ₫', T.actApr ? varTxt(T.act, T.actApr) + ' so với duyệt' : ''],
    ['Đang chờ duyệt', short(T.wait) + ' ₫', ''], ['Quá hạn chưa có thực tế', T.late + ' dòng', '']].map(function (k, i) {
    return '<div><small>' + k[0] + '</small><b' + (i === 3 && T.late ? ' style="color:var(--bad)"' : '') + '>' + k[1] + '</b><span>' + esc(k[2]) + '</span></div>'; }).join('') + '</div>';
  var cmp = chHBars(gOrder.map(function (g, i) { var a = gSum(G[g], 'apr'), w = gSum(G[g], 'wait');
    return { label: 'Nhóm ' + g, sub: G[g].order.length + ' thành viên · ' + (T.apr ? Math.round(100 * a / T.apr) : 0) + '% đã duyệt', vals: [a, w], right: short(a), rsub: w ? '+ ' + short(w) + ' chờ' : '',
      click: "document.getElementById('ovg" + i + "').scrollIntoView({behavior:'smooth',block:'start'})" }; }),
    [{ name: 'Đã duyệt', color: '#35506B' }, { name: 'Đang chờ', color: '#9DBCDB' }], { fmt: short });
  var codes = {}; rows.forEach(function (l) { if (l.stage === 'dir') codes[l.code] = (codes[l.code] || 0) + (l.apr || l.est); });
  var ck = Object.keys(codes).sort(function (a, b) { return codes[b] - codes[a]; }), top = ck.slice(0, 8), other = ck.slice(8).reduce(function (s, c) { return s + codes[c]; }, 0);
  var cl = top.map(function (c) { return { label: EXP_CODE[c] || ('Mã ' + c), sub: 'Mã ' + c, vals: [codes[c]], right: short(codes[c]), rsub: T.apr ? Math.round(100 * codes[c] / T.apr) + '%' : '' }; });
  if (other) cl.push({ label: 'Các loại khác', sub: (ck.length - 8) + ' mã', vals: [other], right: short(other), rsub: T.apr ? Math.round(100 * other / T.apr) + '%' : '' });
  var byCode = cl.length ? chHBars(cl, [{ name: 'Đã duyệt', color: '#5B87B8' }], { fmt: short }) : '<p class="note">Chưa có khoản nào được Director duyệt.</p>';
  // theo tháng, chồng theo nhóm (tối đa 6 nhóm, còn lại gộp "Khác")
  var ms = {}; rows.forEach(function (l) { if (/^\d{6}$/.test(l.month)) ms[l.month] = 1; }); ms = Object.keys(ms).sort();
  var src = rows, note = esc(R[2]);
  if (ms.length < 2) { var f = fyStart(0) + '09', t = (fyStart(0) + 1) + '08'; src = actRows().filter(function (l) { return l.month >= f && l.month <= t && (isDir() || G[hodName(l.hod)]); });
    ms = {}; src.forEach(function (l) { if (/^\d{6}$/.test(l.month)) ms[l.month] = 1; }); ms = Object.keys(ms).sort(); note = 'cả kỳ ' + (fyStart(0) - 1958) + ' để thấy xu hướng'; }
  var gs = gOrder.slice(0, 6), cols = CH_SER.slice(0, 6), ser = gs.map(function (g, i) { return { name: 'Nhóm ' + g, color: cols[i], vals: ms.map(function () { return 0; }) }; });
  var oth = { name: 'Khác', color: '#DDE3EA', vals: ms.map(function () { return 0; }) };
  src.forEach(function (l) { if (l.stage !== 'dir') return; var i = ms.indexOf(l.month); if (i < 0) return; var k = gs.indexOf(hodName(l.hod)), v = l.apr || l.est; (k >= 0 ? ser[k] : oth).vals[i] += v; });
  if (oth.vals.some(Boolean)) ser.push(oth);
  var cur = ymNow(0), monthly = ms.length ? chCols(ms.map(function (m) { return { label: m.slice(4) + '/' + m.slice(2, 4), hi: m === cur, click: "ovPick('one','" + m + "')", tip: 'Xem riêng tháng ' + mLabel(m) }; }), ser, { stack: true, fmt: short, h: 190 })
    + chLeg(ser.map(function (x) { return [x.color, x.name]; })) : '<p class="note">Chưa có dữ liệu theo tháng.</p>';
  return band + '<div class="two" style="margin-bottom:6px"><div class="chp">' + chHead('So sánh các nhóm', '₫ · đã duyệt + đang chờ · bấm nhóm để xem thành viên') + cmp + chLeg([['#35506B', 'Đã duyệt'], ['#9DBCDB', 'Đang chờ duyệt']]) + '</div>'
    + '<div class="chp">' + chHead('Theo loại chi phí', '₫ · đã duyệt · top 8') + byCode + '</div></div>'
    + '<div class="chp">' + chHead('Đã duyệt theo tháng, chia theo nhóm', note + ' · bấm cột để xem riêng tháng') + monthly + '</div>'
    + '<div class="chh" style="margin-top:8px"><b>Chi tiết từng nhóm</b><span>bấm một thành viên để xem từng khoản chi</span></div>';
}
function ovSel(which, lb, v) {
  var ms = ovMonths();
  return '<label class="mpick">' + lb + '<select onchange="if(this.value)ovPick(\'' + which + '\',this.value)"><option value="">—</option>' + ms.map(function (m) { return '<option value="' + m + '"' + (m === v ? ' selected' : '') + '>' + mLabel(m) + '</option>'; }).join('') + '</select></label>';
}
// Từng khoản chi của 1 thành viên trong khoảng thời gian đang chọn
function ovLines(L) {
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var st = function (l) { return l.stage === 'dir' ? '<span class="st ok">Director duyệt</span>' : l.stage === 'hod' ? '<span class="st w">Chờ Director</span>' : l.stage === 'pend' ? '<span class="st w">Chờ HOD</span>' : '<span class="st no">Từ chối</span>'; };
  L = L.slice().sort(function (a, b) { return (dmy(b.date) || 0) - (dmy(a.date) || 0) || b.row - a.row; });
  var tA = 0, tT = 0;
  var rows = L.map(function (l) {
    var a = l.apr || l.est, r = dmy(l.required) || dmy(l.date), late = l.stage === 'dir' && !(l.act > 0) && r && r < today ? Math.round((today - r) / 864e5) : 0, df = l.act > 0 ? l.act - a : null;
    if (l.stage === 'dir') { tA += a; tT += l.act; }
    return '<tr' + (df > 0 ? ' class="ovl"' : '') + '><td style="white-space:nowrap">' + esc(l.date) + '<div class="note">ghi nhận ' + esc(mLabel(l.month)) + '</div></td><td>' + noHtml(l.docNo) + '</td><td>' + esc(l.desc) + '<div class="note">' + esc(EXP_CODE[l.code] || ('Mã ' + l.code)) + '</div></td>'
      + '<td>' + st(l) + '</td><td class="num">' + money0(a, l.cur) + '</td><td class="num">' + (l.act > 0 ? money0(l.act, l.cur) : late ? '<b style="color:var(--bad)">⏰ quá ' + late + ' ngày</b>' : '<span class="note">—</span>') + '</td>'
      + '<td class="num">' + (df === null ? '' : '<b style="color:' + (df > 0 ? 'var(--bad)' : df < 0 ? 'var(--warn)' : 'var(--ok)') + '">' + (df > 0 ? '+' : '') + Math.round(df).toLocaleString('vi-VN') + '</b>') + '</td><td>' + esc(l.required) + '</td></tr>';
  }).join('');
  return '<div class="scroll"><table class="lines" style="min-width:820px"><tr><th>Ngày đề xuất</th><th>Chứng từ</th><th>Nội dung · loại chi phí</th><th>Trạng thái</th><th style="text-align:right">Duyệt / dự kiến</th><th style="text-align:right">Thực tế</th><th style="text-align:right">Chênh</th><th>Ngày cần</th></tr>'
    + rows + '<tr style="font-weight:700"><td colspan="4" style="text-align:right">Tổng đã duyệt (' + L.filter(function (l) { return l.stage === 'dir'; }).length + ' dòng)</td><td class="num">' + money0(tA, (L[0] || {}).cur) + '</td><td class="num">' + money0(tT, (L[0] || {}).cur) + '</td><td colspan="2"></td></tr></table></div>';
}
function gSum(g, f) { return g.order.reduce(function (s, p) { return s + (g.m[p][f] || 0); }, 0); }
function varTxt(act, apr) { if (!apr) return ''; var d = act - apr; return (d > 0 ? '+' : d < 0 ? '−' : '') + short(Math.abs(d)) + ' (' + (d > 0 ? '+' : '') + Math.round(100 * d / apr) + '%)'; }
