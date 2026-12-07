// ============================================================
// MMH Approval — 💰 NGÂN SÁCH (Budget · Forecast · Actual · Approval) và 📈 P&L
// Theo MMH-SOP-012: F/A = Actual với tháng đã qua, = Forecast với tháng hiện tại & tới; Gap = F/A − Budget (USD).
// Bắt buộc giải thích khi |gap| > 10% Budget VÀ > 500 USD. Kỳ ngày 7: giải trình Actual tháng trước + Forecast tháng này;
// ngày 25: review lại Forecast tháng này.
// Mọi số đọc qua CỔNG CHUNG (xBudget… / xPL — xem MMH-BACK-END/gateway/src/Budget.js); cổng tự lọc theo quyền
// (tab "Quyen ngan sach"): Budget Owner chỉ thấy file mình, chỉ GD & Back Office Manager thấy MMH Budget tổng và P&L.
// App không chứa ID file — chỉ gọi theo backend key.
// ============================================================
var BME = null, BFILE = '', BSUB = 'report', BPER = 'fy', BREP = {}, BOPEN = {}, BKEYS = [], BROW = {}, BFC = {}, BFM = '', BFG = [], BEDIT = {}, BBUSY = false;
var PLD = null, PLPER = '', PLMODE = 'line', PLMEAS = 'fa', PLLINE = '1';
var BG_GAP_PCT = 0.10, BG_GAP_USD = 500;

(function () {
  var css = document.createElement('style');
  css.textContent = ''
    + '.bgk{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:0 0 12px}.bgk .kpi .v{font-size:24px}'
    + '@media(max-width:900px){.bgk{grid-template-columns:repeat(2,minmax(0,1fr))}.bgk .kpi.main{grid-column:1/-1}}'
    + '.bgdue{background:var(--warnbg);border:0;border-left:4px solid #EDD9A3;color:#5C4A1A;border-radius:12px;padding:10px 14px;margin:0 0 12px;font-size:13.5px}.bgdue b{color:#22384F}'
    + '.bgdue.ok{background:var(--okbg);border-left-color:#4E9A78;color:#2F6B50}'
    + '.bgfile{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.bgfile button{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:7px 12px;font-weight:600;cursor:pointer;font-size:13px}'
    + '.bgfile button.on{border-color:#35506B;background:#35506B;color:#fff}.bgfile button small{font-weight:500;opacity:.75;margin-left:4px}'
    + '.bgm{min-width:900px}.bgm th,.bgm td{text-align:right;font-variant-numeric:tabular-nums;padding:6px 8px!important;white-space:nowrap}.bgm th:first-child,.bgm td:first-child{text-align:left;position:sticky;left:0;background:var(--card)}'
    + '.bgm th.cur{background:#C8DCEF!important}.bgm th.click{cursor:pointer;text-decoration:underline dotted}.bgm td.cur{background:#EAF1F8}'
    + '.up{color:var(--bad)}.dn{color:var(--ok)}.gw{color:var(--warn)}'
    + '.bgt td.num,.bgt th.num{font-variant-numeric:tabular-nums}.bgt tr.mt>td{background:#EAF1F8;font-weight:700;color:#22384F;border-bottom:1px solid #C8DCEF}'
    + '.bgt tr.mt td.l{font-size:14px}.bgt .et{font-weight:600}.bgt .flag{display:inline-block;margin-left:6px;font-size:11.5px;font-weight:700;border-radius:99px;padding:1px 8px;background:var(--badbg);color:var(--bad)}'
    + '.bgt .flag.done{background:var(--okbg);color:var(--ok)}'
    + '.bgx{width:100%;min-height:38px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:inherit;font-size:13px;resize:vertical}'
    + '.bgdet{white-space:pre-wrap;font-size:12.5px;color:var(--ink);max-height:220px;overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px}'
    + '.bgdg{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:8px}.bgdg b{display:block;font-size:12px;color:var(--mute);margin-bottom:4px}'
    + '.bgf input{height:34px;border:1px solid var(--line);border-radius:8px;padding:0 8px;text-align:right;font-variant-numeric:tabular-nums;width:140px}.bgf input.r{width:90px}'
    + '.bgf textarea{width:100%;min-width:220px;min-height:34px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:inherit;font-size:13px;resize:vertical}'
    + '.bgf tr.chg td{background:var(--sel)}.bgf input:disabled,.bgf textarea:disabled{background:var(--soft);color:var(--mute)}'
    + '.bgsave{position:sticky;bottom:10px;display:flex;gap:10px;align-items:center;justify-content:flex-end;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 14px;margin-top:12px;box-shadow:0 6px 20px rgba(0,0,0,.08)}'
    + '.plt td.l{white-space:nowrap}.plt>thead>tr>th{position:static}.plt th.grp{text-align:center;background:#C8DCEF!important;border-bottom:0!important}.plt .bl{border-left:1px solid #C8DCEF}.plt tr.tot>td{font-weight:800;background:#F3F5F8;color:#22384F}.plt tr.click{cursor:pointer}';
  document.head.appendChild(css);
})();

