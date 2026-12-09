// ============================================================
// MMH Approval — 📈 P&L FY68 (K USD), trình bày theo dashboard Turnover:
// chọn kỳ bằng chip (quý / tháng; chọn nhiều = cộng gộp), mọi phần chia đôi Kỳ chọn | Lũy kế,
// key message, thẻ outlook, "Gap đến từ đâu", cầu nối lợi nhuận Budget → F/A, bảng chi tiết.
// Gap = F/A − Budget. Favorable / Unfavorable: chi phí (Cost of Sales, SG&A, thuế) thấp hơn Budget là Favorable.
// Số đọc qua cổng chung (xPL) — chỉ GD & Back Office Manager thấy.
// ============================================================
var PLD = null, PLSEL = null, PLKPI = '1', PLBR = 'oi', PLTAB = 'line', PLMEAS = 'fa', PLLINE = '';
var PL_COST = { '2': 1, '4': 1, '8': 1 };

(function () {
  var css = document.createElement('style');
  css.textContent = ''
    + '.pck{background:#fff;border:1px solid #DDE3EA;border-radius:12px;padding:10px 14px 8px;margin:0 0 12px}.pck .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.pck .sep{width:1px;height:20px;background:#DDE3EA;margin:0 4px}'
    + '.pc{display:inline-flex;align-items:center;gap:5px;border:1px solid #DDE3EA;background:#fff;border-radius:99px;padding:4px 10px;font:inherit;font-size:12.5px;font-weight:600;color:#5F7186;cursor:pointer;white-space:nowrap}'
    + '.pc.q{font-weight:800;color:#22384F}.pc i{width:8px;height:8px;border-radius:50%;flex:none}.pc em{font-style:normal;font-size:10.5px;color:#4E9A78;font-weight:800}'
    + '.pc.pe{border-style:dashed;border-color:#9AA8B6}.pc:hover{border-color:#5B87B8;color:#22384F}'
    + '.pc.on{background:#35506B;border-color:#35506B;color:#fff}.pc.on em{color:#A9D3BE}.pc.pt{background:#EAF1F8;border-color:#5B87B8;border-style:dashed;color:#22384F}'
    + '.pck .clr{border:0;background:none;font:inherit;font-weight:700;font-size:12.5px;color:#5F7186;cursor:pointer}.pck .clr:hover{color:#C2605C}'
    + '.pck .lg{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:8px;font-size:11.5px;color:#5F7186}.pck .lg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}'
    + '.pck .lg .k{display:inline-block;width:16px;height:9px;border:1px dashed #9AA8B6;border-radius:5px;margin-right:5px;vertical-align:-1px}.pck .lg .sel{color:#22384F}'
    + '.pstep{display:inline-flex;align-items:center;gap:6px}.pstep button{border:1px solid #DDE3EA;background:#fff;border-radius:8px;width:32px;height:32px;cursor:pointer;color:#35506B;font-size:12px}'
    + '.pstep button:disabled{opacity:.35;cursor:default}.pstep b{min-width:130px;text-align:center;color:#22384F;font-size:14px}.pstep label{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#5F7186}'
    + '.sph .tbx .plt{min-width:440px;font-size:12.5px}.sph .plt th,.sph .plt td{padding:7px 6px!important}.sph .plt td.l{white-space:normal}.sph .plt td.l .lk{white-space:nowrap}'
    + '.sph .dvh,.sph .dvr{grid-template-columns:minmax(96px,170px) minmax(0,1fr) 62px 48px}.sph .dvh{font-size:10.5px}.plt tr.hl>td{background:#EAF1F8}.plt tr.fy>td{font-weight:800;background:#F3F5F8;color:#22384F}'
    + '.plt tr.q>td{font-weight:700;color:#22384F;border-top:1px solid #C8DCEF}.plt tr.d td.l{padding-left:24px!important}.plt td.l em{font-style:normal;color:#4E9A78;font-weight:800;margin-left:5px}.plt td.l .fc{color:#5F7186;font-size:11px;margin-left:5px}'
    + '.plg{color:#4E9A78}.plb{color:#C2605C}';
  document.head.appendChild(css);
})();