// ---------- tiện ích ----------
function usd(n) { n = Math.round(n || 0); return (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US'); }
function kusd(n) { n = n || 0; return (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
function pctTxt(a, b) { return b ? (a / b * 100).toFixed(0) + '%' : '—'; }
function sgn(n, f) { return (n > 0 ? '+' : '') + (f || usd)(n); }
function bgCur() { return (BME && BME.month) || ymNow(0); }
function bgFyMonths(off) { var f = fyStart(off || 0), out = []; for (var i = 0; i < 12; i++) { var d = new Date(f, 8 + i, 1); out.push(d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2)); } return out; }
function bgMonths(p) {
  var all = bgFyMonths(0), cur = bgCur();
  if (p === 'fy') return all;
  if (p === 'ytd') return all.filter(function (m) { return m < cur; });
  var q = /^q(\d)$/.exec(p); if (q) return all.slice((q[1] - 1) * 3, q[1] * 3);
  var h = /^h(\d)$/.exec(p); if (h) return all.slice((h[1] - 1) * 6, h[1] * 6);
  if (/^\d{6}$/.test(p)) return [p];
  return all;
}
function bgPerLabel(p) {
  var ms = bgMonths(p), f = fyStart(0);
  if (p === 'fy') return 'Kỳ ' + (f - 1958) + ' (09/' + f + ' – 08/' + (f + 1) + ')';
  if (p === 'ytd') return ms.length ? 'Lũy kế ' + mLabel(ms[0]) + ' – ' + mLabel(ms[ms.length - 1]) : 'Lũy kế (chưa có tháng nào khép)';
  if (/^\d{6}$/.test(p)) return 'Tháng ' + mLabel(p);
  return p.toUpperCase() + ' · ' + mLabel(ms[0]) + ' – ' + mLabel(ms[ms.length - 1]);
}
function bgPerBar(cur, fn) {
  var ms = bgFyMonths(0), m = /^\d{6}$/.test(cur) ? cur : '';
  return '<div class="seg">' + [['fy', 'Cả kỳ'], ['h1', 'H1'], ['h2', 'H2'], ['q1', 'Q1'], ['q2', 'Q2'], ['q3', 'Q3'], ['q4', 'Q4'], ['ytd', 'Lũy kế']].map(function (x) {
    return '<button class="' + (cur === x[0] ? 'on' : '') + '" onclick="' + fn + '(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>'
    + '<label class="mpick">Tháng<select onchange="if(this.value)' + fn + '(this.value)"><option value="">—</option>' + ms.map(function (x) { return '<option value="' + x + '"' + (x === m ? ' selected' : '') + '>' + mLabel(x) + (x === bgCur() ? ' (này)' : '') + '</option>'; }).join('') + '</select></label>';
}
// "29/Viet Nam/Event organization/Advertising and Marketing/Selling" → tên "Event organization", ghi chú "Viet Nam · Advertising and Marketing"
function bgEt(et) {
  var p = String(et || '').split('/').map(function (s) { return s.trim(); }).filter(String);
  if (/^\d+$/.test(p[0] || '')) p.shift();
  if (p.length < 4) return { name: p.join(' / ') || et, sub: '' };
  return { name: p.slice(1, -2).join(' / '), sub: p[0] + ' · ' + p[p.length - 2] };
}
function bgNeedEx(r) { return Math.abs(r.gap) > BG_GAP_USD && (!r.bud || Math.abs(r.gap) > BG_GAP_PCT * Math.abs(r.bud)); }
function bgGapCls(g, bud) { if (!g) return ''; return g > 0 ? 'up' : 'dn'; }
function bgSum(rows) { return rows.reduce(function (a, r) { a.bud += r.bud; a.fc += r.fc; a.act += r.act; a.appr += r.appr; a.fa += r.fa; a.gap += r.gap; return a; }, { bud: 0, fc: 0, act: 0, appr: 0, fa: 0, gap: 0 }); }
function bgFile(k) { if (k === 'budget') return { key: 'budget', no: 0, name: 'MMH BUDGET (tổng 5 file)', pic: 'Hoa' }; return ((BME && BME.files) || []).filter(function (f) { return f.key === k; })[0] || { key: k, name: k }; }
function bgCanEdit() { return !!(BME && BME.edit && BFILE && BFILE !== 'budget'); }

// ---------- quyền (gọi sau khi biết người dùng) ----------
function cachedBme() { try { return JSON.parse(localStorage.getItem('mmh_bme') || 'null'); } catch (e) { return null; } }
function budgetInit() {
  if (!BME) BME = cachedBme();
  return gw('xBudgetMe').then(function (d) { BME = d; try { localStorage.setItem('mmh_bme', JSON.stringify(d)); } catch (e) {} paintNav(); return d; })
    .catch(function () { BME = null; try { localStorage.removeItem('mmh_bme'); } catch (e) {} paintNav(); });   // cổng chưa có chức năng ngân sách → ẩn menu
}
function budgetNav() {
  if (!BME || !BME.files || !BME.files.length) return [];
  var n = 0; Object.keys(BREP).forEach(function (k) { if (k === BFILE) n = bgTodo(BREP[k].rows).length; });
  return [['budget', '💰 Ngân sách', n || '']].concat(BME.master ? [['pl', '📈 P&L', '']] : []);
}

// ---------- 💰 NGÂN SÁCH ----------
function budgetView() {
  if (!BME) { document.getElementById('main').innerHTML = '<div class="loading">Đang kiểm tra quyền xem ngân sách…</div>'; budgetInit().then(function () { if (BME && BME.files.length) budgetView(); else bgNoAccess(); }); return; }
  if (!BME.files.length) { bgNoAccess(); return; }
  if (!BFILE || (BFILE === 'budget' && !BME.master) || (BFILE !== 'budget' && !bgFile(BFILE).no)) BFILE = BME.master ? 'budget' : BME.files[0].key;
  if (BFILE === 'budget' && BSUB === 'forecast') BSUB = 'report';
  bgLoad(false);
}
function bgNoAccess() { document.getElementById('main').innerHTML = '<section class="team"><div class="empty"><b>Bạn chưa được cấp quyền xem ngân sách.</b><div class="note">Nhờ chị Hà / Hòa thêm email của bạn vào tab “Quyen ngan sach”.</div></div></section>'; }
function bgPick(k) { BFILE = k; BOPEN = {}; if (k === 'budget' && BSUB === 'forecast') BSUB = 'report'; bgLoad(false); }
function bgSub(s) { BSUB = s; bgLoad(false); }
function bgPer(p) { BPER = p; BOPEN = {}; bgRender(); }
function bgLoad(force) {
  var k = BFILE;
  if (BSUB === 'forecast') { bgFcLoad(force); return; }
  if (BREP[k] && !force) { bgRender(); if (Date.now() - BREP[k].at < 120000) return; }
  else document.getElementById('main').innerHTML = bgHead() + '<div class="loading">Đang đọc tab Report của ' + esc(bgFile(k).name) + '…</div>';
  TEAM_STALE = true; sync();
  gw('xBudgetReport', { backend: k }).then(function (d) {
    BREP[k] = { rows: d.rows, at: Date.now() }; if (d.month && BME) BME.month = d.month;
    TEAM_STALE = false; sync(); paintNav();
    if (PAGE === 'budget' && BFILE === k && BSUB === 'report') bgRender();
  }).catch(function (e) { TEAM_STALE = false; sync(); toast(e.message || String(e), true); if (!BREP[k]) document.getElementById('main').innerHTML = bgHead() + '<div class="empty"><b>Không đọc được dữ liệu</b><div class="note">' + esc(e.message || e) + '</div></div>'; });
}
function bgHead() {
  var files = (BME.master ? [bgFile('budget')] : []).concat(BME.files);
  return '<section class="team"><div class="thead"><h2>Ngân sách chi phí</h2><span class="note">' + esc(BME.role || '') + (BME.master ? '' : ' · bạn chỉ thấy file mình phụ trách') + '</span>'
    + '<button class="btn" onclick="bgLoad(true)">↻ Làm mới</button></div>'
    + '<div class="bgfile">' + files.map(function (f) { return '<button class="' + (f.key === BFILE ? 'on' : '') + '" onclick="bgPick(\'' + f.key + '\')">' + (f.no ? f.no + '. ' : '▦ ') + esc(f.name) + '<small>' + esc(f.pic) + '</small></button>'; }).join('') + '</div>'
    + '<div class="tb"><div class="seg"><button class="' + (BSUB === 'report' ? 'on' : '') + '" onclick="bgSub(\'report\')">📋 Báo cáo Budget vs F/A</button>'
    + (BFILE !== 'budget' ? '<button class="' + (BSUB === 'forecast' ? 'on' : '') + '" onclick="bgSub(\'forecast\')">✎ ' + (bgCanEdit() ? 'Nhập Forecast' : 'Forecast') + '</button>' : '') + '</div></div>';
}
// dòng (tháng × expense type) cần giải thích: tháng đã khép hoặc tháng hiện tại, gap lớn, chưa có giải thích
function bgTodo(rows) { var cur = bgCur(); return (rows || []).filter(function (r) { return r.m <= cur && bgNeedEx(r) && !r.ex; }); }
function bgDue() {
  var d = new Date(), day = d.getDate(), prev = ymNow(-1), cur = ymNow(0), next = ymNow(1);
  var rows = (BREP[BFILE] || {}).rows || [], miss = bgTodo(rows).filter(function (r) { return r.m === prev || r.m === cur; });
  var t = day <= 7 ? '⏰ Hạn <b>ngày 7/' + cur.slice(4) + '</b>: giải trình Actual tháng ' + mLabel(prev) + ' + Forecast tháng ' + mLabel(cur) + '.'
    : day <= 25 ? '⏰ Hạn <b>ngày 25/' + cur.slice(4) + '</b>: review lại Forecast tháng ' + mLabel(cur) + '.'
    : '📅 Kỳ tới: <b>ngày 7/' + next.slice(4) + '</b> — giải trình Actual tháng ' + mLabel(cur) + ' + Forecast tháng ' + mLabel(next) + '.';
  return '<div class="bgdue' + (miss.length ? '' : ' ok') + '">' + t + (miss.length ? ' Còn <b>' + miss.length + ' dòng</b> gap lớn (>10% và >500 USD) tháng ' + mLabel(prev) + ' / ' + mLabel(cur) + ' chưa có giải thích.' : ' Các dòng gap lớn tháng ' + mLabel(prev) + ' / ' + mLabel(cur) + ' đã có giải thích ✓') + '</div>';
}
function bgRender() {
  if (PAGE !== 'budget') return;
  var all = (BREP[BFILE] || {}).rows || [], ms = bgMonths(BPER), cur = bgCur(), rows = all.filter(function (r) { return ms.indexOf(r.m) >= 0; }), S = bgSum(rows);
  var todo = bgTodo(rows), master = BFILE === 'budget', by = bgMonthBy(all), fy = bgFyMonths(0);
  var end = BPER === 'fy' ? cur : ms[ms.length - 1] || cur, cms = fy.filter(function (m) { return m <= end; }), crow = all.filter(function (r) { return cms.indexOf(r.m) >= 0; }), C = bgSum(crow), Y = bgSum(all.filter(function (r) { return fy.indexOf(r.m) >= 0; }));
  var h = bgHead() + bgDue() + bgPeriodBar(by) + bgSummary(rows, crow, S, C, cms)
    + '<div class="two" style="margin-bottom:18px">' + bgCard(false, bgPerLabel(BPER), S, ms, todo.length) + bgCard(true, 'Lũy kế ' + mLabel(cms[0]) + ' → ' + mLabel(cms[cms.length - 1]), C, cms, null, Y) + '</div>'
    + bgMonthChart(by, ms) + bgGapCharts(rows, crow, cms) + bgShareChart(rows);
  if (!rows.length) h += '<div class="empty"><b>Không có dòng ngân sách nào trong ' + esc(bgPerLabel(BPER)) + '</b></div>';
  else h += chHead('Chi tiết theo loại chi phí', esc(bgPerLabel(BPER)) + ' · USD') + bgTable(rows, master);
  h += '<div style="margin-top:18px">' + chHead('Bảng số theo tháng', 'USD · bấm tháng để xem') + bgMonthTable(all) + '</div>';
  h += '<p class="note">F/A = Actual với tháng đã qua, = Forecast với tháng hiện tại & các tháng tới. Gap dương = vượt Budget (đỏ). '
    + (master ? 'File tổng chỉ để xem — giải thích & Forecast nhập ở file phòng ban.' : bgCanEdit() ? 'Bấm một loại chi phí để xem từng tháng, chi tiết và ghi giải thích (ghi thẳng vào cột Explanation tab Report).' : 'Bạn chỉ có quyền xem.') + '</p>';
  document.getElementById('main').innerHTML = h + '<div class="spacer"></div></section>';
}
// ---------- biểu đồ & trực quan hoá theo nhóm ----------
var BGGRP = 'mt';
function bgSlug(t) { return String(t || '').replace(/[^A-Za-z0-9]/g, '_'); }
function bgMonthBy(all) { var by = {}; bgFyMonths(0).forEach(function (m) { by[m] = bgSum(all.filter(function (r) { return r.m === m; })); }); return by; }
function bgDot(s) { if (!s || (!s.bud && !s.fa)) return '#DDE3EA'; if (s.gap <= 0) return CH_GOOD; return !s.bud || s.gap > BG_GAP_PCT * s.bud ? CH_BAD : '#E2B84B'; }
function bgAdd(a, b) { return { bud: a.bud + b.bud, fc: a.fc + b.fc, act: a.act + b.act, appr: a.appr + b.appr, fa: a.fa + b.fa, gap: a.gap + b.gap }; }
function bgPct(g, b) { return b ? (g > 0 ? '+' : g < 0 ? '−' : '') + Math.abs(g / b * 100).toFixed(1) + '%' : '—'; }
function bgPeriodBar(by) {
  var fy = bgFyMonths(0), cur = bgCur(), z = { bud: 0, fc: 0, act: 0, appr: 0, fa: 0, gap: 0 };
  var chip = function (k, lb, s, done, fc) { return '<button class="' + (BPER === k ? 'on' : '') + (fc ? ' fc' : '') + '" onclick="bgPer(\'' + k + '\')" title="F/A ' + usd(s.fa) + ' · Budget ' + usd(s.bud) + ' · Gap ' + sgn(s.gap) + '"><i style="background:' + bgDot(s) + '"></i>' + lb + (done ? ' ✓' : '') + '</button>'; };
  var q = [1, 2, 3, 4].map(function (n) { var m3 = fy.slice((n - 1) * 3, n * 3), s = m3.reduce(function (a, m) { return bgAdd(a, by[m]); }, z); return chip('q' + n, 'Q' + n, s, m3[2] < cur, m3[2] >= cur); }).join('');
  return '<div class="tb"><div class="seg">' + [['fy', 'Cả kỳ'], ['h1', 'H1'], ['h2', 'H2'], ['ytd', 'Lũy kế đã khép']].map(function (x) { return '<button class="' + (BPER === x[0] ? 'on' : '') + '" onclick="bgPer(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div><span class="note">' + esc(bgPerLabel(BPER)) + ' · USD</span></div>'
    + '<div class="mch">' + q + '<span class="sep"></span>' + fy.map(function (m) { return chip(m, m.slice(4) + '/' + m.slice(2, 4), by[m], m < cur, m >= cur); }).join('') + '</div>'
    + '<div class="mlg"><span>bấm quý / tháng để xem riêng</span><span><i style="background:' + CH_GOOD + '"></i>F/A ≤ Budget</span><span><i style="background:#E2B84B"></i>vượt ≤ 10%</span><span><i style="background:' + CH_BAD + '"></i>vượt > 10%</span><span>✓ đã có Actual</span><span>viền đứt = Forecast</span></div>';
}
function bgGroups(rows, f) { var o = {}, order = []; rows.forEach(function (r) { var k = f(r); if (!o[k]) { o[k] = []; order.push(k); } o[k].push(r); }); return { o: o, order: order }; }
function bgSummary(rows, crow, S, C, cms) {
  var G = bgGroups(crow, function (r) { return r.mt; }), best = null, worst = null;
  G.order.forEach(function (k) { var g = bgSum(G.o[k]).gap; if (worst === null || g > worst[1]) worst = [k, g]; if (best === null || g < best[1]) best = [k, g]; });
  var gp = function (g, b) { return '<b style="color:' + (g > 0 ? CH_BAD : CH_GOOD) + '">' + bgPct(g, b) + ' (' + (g > 0 ? '+' : '−') + '$' + kfmt(Math.abs(g)) + ')</b>'; };
  return '<div class="sumb"><b>' + esc(bgFile(BFILE).name) + '</b> · ' + esc(bgPerLabel(BPER)) + ': F/A <b>$' + kfmt(S.fa) + '</b> vs Budget $' + kfmt(S.bud) + ', gap ' + gp(S.gap, S.bud)
    + ' · Lũy kế ' + mLabel(cms[0]) + ' → ' + mLabel(cms[cms.length - 1]) + ': <b>$' + kfmt(C.fa) + '</b> vs $' + kfmt(C.bud) + ', gap ' + gp(C.gap, C.bud)
    + (worst && worst[1] > 0 ? ' · Vượt nhiều nhất: ' + esc(worst[0]) + ' <b style="color:' + CH_BAD + '">+$' + kfmt(worst[1]) + '</b>' : '')
    + (best && best[1] < 0 ? ' · Dưới Budget nhiều nhất: ' + esc(best[0]) + ' <b style="color:' + CH_GOOD + '">−$' + kfmt(-best[1]) + '</b>' : '') + '.</div>';
}
function bgCard(cum, title, S, ms, todo, Y) {
  var cur = bgCur(), na = ms.filter(function (m) { return m < cur; }).length, nf = ms.length - na;
  return chKCard({ cum: cum, tag: cum ? 'LŨY KẾ' : 'KỲ ĐANG XEM', title: title, label: 'F/A', val: '$' + kfmt(S.fa), of: 'trên Budget $' + kfmt(S.bud),
    gap: S.gap, goodGap: S.gap <= 0, gapPct: bgPct(S.gap, S.bud), gapTxt: (S.gap > 0 ? '+' : S.gap < 0 ? '−' : '') + '$' + kfmt(Math.abs(S.gap)),
    c3l: 'Actual', c3v: '$' + kfmt(S.act), c3s: 'đã duyệt $' + kfmt(S.appr), fa: S.fa, bud: S.bud,
    foot: (na ? na + ' tháng Actual' : '') + (na && nf ? ' · ' : '') + (nf ? nf + ' tháng Forecast' : ''),
    footR: cum ? (Y && Y.bud ? 'đã dùng ' + Math.round(S.fa / Y.bud * 100) + '% Budget cả kỳ ($' + kfmt(Y.bud) + ')' : '') : (todo ? '<b style="color:' + CH_BAD + '">⚠ ' + todo + ' dòng cần giải thích</b>' : '✓ không còn dòng cần giải thích') });
}
function bgMonthChart(by, ms) {
  var fy = bgFyMonths(0), cur = bgCur();
  return '<div class="chp">' + chHead('Budget, F/A và Gap theo tháng', 'USD · Gap = F/A − Budget · bấm cột để xem tháng')
    + chCols(fy.map(function (m) { return { label: m.slice(4) + '/' + m.slice(2, 4), hi: ms.length < 12 && ms.indexOf(m) >= 0, click: "bgPer('" + m + "')" }; }),
      [{ name: 'Budget', color: '#C8DCEF', vals: fy.map(function (m) { return by[m].bud; }) },
       { name: 'F/A', color: '#35506B', colors: fy.map(function (m) { return m < cur ? '#35506B' : '#7FA3CB'; }), vals: fy.map(function (m) { return by[m].fa; }), label: true }],
      { fmt: kfmt, h: 180, gap: { vals: fy.map(function (m) { return by[m].gap; }), good: function (x) { return x <= 0; }, fmt: kfmt } })
    + chLeg([['#C8DCEF', 'Budget'], ['#35506B', 'F/A · Actual'], ['#7FA3CB', 'F/A · Forecast'], [CH_GOOD, 'Gap dưới Budget'], [CH_BAD, 'Gap vượt Budget']]) + '</div>';
}
function bgGapCharts(rows, crow, cms) {
  var key = BGGRP === 'et' ? function (r) { return r.et; } : function (r) { return r.mt; };
  var A = bgGroups(rows, key), B = bgGroups(crow, key), keys = B.order.slice();
  A.order.forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
  var gS = function (G, k) { return G.o[k] ? bgSum(G.o[k]) : { bud: 0, fa: 0, gap: 0 }; };
  if (BGGRP === 'et') keys = keys.sort(function (a, b) { return Math.abs(gS(B, b).gap) - Math.abs(gS(B, a).gap); }).slice(0, 12);
  var max = 0; keys.forEach(function (k) { max = Math.max(max, Math.abs(gS(A, k).gap), Math.abs(gS(B, k).gap)); });
  var side = function (G, cum, title) {
    var tot = 0, list = keys.map(function (k) { var s = gS(G, k), nm = BGGRP === 'et' ? bgEt(k) : { name: k, sub: '' }; tot += s.gap;
      return { label: nm.name, sub: nm.sub || ('F/A $' + kfmt(s.fa) + ' · Budget $' + kfmt(s.bud)), v: s.gap, pct: s.bud ? Math.round(s.gap / s.bud * 100) : null,
        click: BGGRP === 'mt' ? "var e=document.getElementById('bgmt" + bgSlug(k) + "');if(e)e.scrollIntoView({behavior:'smooth',block:'center'})" : '' }; });
    return '<div class="kc' + (cum ? ' cum' : '') + '"><div class="kh"><span>' + (cum ? 'LŨY KẾ' : 'KỲ ĐANG XEM') + '</span>' + esc(title) + '</div><div style="background:#fff;margin:0 2px 2px;padding:8px 12px 10px;border-radius:0 0 10px 10px">'
      + chDiv(list, { fmt: kfmt, max: max, good: function (v) { return v <= 0; }, left: 'dưới', right: 'vượt', head: BGGRP === 'et' ? 'Loại chi phí' : 'Management type' })
      + '<div class="dvf"><span>USD · % = gap / Budget</span><span>Tổng gap <b style="color:' + (tot > 0 ? CH_BAD : CH_GOOD) + '">' + (tot > 0 ? '+' : tot < 0 ? '−' : '') + kfmt(Math.abs(tot)) + '</b></span></div></div></div>';
  };
  return '<div class="chp">' + chHead('Gap đến từ đâu', 'cùng thứ tự hai bên', '<div class="seg"><button class="' + (BGGRP === 'mt' ? 'on' : '') + '" onclick="BGGRP=\'mt\';bgRender()">Management type</button><button class="' + (BGGRP === 'et' ? 'on' : '') + '" onclick="BGGRP=\'et\';bgRender()">Loại chi phí (top 12)</button></div>')
    + '<div class="two">' + side(A, false, bgPerLabel(BPER)) + side(B, true, mLabel(cms[0]) + ' → ' + mLabel(cms[cms.length - 1])) + '</div></div>';
}
function bgShareChart(rows) {
  var G = bgGroups(rows, function (r) { return r.mt; }), tot = bgSum(rows).fa || 1;
  var list = G.order.map(function (k) { return [k, bgSum(G.o[k])]; }).filter(function (x) { return x[1].fa || x[1].bud; }).sort(function (a, b) { return b[1].fa - a[1].fa; });
  if (!list.length) return '';
  var cur = bgCur();
  return '<div class="chp">' + chHead('F/A so với Budget theo nhóm', esc(bgPerLabel(BPER)) + ' · USD · vạch = Budget')
    + chHBars(list.map(function (x) { var s = x[1], act = bgSum(G.o[x[0]].filter(function (r) { return r.m < cur; })).fa;
      return { label: x[0], sub: Math.round(s.fa / tot * 100) + '% tổng F/A', vals: [act, Math.max(0, s.fa - act)], mark: s.bud, right: '$' + kfmt(s.fa), rsub: s.bud ? pctTxt(s.fa, s.bud) + ' Budget' : '',
        click: "var e=document.getElementById('bgmt" + bgSlug(x[0]) + "');if(e)e.scrollIntoView({behavior:'smooth',block:'center'})" }; }),
      [{ name: 'Actual', color: '#35506B' }, { name: 'Forecast', color: '#9DBCDB' }], { fmt: kfmt, markName: 'Budget' })
    + chLeg([['#35506B', 'Actual'], ['#9DBCDB', 'Forecast'], ['#22384F', '│ Budget']]) + '</div>';
}
function bgMonthTable(all) {
  var ms = bgFyMonths(0), cur = bgCur(), by = {};
  ms.forEach(function (m) { by[m] = bgSum(all.filter(function (r) { return r.m === m; })); });
  var tot = bgSum(all.filter(function (r) { return ms.indexOf(r.m) >= 0; }));
  var cell = function (m, f, cls) { var v = by[m][f]; return '<td class="' + (m === cur ? 'cur ' : '') + (cls ? cls(v) : '') + '">' + (f === 'gap' ? (v ? sgn(v) : '·') : (v ? usd(v) : '·')) + '</td>'; };
  return '<div class="tbx" style="margin-bottom:12px"><table class="grid bgm"><thead><tr><th>USD theo tháng</th>' + ms.map(function (m) {
    return '<th class="click' + (m === cur ? ' cur' : '') + '" title="Xem tháng ' + mLabel(m) + '" onclick="bgPer(\'' + m + '\')">' + m.slice(4) + '/' + m.slice(2, 4) + (m < cur ? '' : m === cur ? ' ●' : '') + '</th>'; }).join('') + '<th>Cả kỳ</th></tr></thead><tbody>'
    + '<tr><td>Budget</td>' + ms.map(function (m) { return cell(m, 'bud'); }).join('') + '<td><b>' + usd(tot.bud) + '</b></td></tr>'
    + '<tr><td><b>F/A</b></td>' + ms.map(function (m) { return cell(m, 'fa'); }).join('') + '<td><b>' + usd(tot.fa) + '</b></td></tr>'
    + '<tr><td>Gap</td>' + ms.map(function (m) { return cell(m, 'gap', function (v) { return bgGapCls(v); }); }).join('') + '<td class="' + bgGapCls(tot.gap) + '"><b>' + sgn(tot.gap) + '</b></td></tr>'
    + '<tr><td class="note">Approval</td>' + ms.map(function (m) { return cell(m, 'appr'); }).join('') + '<td>' + usd(tot.appr) + '</td></tr>'
    + '</tbody></table></div>';
}
function bgTable(rows, master) {
  var MT = {}, order = [];
  rows.forEach(function (r) {
    if (!MT[r.mt]) { MT[r.mt] = { et: {}, order: [] }; order.push(r.mt); }
    var g = MT[r.mt]; if (!g.et[r.et]) { g.et[r.et] = []; g.order.push(r.et); } g.et[r.et].push(r);
  });
  BKEYS = [];
  var h = '<div class="tbx"><table class="grid bgt"><thead><tr><th>Management type · Expense type</th><th class="num">Budget</th><th class="num">Forecast</th><th class="num">Actual</th><th class="num">Approval</th><th class="num">F/A</th><th class="num">Gap</th><th class="num">% Budget</th></tr></thead><tbody>';
  order.forEach(function (mt, mi) {
    var g = MT[mt], all = []; g.order.forEach(function (e) { all = all.concat(g.et[e]); }); var S = bgSum(all);
    h += '<tr class="mt" id="bgmt' + bgSlug(mt) + '"><td class="l">' + esc(mt) + '</td><td class="num">' + usd(S.bud) + '</td><td class="num">' + usd(S.fc) + '</td><td class="num">' + usd(S.act) + '</td><td class="num">' + usd(S.appr) + '</td><td class="num">' + usd(S.fa) + '</td><td class="num ' + bgGapCls(S.gap) + '">' + sgn(S.gap) + '</td><td class="num">' + pctTxt(S.fa, S.bud) + '</td></tr>';
    g.order.sort(function (a, b) { return Math.abs(bgSum(g.et[b]).gap) - Math.abs(bgSum(g.et[a]).gap); }).forEach(function (et) {
      var L = g.et[et], s = bgSum(L), nm = bgEt(et), key = mt + '|' + et, open = BOPEN[key], todo = bgTodo(L).length, need = L.filter(function (r) { return r.m <= bgCur() && bgNeedEx(r); }).length;
      if (!s.bud && !s.fc && !s.act && !s.appr && !open) return;
      BKEYS.push(key);
      h += '<tr class="r" onclick="bgToggle(' + (BKEYS.length - 1) + ')"><td><span class="et">' + (open ? '▾ ' : '▸ ') + esc(nm.name) + '</span>'
        + (todo ? '<span class="flag">⚠ ' + todo + ' cần giải thích</span>' : need ? '<span class="flag done">✓ đã giải thích</span>' : '') + '<div class="note">' + esc(nm.sub) + '</div></td>'
        + '<td class="num">' + usd(s.bud) + '</td><td class="num">' + usd(s.fc) + '</td><td class="num">' + usd(s.act) + '</td><td class="num">' + usd(s.appr) + '</td><td class="num"><b>' + usd(s.fa) + '</b></td>'
        + '<td class="num ' + bgGapCls(s.gap) + '">' + sgn(s.gap) + '</td><td class="num">' + pctTxt(s.fa, s.bud) + '</td></tr>';
      if (open) h += '<tr class="det"><td colspan="8">' + bgMonthsOf(L, master) + '</td></tr>';
    });
  });
  return h + '</tbody></table></div>';
}
function bgToggle(i) { var k = BKEYS[i]; if (k === undefined) return; BOPEN[k] = !BOPEN[k]; bgRender(); }
function bgMonthsOf(L, master) {
  var cur = bgCur(), edit = bgCanEdit() && !master;
  L = L.slice().sort(function (a, b) { return a.m < b.m ? -1 : 1; });
  return '<div class="scroll"><table class="lines" style="min-width:860px"><tr><th>Tháng</th><th style="text-align:right">Budget</th><th style="text-align:right">Forecast</th><th style="text-align:right">Actual</th><th style="text-align:right">Approval</th><th style="text-align:right">F/A</th><th style="text-align:right">Gap</th><th style="min-width:280px">Giải thích</th><th></th></tr>'
    + L.map(function (r) {
      var need = r.m <= cur && bgNeedEx(r), d = BROW[BFILE + '|' + r.row];
      var ex = edit ? '<textarea class="bgx" id="bgx' + r.row + '" placeholder="' + (need ? 'Bắt buộc giải thích (gap >10% và >500 USD)' : 'Giải thích (không bắt buộc)') + '">' + esc(r.ex) + '</textarea>'
        + '<button class="btn" style="height:32px;margin-top:4px" onclick="bgExplain(' + r.row + ',event)">Lưu giải thích</button>'
        : (r.ex ? esc(r.ex) : need ? '<span class="up">⚠ chưa có giải thích</span>' : '<span class="note">—</span>');
      return '<tr' + (need && !r.ex ? ' class="ovl"' : '') + '><td style="white-space:nowrap"><b>' + mLabel(r.m) + '</b><div class="note">' + (r.m < cur ? 'đã khép · F/A = Actual' : r.m === cur ? 'tháng này · F/A = Forecast' : 'tháng tới') + '</div></td>'
        + '<td class="num">' + usd(r.bud) + '</td><td class="num">' + usd(r.fc) + '</td><td class="num">' + usd(r.act) + '</td><td class="num">' + usd(r.appr) + '</td><td class="num"><b>' + usd(r.fa) + '</b></td>'
        + '<td class="num ' + bgGapCls(r.gap) + '">' + sgn(r.gap) + (r.bud ? '<div class="note">' + sgn(Math.round(r.gap / r.bud * 100), String) + '%</div>' : '') + '</td><td>' + ex + '</td>'
        + '<td><button class="btn" style="height:32px" onclick="bgRowDetail(' + r.row + ',event)">' + (d ? 'Ẩn' : 'Chi tiết') + '</button></td></tr>'
        + (d ? '<tr><td colspan="9"><div class="bgdg">' + [['Budget Detail', d.bd], ['Forecast Detail', d.fd], ['Actual Detail (Bravo)', d.ad], ['Approval Detail (PO / Travel Bill)', d.pd]].map(function (x) {
          return '<div><b>' + x[0] + '</b><div class="bgdet">' + (x[1] ? esc(x[1]) : '<span class="note">—</span>') + '</div></div>'; }).join('') + '</div></td></tr>' : '');
    }).join('') + '</table></div>';
}
function bgRowDetail(row, ev) {
  if (ev) ev.stopPropagation();
  var k = BFILE + '|' + row;
  if (BROW[k]) { delete BROW[k]; bgRender(); return; }
  toast('Đang đọc chi tiết…');
  gw('xBudgetRow', { backend: BFILE, row: row }).then(function (d) { BROW[k] = d; toast(''); bgRender(); }).catch(function (e) { toast(e.message || String(e), true); });
}
function bgExplain(row, ev) {
  if (ev) ev.stopPropagation();
  var el = document.getElementById('bgx' + row); if (!el || BBUSY) return;
  var text = el.value.trim(), k = BFILE, b = ev && ev.target; BBUSY = true; if (b) b.disabled = true;
  gw('xBudgetExplain', { backend: k, row: row, text: text }).then(function (d) {
    (BREP[k].rows || []).forEach(function (r) { if (r.row === row) r.ex = d.text; });
    BBUSY = false; toast('Đã lưu giải thích vào tab Report (dòng ' + row + ').'); paintNav(); bgRender();
  }).catch(function (e) { BBUSY = false; if (b) b.disabled = false; toast(e.message || String(e), true); });
}

// ---------- ✎ NHẬP FORECAST (tháng hiện tại & các tháng tới) ----------
function bgFcLoad(force) {
  var k = BFILE;
  if (BFC[k] && !force) { bgFcRender(); return; }
  document.getElementById('main').innerHTML = bgHead() + '<div class="loading">Đang đọc tab Forecast…</div>';
  var need = [gw('xBudgetForecast', { backend: k })];
  if (!BREP[k]) need.push(gw('xBudgetReport', { backend: k }).then(function (d) { BREP[k] = { rows: d.rows, at: Date.now() }; }));
  TEAM_STALE = true; sync();
  Promise.all(need).then(function (r) {
    BFC[k] = r[0]; BEDIT = {}; TEAM_STALE = false; sync();
    if (!BFM || BFM < r[0].month) BFM = r[0].month;
    if (PAGE === 'budget' && BFILE === k && BSUB === 'forecast') bgFcRender();
  }).catch(function (e) { TEAM_STALE = false; sync(); toast(e.message || String(e), true); document.getElementById('main').innerHTML = bgHead() + '<div class="empty"><b>Không đọc được tab Forecast</b><div class="note">' + esc(e.message || e) + '</div></div>'; });
}
function bgFcMonth(m) { if (Object.keys(BEDIT).length && !confirm('Bỏ các thay đổi chưa lưu?')) return; BEDIT = {}; BFM = m; bgFcRender(); }
function bgFcRender() {
  if (PAGE !== 'budget' || BSUB !== 'forecast') return;
  var F = BFC[BFILE]; if (!F) return;
  var months = {}; F.rows.forEach(function (r) { months[r.m] = 1; }); var ms = Object.keys(months).sort();
  if (ms.indexOf(BFM) < 0) BFM = ms[0] || F.month;
  var rows = F.rows.filter(function (r) { return r.m === BFM; }), edit = F.canEdit;
  var bud = {}; ((BREP[BFILE] || {}).rows || []).forEach(function (r) { if (r.m === BFM) bud[r.et] = (bud[r.et] || 0) + r.bud; });
  var by = {}, order = []; rows.forEach(function (r) { if (!by[r.et]) { by[r.et] = []; order.push(r.et); } by[r.et].push(r); });
  var tot = { bud: 0, fc: 0 }; BFG = order;
  var h = bgHead() + bgDue()
    + '<div class="tb"><div class="seg">' + ms.map(function (m) { return '<button class="' + (m === BFM ? 'on' : '') + '" onclick="bgFcMonth(\'' + m + '\')">' + mLabel(m) + (m === F.month ? ' ●' : '') + '</button>'; }).join('') + '</div>'
    + '<span class="note">' + (edit ? 'Sửa số tiền (VND/BAHT), tỷ giá hoặc nội dung rồi bấm <b>Lưu Forecast</b> — ghi thẳng vào tab Forecast. Tháng đã qua không sửa được.' : 'Chỉ xem — bạn không có quyền sửa Forecast file này.') + '</span></div>';
  if (!rows.length) h += '<div class="empty"><b>Tab Forecast chưa có dòng nào cho tháng ' + mLabel(BFM) + '</b><div class="note">Thêm dòng trên Sheet (cột công thức D/E/F tự điền theo Expense type).</div></div>';
  else {
    h += '<div class="tbx bgf"><table class="grid"><thead><tr><th>#</th><th>Expense type · nội dung</th><th class="num">Số tiền (nội tệ)</th><th class="num">Tỷ giá</th><th class="num">Forecast USD</th><th>Segment · PIC</th></tr></thead><tbody>';
    order.forEach(function (et, gi) {
      var L = by[et], nm = bgEt(et), fcU = L.reduce(function (s, r) { return s + bgFcUsd(r); }, 0), b = bud[et] || 0, g = fcU - b;
      tot.bud += b; tot.fc += fcU;
      h += '<tr class="mt" style="background:#eef3fb"><td colspan="4"><b>' + esc(nm.name) + '</b> <span class="note">' + esc(nm.sub) + '</span></td><td class="num" id="bgfg' + gi + '" data-bud="' + b + '">' + bgFgHtml(fcU, b) + '</td><td></td></tr>';
      L.forEach(function (r) {
        var e = BEDIT[r.row] || {}, dis = !edit || r.locked ? ' disabled' : '';
        h += '<tr id="bgfr' + r.row + '"' + (BEDIT[r.row] ? ' class="chg"' : '') + '><td class="note">' + esc(r.no) + '</td>'
          + '<td><textarea' + dis + ' oninput="bgFcSet(' + r.row + ',\'detail\',this.value)">' + esc(e.detail !== undefined ? e.detail : r.detail) + '</textarea>' + (r.locked ? '<div class="note">ô số là công thức — sửa trên Sheet</div>' : '') + '</td>'
          + '<td class="num"><input inputmode="decimal"' + dis + ' value="' + bgNumTxt(e.amount !== undefined ? e.amount : r.amount) + '" oninput="bgFcSet(' + r.row + ',\'amount\',this.value)"></td>'
          + '<td class="num"><input class="r" inputmode="decimal"' + dis + ' value="' + bgNumTxt(e.rate !== undefined ? e.rate : r.rate) + '" oninput="bgFcSet(' + r.row + ',\'rate\',this.value)"></td>'
          + '<td class="num" id="bgfu' + r.row + '">' + usd(bgFcUsd(r)) + '</td><td class="note">' + esc(r.seg || '') + (r.pic ? '<br>' + esc(r.pic) : '') + '</td></tr>';
      });
    });
    h += '<tr class="mt"><td colspan="4"><b>Tổng tháng ' + mLabel(BFM) + '</b></td><td class="num"><b id="bgftot">' + usd(tot.fc) + '</b><div class="note">Budget ' + usd(tot.bud) + '</div></td><td></td></tr></tbody></table></div>';
  }
  var n = Object.keys(BEDIT).length;
  if (edit) h += '<div class="bgsave"><span class="note" id="bgfn">' + (n ? n + ' dòng đã sửa, chưa lưu' : 'Chưa có thay đổi') + '</span><button class="btn" onclick="BEDIT={};bgFcRender()"' + (n ? '' : ' disabled') + '>Huỷ</button><button class="btn pr" id="bgfs" onclick="bgFcSave()"' + (n ? '' : ' disabled') + '>💾 Lưu Forecast</button></div>';
  document.getElementById('main').innerHTML = h + '<div class="spacer"></div></section>';
}
function bgFgHtml(fc, b) { var g = fc - b; return '<b>' + usd(fc) + '</b><div class="note">Budget ' + usd(b) + ' · <span class="' + bgGapCls(g) + '">' + sgn(g) + '</span></div>'; }
function bgNumTxt(n) { return n === '' || n === null || n === undefined ? '' : Number(n).toLocaleString('en-US', { maximumFractionDigits: 4 }); }
function bgParse(s) { s = String(s || '').trim().replace(/\s/g, ''); if (!s) return 0; if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); var n = parseFloat(s); return isFinite(n) ? n : NaN; }
function bgFcUsd(r) { var e = BEDIT[r.row] || {}, a = e.amount !== undefined ? bgParse(e.amount) : r.amount, x = e.rate !== undefined ? bgParse(e.rate) : r.rate; if (e.amount === undefined && e.rate === undefined) return r.usd; return x > 0 && isFinite(a) ? a / x : 0; }
function bgFcSet(row, f, v) {
  var r = (BFC[BFILE].rows || []).filter(function (x) { return x.row === row; })[0]; if (!r) return;
  BEDIT[row] = BEDIT[row] || {}; BEDIT[row][f] = v;
  var tr = document.getElementById('bgfr' + row); if (tr) tr.className = 'chg';
  var u = document.getElementById('bgfu' + row); if (u) u.textContent = usd(bgFcUsd(r));
  var mrows = BFC[BFILE].rows.filter(function (x) { return x.m === BFM; }), tot = mrows.reduce(function (s, x) { return s + bgFcUsd(x); }, 0), t = document.getElementById('bgftot'); if (t) t.textContent = usd(tot);
  var gi = BFG.indexOf(r.et), gc = document.getElementById('bgfg' + gi);
  if (gc) gc.innerHTML = bgFgHtml(mrows.filter(function (x) { return x.et === r.et; }).reduce(function (s, x) { return s + bgFcUsd(x); }, 0), +gc.getAttribute('data-bud') || 0);
  var n = Object.keys(BEDIT).length, nn = document.getElementById('bgfn'); if (nn) nn.textContent = n + ' dòng đã sửa, chưa lưu';
  document.querySelectorAll('.bgsave .btn').forEach(function (b) { b.disabled = false; });
}
function bgFcSave() {
  var k = BFILE, F = BFC[k], bad = [];
  var lines = Object.keys(BEDIT).map(function (row) {
    var r = F.rows.filter(function (x) { return x.row === +row; })[0], e = BEDIT[row];
    var a = e.amount !== undefined ? bgParse(e.amount) : r.amount, x = e.rate !== undefined ? bgParse(e.rate) : r.rate;
    if (!isFinite(a) || a < 0 || !(x > 0)) bad.push(r.no || row);
    var o = { row: +row, amount: a, rate: x }; if (e.detail !== undefined) o.detail = e.detail; return o;
  });
  if (bad.length) { toast('Số tiền / tỷ giá chưa đúng ở dòng ' + bad.join(', '), true); return; }
  if (!lines.length || BBUSY) return;
  var b = document.getElementById('bgfs'); if (b) { b.disabled = true; b.textContent = 'Đang lưu…'; } BBUSY = true;
  gw('xBudgetForecastSave', { backend: k, lines: lines }).then(function (d) {
    var u = {}; (d.rows || []).forEach(function (x) { u[x.row] = x.usd; });
    lines.forEach(function (l) { F.rows.forEach(function (r) { if (r.row === l.row) { r.amount = l.amount; r.rate = l.rate; if (l.detail !== undefined) r.detail = l.detail; r.usd = u[r.row] !== undefined ? u[r.row] : l.amount / l.rate; } }); });
    BEDIT = {}; BBUSY = false; delete BREP[k];   // Report tính lại từ Forecast → đọc lại khi mở
    toast('Đã lưu ' + d.saved + ' dòng Forecast lúc ' + d.at + '.'); bgFcRender();
  }).catch(function (e) { BBUSY = false; if (b) { b.disabled = false; b.textContent = '💾 Lưu Forecast'; } toast(e.message || String(e), true); });
}

// ---------- 📈 P&L (K USD) — tab "MMH P&L Detail" FY68, so cùng kỳ FY67 ----------
var PL_COST = { '2': 1, '4': 1, '8': 1 };
function plView() {
  if (!BME || !BME.master) { if (!BME) { budgetInit().then(function () { if (BME && BME.master) plView(); else go('budget'); }); return; } go('budget'); return; }
  if (PLD) plRender(); else document.getElementById('main').innerHTML = '<section class="team"><div class="loading">Đang đọc P&L FY68 và FY67…</div></section>';
  TEAM_STALE = true; sync();
  gw('xPL').then(function (d) { PLD = d; TEAM_STALE = false; sync(); if (PAGE === 'pl') plRender(); if (d.errFY67) toast('P&L FY67: ' + d.errFY67, true); })
    .catch(function (e) { TEAM_STALE = false; sync(); toast(e.message || String(e), true); });
}
function plPer(p) { PLPER = p; plRender(); }
function plLy(m) { return (+m.slice(0, 4) - 1) + m.slice(4); }
function plAgg(rows, ms, f) { var o = {}; rows.forEach(function (r) { if (ms.indexOf(r.m) >= 0) o[r.no] = (o[r.no] || 0) + r[f]; }); return o; }
function plGood(no, g) { return PL_COST[no] ? g <= 0 : g >= 0; }
function plPct(g, b) { return b ? (g > 0 ? '+' : g < 0 ? '−' : '') + Math.abs(g / Math.abs(b) * 100).toFixed(1) + '%' : '—'; }
function plDefPer() { var fy = bgFyMonths(0), prev = ymNow(-1); return fy.indexOf(prev) >= 0 ? prev : fy[0]; }
function plNum(x) { return (x < 0 ? '−' : '') + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
// Một bên (Tháng hoặc Lũy kế): thẻ Net Sales + chênh lệch từng chỉ tiêu (Favorable / Unfavorable)
function plSide(cum, title, ms, lines, B, FA, LY) {
  var cur = (PLD && PLD.month) || bgCur(), na = ms.filter(function (m) { return m < cur; }).length, nf = ms.length - na;
  var ns = FA['1'] || 0, nb = B['1'] || 0, g = ns - nb, ly = LY['1'], yoy = ly ? (ns / ly - 1) * 100 : null;
  var card = chKCard({ cum: cum, tag: cum ? 'LŨY KẾ' : 'THÁNG', title: title, label: 'Net Sales · F/A', val: plNum(ns), of: 'Budget ' + plNum(nb),
    gap: g, goodGap: g >= 0, gapPct: plPct(g, nb), gapTxt: (g > 0 ? '+' : '') + plNum(g),
    c3l: 'vs FY' + (fyStart(-1) - 1958), c3v: yoy === null ? '—' : '<span style="color:' + (yoy >= 0 ? CH_GOOD : CH_BAD) + '">' + (yoy > 0 ? '+' : yoy < 0 ? '−' : '') + Math.abs(yoy).toFixed(1) + '%</span>', c3s: ly ? 'FY' + (fyStart(-1) - 1958) + ' ' + plNum(ly) : 'chưa có số FY' + (fyStart(-1) - 1958),
    fa: ns, bud: nb, foot: (na ? na + ' tháng Actual' : '') + (na && nf ? ' · ' : '') + (nf ? nf + ' tháng Forecast' : ''),
    footR: ns ? 'Gross margin ' + pctTxt(FA['3'] || 0, ns) + ' · OI margin ' + pctTxt(FA['5'] || 0, ns) : '' });
  var rows = lines.filter(function (l) { return /^[1-9]$/.test(l.no); }).map(function (l) {
    var b = B[l.no] || 0, f = FA[l.no] || 0, gg = f - b, good = plGood(l.no, gg);
    return { label: l.name, sub: 'F/A ' + plNum(f) + ' · Budget ' + plNum(b), v: gg, bar: good ? Math.abs(gg) : -Math.abs(gg), good: good, pct: b ? Math.round(gg / Math.abs(b) * 100) : null, click: "PLLINE='" + l.no + "';plRender()" }; });
  return '<div>' + card + '<div style="padding:10px 2px 0">' + chDiv(rows, { fmt: function (x) { return plNum(x); }, head: 'Chỉ tiêu', left: 'Unfavorable', right: 'Favorable' }) + '</div></div>';
}
// Biểu đồ tháng của 1 chỉ tiêu: Budget · F/A (Actual / Forecast) · Gap
function plChart(lines, L68, ms, cms) {
  var fy = bgFyMonths(0), cur = (PLD && PLD.month) || bgCur(), no = PLLINE, ln = lines.filter(function (l) { return l.no === no; })[0] || lines[0]; no = ln.no;
  var v = function (m, f) { var r = L68.filter(function (x) { return x.no === no && x.m === m; })[0]; return r ? r[f] || 0 : 0; };
  var sel = '<select class="sel" style="height:34px" onchange="PLLINE=this.value;plRender()">' + lines.map(function (l) { return '<option value="' + esc(l.no) + '"' + (l.no === no ? ' selected' : '') + '>' + esc(l.name) + '</option>'; }).join('') + '</select>';
  var neg = fy.some(function (m) { return v(m, 'fa') < 0 || v(m, 'bud') < 0; }), f0 = function (x) { return Math.round(x).toLocaleString('en-US'); };
  var chart = chCols(fy.map(function (m) { return { label: m.slice(4) + '/' + m.slice(2, 4), hi: ms.indexOf(m) >= 0, cls: cms.indexOf(m) >= 0 && ms.indexOf(m) < 0 ? 'lo' : '', click: "plPer('" + m + "')", tip: 'Chọn tháng ' + mLabel(m) }; }),
    [{ name: 'Budget', color: '#C8DCEF', vals: fy.map(function (m) { return v(m, 'bud'); }) },
     { name: 'F/A', color: '#35506B', colors: fy.map(function (m) { return m < cur ? '#35506B' : '#7FA3CB'; }), vals: fy.map(function (m) { return v(m, 'fa'); }), label: true }],
    { fmt: f0, h: 200, gap: { vals: fy.map(function (m) { return v(m, 'fa') - v(m, 'bud'); }), good: function (x) { return plGood(no, x); }, fmt: f0 } });
  return '<div class="chp">' + chHead(ln.name + ' theo tháng', 'K USD · Budget, F/A và Gap (F/A − Budget) · ' + (neg ? 'số âm hiện là 0 trên cột · ' : '') + 'bấm cột để chọn tháng', sel) + chart
    + chLeg([['#C8DCEF', 'Budget'], ['#35506B', 'F/A · Actual'], ['#7FA3CB', 'F/A · Forecast'], [CH_GOOD, 'Gap Favorable'], [CH_BAD, 'Gap Unfavorable'], ['#EAF1F8', 'Tháng đang xem / Lũy kế']]) + '</div>';
}
function plRender() {
  if (PAGE !== 'pl' || !PLD) return;
  if (!PLPER) PLPER = plDefPer();
  var ms = bgMonths(PLPER), fy = bgFyMonths(0), cur = (PLD.month || bgCur()), L68 = PLD.fy68 || [], L67 = PLD.fy67 || [], LYN = 'FY' + (fyStart(-1) - 1958);
  var end = PLPER === 'fy' ? cur : ms[ms.length - 1] || cur, cms = fy.filter(function (m) { return m <= end; });
  var lines = [], seen = {}; L68.forEach(function (r) { if (!seen[r.no]) { seen[r.no] = 1; lines.push({ no: r.no, name: r.line, vn: r.vn }); } });
  var B = plAgg(L68, ms, 'bud'), FA = plAgg(L68, ms, 'fa'), LY = plAgg(L67, ms.map(plLy), 'fa');
  var CB = plAgg(L68, cms, 'bud'), CF = plAgg(L68, cms, 'fa'), CL = plAgg(L67, cms.map(plLy), 'fa');
  var sT = bgPerLabel(PLPER), cT = 'Lũy kế ' + mLabel(cms[0]) + ' → ' + mLabel(cms[cms.length - 1]);
  var h = '<section class="team"><div class="thead"><h2>P&L FY' + (fyStart(0) - 1958) + '</h2><span class="note">K USD · nguồn: tab “MMH P&L Detail” · F/A = Actual với tháng đã khóa sổ, Forecast với tháng hiện tại và các tháng tới</span><button class="btn" onclick="plView()">↻ Làm mới</button></div>'
    + '<div class="tb">' + bgPerBar(PLPER, 'plPer') + '</div>';
  if (!lines.length) { document.getElementById('main').innerHTML = h + '<div class="empty"><b>Chưa đọc được dòng P&L nào</b></div></section>'; return; }
  h += '<div class="two" style="margin-bottom:22px">' + plSide(false, sT, ms, lines, B, FA, LY) + plSide(true, cT, cms, lines, CB, CF, CL) + '</div>'
    + plChart(lines, L68, ms, cms)
    + '<div class="tb"><div class="seg"><button class="' + (PLMODE === 'line' ? 'on' : '') + '" onclick="PLMODE=\'line\';plRender()">Tháng và Lũy kế</button><button class="' + (PLMODE === 'month' ? 'on' : '') + '" onclick="PLMODE=\'month\';plRender()">12 tháng</button></div>'
    + (PLMODE === 'month' ? '<div class="seg">' + [['fa', 'F/A'], ['bud', 'Budget'], ['gap', 'Gap'], ['ly', LYN]].map(function (x) { return '<button class="' + (PLMEAS === x[0] ? 'on' : '') + '" onclick="PLMEAS=\'' + x[0] + '\';plRender()">' + x[1] + '</button>'; }).join('') + '</div>' : '') + '</div>';
  var gc = function (no, g) { return g ? (plGood(no, g) ? 'dn' : 'up') : ''; };
  if (PLMODE === 'line') {
    var ns = FA['1'] || 0, cns = CF['1'] || 0;
    h += '<div class="tbx"><table class="grid plt"><thead><tr><th rowspan="2">Chỉ tiêu (K USD)</th><th colspan="4" class="grp bl">' + esc(sT) + '</th><th colspan="7" class="grp bl">' + esc(cT) + '</th></tr><tr>'
      + ['Budget', 'F/A', 'Gap', 'Gap %'].map(function (x, i) { return '<th class="num' + (i ? '' : ' bl') + '">' + x + '</th>'; }).join('')
      + ['Budget', 'F/A', 'Gap', 'Gap %', '% Net Sales', LYN, 'YoY'].map(function (x, i) { return '<th class="num' + (i ? '' : ' bl') + '">' + x + '</th>'; }).join('') + '</tr></thead><tbody>'
      + lines.map(function (l) {
        var b = B[l.no] || 0, f = FA[l.no] || 0, g = f - b, cb = CB[l.no] || 0, cf = CF[l.no] || 0, cg = cf - cb, ly = CL[l.no], tot = /^[3579]$/.test(l.no), yoy = ly ? (cf / ly - 1) * 100 : null;
        return '<tr class="' + (tot ? 'tot' : '') + '"><td class="l">' + esc(l.name) + (l.no === '4' ? ' <a class="lk" href="javascript:void 0" onclick="BFILE=\'budget\';BSUB=\'report\';BPER=PLPER;go(\'budget\')">chi tiết SG&A →</a>' : '') + '<div class="note">' + esc(l.vn.replace(/^\d+\s*/, '')) + '</div></td>'
          + '<td class="num bl">' + plNum(b) + '</td><td class="num"><b>' + plNum(f) + '</b></td><td class="num ' + gc(l.no, g) + '">' + sgn(g, plNum) + '</td><td class="num ' + gc(l.no, g) + '">' + plPct(g, b) + '</td>'
          + '<td class="num bl">' + plNum(cb) + '</td><td class="num"><b>' + plNum(cf) + '</b></td><td class="num ' + gc(l.no, cg) + '">' + sgn(cg, plNum) + '</td><td class="num ' + gc(l.no, cg) + '">' + plPct(cg, cb) + '</td>'
          + '<td class="num">' + (l.no === '1' ? '100%' : pctTxt(cf, cns)) + '</td><td class="num">' + (ly !== undefined ? plNum(ly) : '—') + '</td>'
          + '<td class="num">' + (yoy === null ? '—' : '<span class="' + (plGood(l.no, cf - ly) ? 'dn' : 'up') + '">' + (yoy > 0 ? '+' : yoy < 0 ? '−' : '') + Math.abs(yoy).toFixed(1) + '%</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  } else {
    var by = function (no, m) { var r68 = L68.filter(function (r) { return r.no === no && r.m === m; })[0] || {}, r67 = L67.filter(function (r) { return r.no === no && r.m === plLy(m); })[0] || {};
      return PLMEAS === 'ly' ? r67.fa : PLMEAS === 'bud' ? r68.bud : PLMEAS === 'gap' ? (r68.fa || 0) - (r68.bud || 0) : r68.fa; };
    h += '<div class="tbx"><table class="grid bgm plt"><thead><tr><th>Chỉ tiêu (K USD)</th>' + fy.map(function (m) { return '<th class="click' + (ms.indexOf(m) >= 0 ? ' cur' : '') + '" onclick="plPer(\'' + m + '\')">' + m.slice(4) + '/' + m.slice(2, 4) + '</th>'; }).join('') + '<th>Cả kỳ</th></tr></thead><tbody>'
      + lines.map(function (l) {
        var t = 0, tot = /^[3579]$/.test(l.no);
        return '<tr class="' + (tot ? 'tot' : '') + '"><td>' + esc(l.name) + '</td>' + fy.map(function (m) { var v = by(l.no, m); if (v === undefined) return '<td class="note">·</td>'; t += v;
          return '<td class="' + (ms.indexOf(m) >= 0 ? 'cur ' : '') + (PLMEAS === 'gap' ? gc(l.no, v) : '') + '">' + (PLMEAS === 'gap' ? sgn(v, plNum) : plNum(v)) + '</td>'; }).join('') + '<td><b>' + (PLMEAS === 'gap' ? sgn(t, plNum) : plNum(t)) + '</b></td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  h += '<p class="note">Gap = F/A − Budget. <b>Favorable</b> (xanh) / <b>Unfavorable</b> (đỏ): doanh thu và lợi nhuận cao hơn Budget là Favorable; chi phí (Cost of Sales, SG&A Expenses, Corporate income tax) thấp hơn Budget là Favorable. '
    + 'Net Sales lấy tự động từ Turnover · SG&A Expenses lấy tự động từ MMH Budget (tab Report) · Cost of Sales, Ordinary Income và thuế: Actual nhập tay trên Sheet P&L.</p>';
  document.getElementById('main').innerHTML = h + '<div class="spacer"></div></section>';
}