// ---------- dữ liệu ----------
function plView(force) {
  if (!BME || !BME.master) { if (!BME) { budgetInit().then(function () { if (BME && BME.master) plView(); else go('budget'); }); return; } go('budget'); return; }
  if (!PLD) { try { PLD = JSON.parse(localStorage.getItem('mmh_pl') || 'null'); } catch (e) { PLD = null; } }
  if (PLD) plRender(); else document.getElementById('main').innerHTML = '<section class="team"><div class="loading">Đang đọc P&L FY68 và FY67…</div></section>';
  if (!force && PLD && PLD.fresh && Date.now() - PLD.at < 120 * 1000) return;
  TEAM_STALE = true; sync();
  gw('xPL').then(function (d) { d.at = Date.now(); try { localStorage.setItem('mmh_pl', JSON.stringify(d)); } catch (e) {} d.fresh = 1; PLD = d; TEAM_STALE = false; sync(); if (PAGE === 'pl') plRender(); if (d.errFY67) toast('P&L FY67: ' + d.errFY67, true); })
    .catch(function (e) { TEAM_STALE = false; sync(); toast(e.message || String(e), true); });
}
function plFy() { return bgFyMonths(0); }
function plCur() { return (PLD && PLD.month) || bgCur(); }
function plLy(m) { return (+m.slice(0, 4) - 1) + m.slice(4); }
function plLyName() { return 'FY' + (fyStart(-1) - 1958); }
function plIdx(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
function plQ(q) { return [q * 3, q * 3 + 1, q * 3 + 2]; }
function plMon(i) { var m = plFy()[i]; return m.slice(4) + '/' + m.slice(2, 4); }
function plName(no) { var l = plIx().lines.filter(function (x) { return x.no === no; })[0]; return l ? String(l.name).replace(/^\d+\s*/, '') : no; }
function plIx() {
  if (PLD._ix) return PLD._ix;
  var A = {}, L = {}, lines = [], seen = {};
  (PLD.fy68 || []).forEach(function (r) { (A[r.no] = A[r.no] || {})[r.m] = r; if (!seen[r.no]) { seen[r.no] = 1; lines.push({ no: r.no, name: r.line, vn: r.vn || '' }); } });
  (PLD.fy67 || []).forEach(function (r) { (L[r.no] = L[r.no] || {})[r.m] = r; });
  return (PLD._ix = { A: A, L: L, lines: lines });
}
// Một chỉ tiêu cộng trên các tháng (chỉ số 0–11): b = Budget, f = F/A, a = phần Actual, ly = cùng kỳ năm trước, g = Gap
function plM(no, idx) {
  var X = plIx(), fy = plFy(), cur = plCur(), o = { b: 0, f: 0, a: 0, ly: 0, hasLy: false };
  idx.forEach(function (i) {
    var m = fy[i], r = (X.A[no] || {})[m], y = (X.L[no] || {})[plLy(m)];
    if (r) { o.b += r.bud || 0; o.f += r.fa || 0; if (m < cur) o.a += r.fa || 0; }
    if (y && typeof y.fa === 'number') { o.ly += y.fa; o.hasLy = true; }
  });
  o.g = o.f - o.b; return o;
}
function plGood(no, g) { return PL_COST[no] ? g <= 0 : g >= 0; }
function plGc(no, g) { return g ? (plGood(no, g) ? CH_GOOD : CH_BAD) : 'var(--mute)'; }
function plCls(no, g) { return g ? (plGood(no, g) ? 'plg' : 'plb') : ''; }
function plPct(g, b) { return b ? (g > 0 ? '+' : g < 0 ? '−' : '') + Math.abs(g / Math.abs(b) * 100).toFixed(1) + '%' : '—'; }
function plNum(x) { return (x < 0 ? '−' : '') + Math.abs(x || 0).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
function plSg(x) { return (x > 0 ? '+' : '') + plNum(x); }
function plYoy(M) { return M.hasLy && M.ly > 0 ? (M.f / M.ly - 1) * 100 : null; }
function plYoyTxt(no, M) { var y = plYoy(M); return y === null ? '—' : '<span class="' + plCls(no, M.f - M.ly) + '">' + (y > 0 ? '+' : y < 0 ? '−' : '') + Math.abs(y).toFixed(1) + '%</span>'; }

// ---------- chọn kỳ (chip quý / tháng, chọn nhiều = cộng gộp) ----------
function plDefSel() { var i = plFy().indexOf(ymNow(-1)); return [i >= 0 ? i : 0]; }
function plSel() { if (!PLSEL || !PLSEL.length) PLSEL = plDefSel(); return PLSEL; }
function plSetSel(a) { PLSEL = a.slice().sort(function (x, y) { return x - y; }); plRender(); }
function plTog(k, i) {
  var s = plSel().slice(), add = k === 'q' ? plQ(i) : [i];
  if (add.every(function (x) { return s.indexOf(x) >= 0; })) s = s.filter(function (x) { return add.indexOf(x) < 0; });
  else add.forEach(function (x) { if (s.indexOf(x) < 0) s.push(x); });
  if (s.length) plSetSel(s);
}
function plFullQ(s) { return [0, 1, 2, 3].filter(function (q) { return plQ(q).every(function (x) { return s.indexOf(x) >= 0; }); }); }
function plStepOk(d) { var s = plSel(), u = s.length % 3 === 0 && plFullQ(s).length * 3 === s.length ? 3 : 1; return s.map(function (i) { return i + d * u; }).every(function (i) { return i >= 0 && i <= 11; }) ? u : 0; }
function plStep(d) { var u = plStepOk(d); if (u) plSetSel(plSel().map(function (i) { return i + d * u; })); }
function plTag(s) { return s.length === 1 ? 'THÁNG' : s.length === 12 ? 'CẢ NĂM' : s.length === 3 && plFullQ(s).length === 1 ? 'QUÝ' : 'KỲ GỘP'; }
function plSelLbl(s) {
  if (s.length === 12) return 'Cả năm FY' + (fyStart(0) - 1958);
  if (s.length === 1) return 'Tháng ' + mLabel(plFy()[s[0]]);
  var fq = plFullQ(s), it = fq.map(function (q) { return { st: q * 3, t: 'Q' + (q + 1) }; }), runs = [];
  s.filter(function (i) { return fq.indexOf(Math.floor(i / 3)) < 0; }).forEach(function (i) { var r = runs[runs.length - 1]; if (r && r[1] === i - 1) r[1] = i; else runs.push([i, i]); });
  runs.forEach(function (r) { it.push({ st: r[0], t: r[0] === r[1] ? plMon(r[0]) : plMon(r[0]) + '–' + plMon(r[1]) }); });
  it.sort(function (a, b) { return a.st - b.st; });
  var t = it.map(function (x) { return x.t; }).join(' + ');
  return it.length === 1 && fq.length === 1 ? t + ' (' + plMon(s[0]) + '–' + plMon(s[2]) + ')' : t;
}
// Kỳ tương ứng bên Ngân sách (để mở chi tiết SG&A)
function plBgPer(s) { if (s.length === 1) return plFy()[s[0]]; if (s.length === 3 && plFullQ(s).length === 1) return 'q' + (plFullQ(s)[0] + 1); return 'fy'; }
function plStat(i) {
  var m = plFy()[i]; if (m < plCur()) return 'a';
  var r = (plIx().A['1'] || {})[m]; return r && r.bud && !r.fa ? 'e' : '';
}
function plDot(idx) {
  var M = plM(PLKPI, idx); if (!M.b && !M.f) return '#DDE3EA';
  if (M.g >= 0) return CH_GOOD; return M.b && M.g / Math.abs(M.b) >= -0.1 ? CH_BADL : CH_BAD;
}
function plPicker(s) {
  var M = function (idx) { var x = plM(PLKPI, idx); return plName(PLKPI) + ' F/A ' + plNum(x.f) + ' · Budget ' + plNum(x.b) + ' · Gap ' + plPct(x.g, x.b); };
  var chip = function (k, i, lbl, idx, stt) {
    var c = idx.filter(function (x) { return s.indexOf(x) >= 0; }).length, on = c === idx.length, pt = c > 0 && !on;
    return '<button class="pc' + (on ? ' on' : '') + (pt ? ' pt' : '') + (k === 'q' ? ' q' : '') + (stt === 'e' ? ' pe' : '') + '" onclick="plTog(\'' + k + '\',' + i + ')" title="'
      + esc(lbl + ' · ' + M(idx) + (stt === 'a' ? ' · Actual' : stt === 'e' ? ' · chưa nhập Forecast' : '') + (on ? ' · bấm để bỏ' : ' · bấm để thêm')) + '"><i style="background:' + plDot(idx) + '"></i>' + esc(lbl) + (stt === 'a' ? '<em>✓</em>' : '') + '</button>';
  };
  var qst = function (q) { var x = plQ(q).map(plStat); return x.every(function (v) { return v === 'a'; }) ? 'a' : x.indexOf('e') >= 0 ? 'e' : ''; };
  var h = '<div class="pck"><div class="row">';
  for (var q = 0; q < 4; q++) h += chip('q', q, 'Q' + (q + 1), plQ(q), qst(q));
  h += '<button class="pc q' + (s.length === 12 ? ' on' : '') + '" onclick="plSetSel(plIdx(12))" title="' + esc('Cả 4 quý cộng gộp · ' + M(plIdx(12))) + '"><i style="background:' + plDot(plIdx(12)) + '"></i>Cả năm</button><span class="sep"></span>';
  for (var i = 0; i < 12; i++) h += chip('m', i, plMon(i), [i], plStat(i));
  if (s.length > 1) h += '<button class="clr" onclick="plSetSel([' + s[s.length - 1] + '])" title="Chỉ giữ tháng cuối cùng đã chọn">✕ Bỏ gộp</button>';
  return h + '</div><div class="lg">' + (s.length > 1 ? '<span class="sel">Đang xem <b>' + esc(plSelLbl(s)) + '</b> · ' + s.length + ' tháng cộng gộp</span>' : '')
    + '<span>bấm quý / tháng để thêm · bấm lần nữa để bỏ</span>'
    + '<span><i style="background:' + CH_GOOD + '"></i>đạt / vượt Budget</span><span><i style="background:' + CH_BADL + '"></i>thấp hơn Budget tới 10%</span><span><i style="background:' + CH_BAD + '"></i>thấp hơn Budget trên 10%</span>'
    + '<span>chấm màu theo ' + esc(plName(PLKPI)) + '</span><span>✓ Actual (đã khóa sổ)</span><span><b class="k"></b>nét đứt = chưa nhập Forecast</span></div></div>';
}

// ---------- các khối ----------
function plPh(no, M) { return '<b>' + esc(plName(no)) + ' ' + plNum(M.f) + '</b> <span style="color:' + plGc(no, M.g) + ';font-weight:700">' + plPct(M.g, M.b) + ' (' + plSg(M.g) + ')</span>'; }
// Các bước từ Budget tới F/A của lợi nhuận đích (Operating Income hoặc Net Income), theo thứ tự P&L
function plSteps(idx, tgt) {
  var X = plIx().A, g = function (no) { return plM(no, idx).g; }, end = tgt === 'ni' ? '9' : '5';
  var st = [{ label: 'Net Sales', v: g('1') }, { label: 'Cost of Sales', v: -g('2') }, { label: 'SG&A', v: -g('4') }];
  if (tgt === 'ni') {
    if (X['6']) st.push({ label: 'Non-operating', v: g('6') - g('5') });
    if (X['7']) st.push({ label: 'Extraordinary', v: g('7') - g(X['6'] ? '6' : '5') });
    st.push({ label: 'Income tax', v: -g('8') });
  }
  var sum = st.reduce(function (s, x) { return s + x.v; }, 0), res = g(end) - sum;
  if (Math.abs(res) >= 0.05) st.push({ label: 'Other', v: res });
  return st;
}
function plKey(s, cIdx, sT, cT) {
  var S = plIdx(0), e = cIdx.filter(function (i) { return plStat(i) === 'e'; }).length;
  var st = plSteps(cIdx, 'ni').filter(function (x) { return x.label !== 'Other' && Math.round(x.v * 10); }).sort(function (a, b) { return a.v - b.v; });
  var worst = st[0] && st[0].v < 0 ? st[0] : null, best = st.length && st[st.length - 1].v > 0 ? st[st.length - 1] : null;
  var imp = function (x, c) { return esc(x.label) + ' <b style="color:' + c + '">' + plSg(x.v) + '</b>'; };
  return '<div class="keyb"><b>' + esc(sT) + '</b>: ' + plPh('1', plM('1', s)) + ' · ' + plPh('5', plM('5', s)) + ' vs Budget. '
    + '<b>' + esc(cT) + '</b>: ' + plPh('1', plM('1', cIdx)) + ' · ' + plPh('5', plM('5', cIdx)) + ' · ' + plPh('9', plM('9', cIdx)) + '.'
    + (worst || best ? ' Tác động lớn nhất lên Net Income lũy kế: ' + (worst ? 'kéo giảm ' + imp(worst, CH_BAD) : '') + (worst && best ? ' · ' : '') + (best ? 'đẩy tăng ' + imp(best, CH_GOOD) : '') + '.' : '')
    + (e ? ' <span class="w">' + e + ' tháng chưa nhập Forecast (số chưa chốt).</span>' : '') + '</div>';
}
function plOut(idx, cum) {
  var no = PLKPI, M = plM(no, idx), N = plM('1', idx), fy = plFy(), cur = plCur(), nA = idx.filter(function (i) { return fy[i] < cur; }).length;
  var mg = no === '1' ? plM('5', idx) : M, mgN = no === '1' ? 'OI margin' : 'Margin';
  var Y = plYoy(M), Fy = plM(no, plIdx(12));
  return chOutlook({ label: plName(no) + ' · F/A', val: plNum(M.f), of: 'trên Budget ' + plNum(M.b), gc: plGc(no, M.g), gapPct: plPct(M.g, M.b), gapTxt: plSg(M.g),
    c3l: 'So với ' + plLyName(), c3v: Y === null ? '<span style="color:var(--mute)">—</span>' : '<span style="color:' + (Y >= 0 ? CH_GOOD : CH_BAD) + '">' + (Y > 0 ? '+' : Y < 0 ? '−' : '') + Math.abs(Y).toFixed(1) + '%</span>',
    c3s: M.hasLy ? plLyName() + ' ' + plNum(M.ly) : 'chưa có số ' + plLyName(),
    c4l: mgN, c4v: N.f ? (mg.f / N.f * 100).toFixed(1) + '%' : '—', c4s: (no === '1' ? '' : '% Net Sales · ') + (N.b ? 'Budget ' + (mg.b / N.b * 100).toFixed(1) + '%' : ''),
    fa: M.f, act: M.a, bud: M.b, nA: nA, nAll: idx.length, fmt: plNum,
    foot: cum && idx.length < 12 ? 'Budget cả năm <b>' + plNum(Fy.b) + '</b> · đã đạt <b>' + pctTxt(M.f, Fy.b) + '</b>' : '' });
}
function plDrv(idx) {
  return chDiv(plIx().lines.filter(function (l) { var M = plM(l.no, idx); return Math.round(M.b * 10) || Math.round(M.f * 10); }).map(function (l) {
    var M = plM(l.no, idx), good = plGood(l.no, M.g);
    return { label: plName(l.no), sub: 'F/A ' + plNum(M.f) + ' · Budget ' + plNum(M.b), v: M.g, bar: good ? Math.abs(M.g) : -Math.abs(M.g), good: good,
      pct: M.b ? +(M.g / Math.abs(M.b) * 100).toFixed(1) : null, click: "PLLINE='" + l.no + "';plRender();setTimeout(function(){var e=document.getElementById('plch');if(e)e.scrollIntoView({behavior:'smooth'})},50)" };
  }), { fmt: plNum, head: 'Chỉ tiêu', left: 'Unfav.', right: 'Fav.' });
}
function plBridge(idx) {
  var end = PLBR === 'ni' ? '9' : '5', M = plM(end, idx), st = plSteps(idx, PLBR);
  var up = st.filter(function (x) { return x.v > 0.05; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 2), dn = st.filter(function (x) { return x.v < -0.05; }).sort(function (a, b) { return a.v - b.v; }).slice(0, 2);
  var mv = function (x) { return esc(x.label) + ' <b style="color:' + (x.v >= 0 ? CH_GOOD : CH_BAD) + '">' + plSg(x.v) + '</b>'; };
  return '<div class="brs"><span><b style="color:' + plGc(end, M.g) + '">' + plSg(M.g) + ' (' + plPct(M.g, M.b) + ')</b> vs Budget</span>'
    + (dn.length ? '<span>▼ Kéo giảm: ' + dn.map(mv).join(', ') + '</span>' : '') + (up.length ? '<span>▲ Đẩy tăng: ' + up.map(mv).join(', ') + '</span>' : '') + '</div>'
    + chBridge([{ label: 'Budget', v: M.b, tot: true }].concat(st.map(function (x) { return { label: x.label, v: x.v, good: x.v >= 0 }; })).concat([{ label: 'F/A', v: M.f, tot: true }]), { fmt: plNum, h: 180 });
}
// Biểu đồ 12 tháng của 1 chỉ tiêu: Budget · F/A (Actual đặc / Forecast gạch chéo) · Gap
function plChart(s, end) {
  var X = plIx(), fy = plFy(), cur = plCur(), no = PLLINE && X.A[PLLINE] ? PLLINE : PLKPI;
  var v = function (m, f) { var r = (X.A[no] || {})[m]; return r ? r[f] || 0 : 0; }, HF = 'repeating-linear-gradient(135deg,#5B87B8 0 3px,#C8DCEF 3px 6px)';
  var sel = '<select class="sel" style="height:34px" onchange="PLLINE=this.value;plRender()">' + X.lines.map(function (l) { return '<option value="' + esc(l.no) + '"' + (l.no === no ? ' selected' : '') + '>' + esc(plName(l.no)) + '</option>'; }).join('') + '</select>';
  var neg = fy.some(function (m) { return v(m, 'fa') < 0 || v(m, 'bud') < 0; }), f0 = function (x) { return Math.round(x).toLocaleString('en-US'); };
  return '<div class="crd" id="plch"><div class="ch"><b>' + esc(plName(no)) + ' theo tháng</b><span>K USD · Budget, F/A và Gap (F/A − Budget) · ' + (neg ? 'số âm hiện là 0 trên cột · ' : '') + 'bấm cột để xem riêng tháng đó</span><span class="sp"></span>' + sel + '</div><div class="cbd">'
    + chCols(fy.map(function (m, i) { return { label: plMon(i), hi: s.indexOf(i) >= 0, cls: i <= end && s.indexOf(i) < 0 ? 'lo' : '', click: 'plSetSel([' + i + '])', tip: 'Xem riêng tháng ' + mLabel(m) }; }),
      [{ name: 'Budget', color: '#C8DCEF', vals: fy.map(function (m) { return v(m, 'bud'); }) },
       { name: 'F/A', color: '#35506B', colors: fy.map(function (m) { return m < cur ? '#35506B' : HF; }), vals: fy.map(function (m) { return v(m, 'fa'); }), label: true }],
      { fmt: f0, h: 190, gap: { vals: fy.map(function (m) { return v(m, 'fa') - v(m, 'bud'); }), good: function (x) { return plGood(no, x); }, fmt: f0 } })
    + chLeg([['#C8DCEF', 'Budget'], ['#35506B', 'F/A · Actual'], [HF, 'F/A · Forecast'], [CH_GOOD, 'Gap Favorable'], [CH_BAD, 'Gap Unfavorable'], ['#EAF1F8', 'Kỳ đang xem'], ['#F6F9FC', 'Trong lũy kế']]) + '</div></div>';
}
function plHead(first) { return '<thead><tr><th>' + first + '</th>' + ['Budget', 'F/A', 'Gap', 'Gap %', 'YoY'].map(function (x) { return '<th class="num">' + x + '</th>'; }).join('') + '</tr></thead>'; }
function plRow(no, M, cls, label, click) {
  return '<tr class="' + cls + (click ? ' click' : '') + '"' + (click ? ' onclick="' + click + '"' : '') + '><td class="l">' + label + '</td><td class="num">' + plNum(M.b) + '</td><td class="num"><b>' + plNum(M.f) + '</b></td>'
    + '<td class="num ' + plCls(no, M.g) + '">' + plSg(M.g) + '</td><td class="num ' + plCls(no, M.g) + '">' + plPct(M.g, M.b) + '</td><td class="num">' + plYoyTxt(no, M) + '</td></tr>';
}
function plTblLines(idx, s) {
  return '<div class="tbx"><table class="grid plt">' + plHead('Chỉ tiêu (K USD)') + '<tbody>' + plIx().lines.map(function (l) {
    var tot = /^[3579]$/.test(l.no);
    return plRow(l.no, plM(l.no, idx), tot ? 'tot' : '', esc(plName(l.no)) + (l.no === '4' ? ' <a class="lk" href="javascript:void 0" onclick="event.stopPropagation();BFILE=\'budget\';BSUB=\'report\';BPER=\'' + plBgPer(s) + '\';go(\'budget\')">chi tiết →</a>' : ''), "PLLINE='" + l.no + "';plRender()");
  }).join('') + '</tbody></table></div>';
}
function plTblQM(cum, s) {
  var no = PLKPI, hl = function (idx) { return idx.every(function (i) { return s.indexOf(i) >= 0; }) ? ' hl' : ''; }, rows = '';
  var range = function (idx) { return cum ? plIdx(idx[idx.length - 1] + 1) : idx; };
  rows += plRow(no, plM(no, plIdx(12)), 'fy' + (s.length === 12 ? ' hl' : ''), 'Cả năm FY' + (fyStart(0) - 1958), 'plSetSel(plIdx(12))');
  for (var q = 0; q < 4; q++) {
    var qi = plQ(q);
    rows += plRow(no, plM(no, range(qi)), 'q' + hl(qi), 'Q' + (q + 1) + ' <span class="note">' + plMon(qi[0]) + ' → ' + plMon(qi[2]) + '</span>', 'plSetSel([' + qi.join(',') + '])');
    qi.forEach(function (i) { var t = plStat(i);
      rows += plRow(no, plM(no, range([i])), 'd' + (s.indexOf(i) >= 0 ? ' hl' : ''), mLabel(plFy()[i]) + (t === 'a' ? '<em>✓</em>' : t === 'e' ? '<span class="fc">chưa nhập Forecast</span>' : '<span class="fc">Forecast</span>'), 'plSetSel([' + i + '])'); });
  }
  return '<div class="tbx"><table class="grid plt">' + plHead(esc(plName(no)) + (cum ? ' · lũy kế tới' : ' · kỳ')) + '<tbody>' + rows + '</tbody></table></div>';
}
function plTbl12(s) {
  var X = plIx(), fy = plFy(), LYN = plLyName();
  var by = function (no, m) { var r = (X.A[no] || {})[m], y = (X.L[no] || {})[plLy(m)];
    return PLMEAS === 'ly' ? (y ? y.fa : undefined) : !r ? undefined : PLMEAS === 'bud' ? r.bud : PLMEAS === 'gap' ? (r.fa || 0) - (r.bud || 0) : r.fa; };
  return '<div class="cbd" style="padding-bottom:0"><div class="seg">' + [['fa', 'F/A'], ['bud', 'Budget'], ['gap', 'Gap'], ['ly', LYN]].map(function (x) { return '<button class="' + (PLMEAS === x[0] ? 'on' : '') + '" onclick="PLMEAS=\'' + x[0] + '\';plRender()">' + x[1] + '</button>'; }).join('') + '</div></div>'
    + '<div class="cbd"><div class="tbx"><table class="grid bgm plt"><thead><tr><th>Chỉ tiêu (K USD)</th>' + fy.map(function (m, i) { return '<th class="click' + (s.indexOf(i) >= 0 ? ' cur' : '') + '" onclick="plSetSel([' + i + '])">' + plMon(i) + '</th>'; }).join('') + '<th>Cả năm</th></tr></thead><tbody>'
    + X.lines.map(function (l) {
      var t = 0, tot = /^[3579]$/.test(l.no);
      return '<tr class="' + (tot ? 'tot' : '') + '"><td>' + esc(plName(l.no)) + '</td>' + fy.map(function (m, i) { var v = by(l.no, m); if (v === undefined || v === '') return '<td class="note">·</td>'; t += v;
        return '<td class="' + (s.indexOf(i) >= 0 ? 'cur ' : '') + (PLMEAS === 'gap' ? plCls(l.no, v) : '') + '">' + (PLMEAS === 'gap' ? plSg(v) : plNum(v)) + '</td>'; }).join('') + '<td><b>' + (PLMEAS === 'gap' ? plSg(t) : plNum(t)) + '</b></td></tr>';
    }).join('') + '</tbody></table></div></div>';
}
function plCsv() {
  var X = plIx(), fy = plFy(), cur = plCur(), r1 = function (x) { return Math.round((x || 0) * 10) / 10; };
  var rows = [['No', 'Line', 'Month', 'Budget (K USD)', 'F/A (K USD)', 'Gap (K USD)', 'F/A basis', plLyName() + ' same month (K USD)']];
  X.lines.forEach(function (l) { fy.forEach(function (m) { var r = (X.A[l.no] || {})[m] || {}, y = (X.L[l.no] || {})[plLy(m)];
    rows.push([l.no, plName(l.no), mLabel(m), r1(r.bud), r1(r.fa), r1((r.fa || 0) - (r.bud || 0)), m < cur ? 'Actual' : 'Forecast', y && typeof y.fa === 'number' ? r1(y.fa) : '']); }); });
  var csv = '﻿' + rows.map(function (r) { return r.map(function (c) { c = String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'MMH_PnL_FY' + (fyStart(0) - 1958) + '.csv';
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

// ---------- màn hình ----------
function plRender() {
  if (PAGE !== 'pl' || !PLD) return;
  var X = plIx(), fy = plFy(), cur = plCur(), FYN = 'FY' + (fyStart(0) - 1958);
  var nA = fy.filter(function (m) { return m < cur; }).length;
  var h = '<section class="team"><div class="thead"><h2>P&L ' + FYN + '</h2><span class="note">K USD · Actual đã khóa sổ ' + nA + '/12 tháng · F/A = Actual với tháng đã khóa sổ, Forecast với tháng hiện tại và các tháng tới</span>'
    + '<span style="flex:1"></span><button class="btn" onclick="plCsv()" title="Tải toàn bộ P&L ' + FYN + ' theo tháng (CSV)">⬇ CSV</button><button class="btn" onclick="plView(true)">↻ Làm mới</button></div>';
  if (!X.lines.length) { document.getElementById('main').innerHTML = h + '<div class="empty"><b>Chưa đọc được dòng P&L nào</b></div></section>'; return; }
  if (!X.A[PLKPI]) PLKPI = X.lines[0].no;
  var s = plSel(), end = s[s.length - 1], cIdx = plIdx(end + 1), tag = plTag(s), sT = plSelLbl(s), cT = 'Lũy kế ' + plMon(0) + ' → ' + plMon(end);
  var kpis = ['1', '3', '5', '9'].filter(function (n) { return X.A[n]; });
  h += '<div class="tb"><div class="pstep"><label>Kỳ</label><button onclick="plStep(-1)" title="Kỳ trước"' + (plStepOk(-1) ? '' : ' disabled') + '>◀</button><b>' + esc(sT) + '</b><button onclick="plStep(1)" title="Kỳ sau"' + (plStepOk(1) ? '' : ' disabled') + '>▶</button></div>'
    + '<span style="flex:1"></span><div class="seg">' + kpis.map(function (n) { return '<button class="' + (PLKPI === n ? 'on' : '') + '" onclick="PLKPI=\'' + n + '\';PLLINE=\'\';plRender()">' + esc(plName(n)) + '</button>'; }).join('') + '</div></div>'
    + plPicker(s) + plKey(s, cIdx, sT, cT)
    + chSplit(tag, esc(sT), plOut(s, false), esc(cT), plOut(cIdx, true));
  h += '<div class="crd"><div class="ch"><b>Gap đến từ đâu</b><span>theo chỉ tiêu P&L · cùng thứ tự hai bên · % = Gap so với Budget · bấm dòng để xem biểu đồ tháng</span></div>'
    + chSplit(tag, esc(sT), plDrv(s), esc(cT), plDrv(cIdx)) + '</div>';
  h += '<div class="crd"><div class="ch"><b>Cầu nối lợi nhuận · Budget → F/A</b><span>tác động của từng chỉ tiêu lên ' + esc(plName(PLBR === 'ni' ? '9' : '5')) + ' · xanh = Favorable, đỏ = Unfavorable</span><span class="sp"></span>'
    + '<div class="seg">' + [['oi', '5'], ['ni', '9']].filter(function (x) { return X.A[x[1]]; }).map(function (x) { return '<button class="' + (PLBR === x[0] ? 'on' : '') + '" onclick="PLBR=\'' + x[0] + '\';plRender()">' + esc(plName(x[1])) + '</button>'; }).join('') + '</div></div>'
    + chSplit(tag, esc(sT), plBridge(s), esc(cT), plBridge(cIdx)) + '</div>';
  h += plChart(s, end);
  h += '<div class="crd"><div class="ch"><b>Bảng chi tiết</b><span>' + (PLTAB === 'm12' ? 'K USD · 12 tháng × chỉ tiêu' : 'K USD · kỳ chọn và lũy kế đặt cạnh nhau · bấm dòng để chọn') + '</span><span class="sp"></span><div class="seg">'
    + [['line', 'Chỉ tiêu P&L'], ['qm', 'Tất cả quý & tháng'], ['m12', '12 tháng']].map(function (x) { return '<button class="' + (PLTAB === x[0] ? 'on' : '') + '" onclick="PLTAB=\'' + x[0] + '\';plRender()">' + x[1] + '</button>'; }).join('') + '</div></div>'
    + (PLTAB === 'm12' ? plTbl12(s) : PLTAB === 'qm' ? chSplit(tag, esc(sT), plTblQM(false, s), esc(cT), plTblQM(true, s), true) : chSplit(tag, esc(sT), plTblLines(s, s), esc(cT), plTblLines(cIdx, s), true)) + '</div>';
  h += '<p class="nline">Đơn vị K USD · <b>THÁNG / QUÝ</b> = kỳ đang chọn · <b>KỲ GỘP</b> = các quý / tháng đã chọn cộng lại (bấm để thêm, bấm lần nữa để bỏ) · <b>LŨY KẾ</b> = từ ' + plMon(0) + ' tới tháng cuối cùng đã chọn · '
    + 'Gap = F/A − Budget · <b>Favorable</b> (xanh) / <b>Unfavorable</b> (đỏ): doanh thu và lợi nhuận cao hơn Budget là Favorable; chi phí (Cost of Sales, SG&A Expenses, Corporate income tax) thấp hơn Budget là Favorable · '
    + 'YoY so với cùng kỳ ' + plLyName() + ' · Net Sales lấy tự động từ Turnover · SG&A Expenses lấy từ MMH Budget (tab Report) · Cost of Sales, Ordinary Income và thuế: Actual nhập tay trên Sheet P&L.</p>';
  document.getElementById('main').innerHTML = h + '<div class="spacer"></div></section>';
}
