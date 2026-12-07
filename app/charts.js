// ============================================================
// MMH Approval — biểu đồ HTML/CSS theo MMH Brand (không thư viện ngoài)
// Thứ tự màu series: #35506B → #5B87B8 → #9DBCDB → #C8DCEF; không gridline, có nhãn số;
// gap: tốt = xanh #4E9A78, xấu = đỏ #C2605C.
// ============================================================
var CH_SER = ['#35506B', '#5B87B8', '#9DBCDB', '#C8DCEF', '#7FA3CB', '#2C4A5E', '#EAF1F8'];
var CH_GOOD = '#4E9A78', CH_BAD = '#C2605C', CH_GOODL = '#A9D3BE', CH_BADL = '#E6B1AE';
function chTx(c) { return ['#35506B', '#5B87B8', '#7FA3CB', '#2C4A5E', '#4E9A78', '#C2605C'].indexOf(c) >= 0 ? '#fff' : '#22384F'; }

(function () {
  var css = document.createElement('style');
  css.textContent = ''
    + '.chp{margin:0 0 18px}.chh{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 10px}'
    + '.chh b{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#5B87B8}.chh span{font-size:12.5px;color:var(--mute)}.chh .sp{flex:1}'
    + '.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px}@media(max-width:980px){.two{grid-template-columns:minmax(0,1fr)}}'
    // cột dọc
    + '.chc{display:flex;gap:4px;align-items:stretch}.cc{flex:1;display:flex;flex-direction:column;min-width:0;border-radius:6px 6px 0 0}'
    + '.cc.hi{background:#EAF1F8}.cc.lo{background:#F6F9FC}.cc .cgp{height:38px;position:relative;margin:2px 3px 0}.cc .cgp:before{content:"";position:absolute;left:0;right:0;top:50%;height:1px;background:#C8DCEF}.cc .cgp i{position:absolute;left:22%;right:22%;border-radius:2px}.cc .cgv{text-align:center;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;padding:0 0 4px;white-space:nowrap}'
    + '@media(max-width:760px){.cc .cgv{font-size:8.5px;letter-spacing:-.03em}}'
    + '.cc.click{cursor:pointer}.cc.click:hover .cbx{background:#F3F5F8}'
    + '.cc .cbx{height:var(--h,170px);display:flex;align-items:flex-end;justify-content:center;gap:2px;padding:16px 3px 0;border-bottom:1px solid #DDE3EA}'
    + '.cc .cbx i{position:relative;flex:1;max-width:26px;border-radius:3px 3px 0 0;display:flex;flex-direction:column-reverse}'
    + '.cc .cbx i u{display:block;text-decoration:none}.cc .cbx i u:last-child{border-radius:3px 3px 0 0}'
    + '.cc .cbx i em{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);font-size:10.5px;font-weight:700;font-style:normal;color:#22384F;white-space:nowrap;padding-bottom:2px}'
    + '.cc .cl{text-align:center;font-size:11.5px;color:var(--mute);padding:4px 0 2px;white-space:nowrap}.cc.hi .cl{color:#22384F;font-weight:700}'
    + '.chl{display:flex;gap:16px;flex-wrap:wrap;justify-content:center;font-size:12px;color:var(--mute);margin-top:8px}'
    + '.chl i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}'
    + '@media(max-width:760px){.cc .cbx i em{display:none}.cc .cl{font-size:10.5px}}@media(max-width:600px){.chc{gap:1px}.cc .cbx{padding:16px 1px 0;gap:1px}.cc .cl{font-size:8.5px;letter-spacing:-.03em}}'
    // thanh ngang
    + '.hr{display:grid;grid-template-columns:minmax(110px,210px) minmax(0,1fr) minmax(64px,auto);gap:4px 12px;align-items:center;padding:7px 0;border-bottom:1px solid #DDE3EA;font-size:13px}'
    + '.hr.click{cursor:pointer}.hr.click:hover{background:#F3F5F8}.hr .l b{display:block;color:#22384F;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.hr .l small{display:block;color:var(--mute);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.hr .t{display:flex;height:20px;border-radius:3px;overflow:hidden;position:relative}.hr .t i{display:flex;align-items:center;justify-content:flex-end;padding-right:5px;font-style:normal;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden}'
    + '.hr .t b.mk{position:absolute;top:-3px;bottom:-3px;width:2px;background:#22384F}'
    + '.hr .v{text-align:right;font-variant-numeric:tabular-nums;font-weight:700;color:#22384F;white-space:nowrap}.hr .v small{display:block;font-weight:500;color:var(--mute);font-size:11.5px}'
    // lệch hai phía
    + '.dvh,.dvr{display:grid;grid-template-columns:minmax(110px,220px) minmax(0,1fr) 78px 54px;gap:4px 10px;align-items:center}'
    + '.dvh{font-size:11px;font-weight:700;color:var(--mute);text-transform:uppercase;white-space:nowrap;padding:0 0 5px;border-bottom:1px solid #DDE3EA}.dvh span:nth-child(2){text-align:center}.dvh span:nth-child(n+3){text-align:right}'
    + '.dvr{padding:7px 0;border-bottom:1px solid #DDE3EA;font-size:13px}.dvr.click{cursor:pointer}.dvr.click:hover{background:#F3F5F8}'
    + '.dvr .l b{display:block;color:#22384F;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dvr .l small{display:block;color:var(--mute);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.dvr .t{position:relative;height:16px}.dvr .t:before{content:"";position:absolute;left:50%;top:-5px;bottom:-5px;width:1px;background:#C8DCEF}'
    + '.dvr .t i{position:absolute;top:0;bottom:0;border-radius:2px}.dvr .n{text-align:right;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}'
    + '.dvf{display:flex;justify-content:space-between;font-size:12px;color:var(--mute);padding-top:6px}'
    + '@media(max-width:600px){.hr{grid-template-columns:minmax(0,1fr) auto}.hr .t{grid-column:1/-1;grid-row:2}'
    + '.dvh,.dvr{grid-template-columns:minmax(0,1fr) 70px 48px}.dvh span:nth-child(2){display:none}.dvr .t{grid-column:1/-1;grid-row:2}}'
    // thẻ Kỳ / Lũy kế
    + '.kc{background:#F3F5F8;border-radius:12px;overflow:hidden}.kc .kh{display:flex;gap:10px;align-items:center;background:#EAF1F8;color:#22384F;padding:8px 16px;font-weight:700;font-size:13.5px}'
    + '.kc.cum .kh{background:#35506B;color:#fff}.kc .kh span{font-size:10.5px;letter-spacing:.06em;background:#fff;color:#35506B;border-radius:4px;padding:1px 7px}'
    + '.kc .kb{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr);gap:14px;padding:12px 16px 8px}'
    + '.kc .kb>div+div{border-left:1px solid #DDE3EA;padding-left:14px}.kc .kb small{display:block;font-size:11px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:.03em}'
    + '.kc .big{font-size:30px;font-weight:700;font-variant-numeric:tabular-nums;color:#22384F;line-height:1.1;white-space:nowrap}.kc .mid{font-size:21px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.15;white-space:nowrap}'
    + '.kc .of{font-size:12.5px;color:var(--mute)}.kc .pb{margin:2px 16px 0;height:9px;background:#DDE3EA;border-radius:99px;position:relative;display:flex;overflow:visible}'
    + '.kc .pb i{display:block;height:100%}.kc .pb i:first-child{border-radius:99px 0 0 99px}.kc .pb b{position:absolute;top:-5px;bottom:-5px;width:2px;background:#22384F}'
    + '.kc .pb b:after{content:"Budget";position:absolute;bottom:100%;right:0;font-size:10.5px;font-weight:700;color:#22384F;white-space:nowrap}'
    + '.kc .pf{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:var(--mute);padding:8px 16px 12px}'
    + '@media(max-width:600px){.kc .kb{grid-template-columns:1fr 1fr}.kc .kb>div:first-child{grid-column:1/-1}.kc .kb>div:nth-child(2){border-left:0;padding-left:0}.kc .big{font-size:26px}}'
    // chip tháng
    + '.mch{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:0 0 6px}.mch .sep{width:1px;height:22px;background:#DDE3EA;margin:0 4px}'
    + '.mch button{display:inline-flex;align-items:center;gap:6px;border:1px solid #DDE3EA;background:#fff;border-radius:99px;padding:4px 11px;font-size:12.5px;font-weight:600;color:#22384F;cursor:pointer;white-space:nowrap}'
    + '.mch button i{width:8px;height:8px;border-radius:50%;flex:none}.mch button.on{background:#5B87B8;border-color:#5B87B8;color:#fff}.mch button.fc{border-style:dashed}'
    + '.mlg{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:12px;color:var(--mute);margin:0 0 14px}.mlg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}'
    // dải tóm tắt
    + '.sumb{background:#EAF1F8;border-left:4px solid #35506B;padding:10px 14px;margin:0 0 16px;font-size:13.5px;color:#2C3A48;border-radius:0 8px 8px 0}.sumb b{color:#22384F}';
  document.head.appendChild(css);
})();

function chLeg(items) { return '<div class="chl">' + items.map(function (x) { return '<span><i style="background:' + x[0] + '"></i>' + esc(x[1]) + '</span>'; }).join('') + '</div>'; }
function chHead(t, sub, right) { return '<div class="chh"><b>' + esc(t) + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + (right ? '<span class="sp"></span>' + right : '') + '</div>'; }

// Cột dọc. cats: [{label, hi, click, tip}]; series: [{name, color, vals:[], colors:[] (tuỳ chọn, theo từng cột), label:true}]
// o: {fmt, h, stack:true → các series chồng trong 1 cột, nhãn = tổng}
function chCols(cats, series, o) {
  o = o || {}; var fmt = o.fmt || function (v) { return String(Math.round(v)); }, max = 0;
  cats.forEach(function (c, i) {
    if (o.stack) { var t = 0; series.forEach(function (s) { t += Math.max(0, s.vals[i] || 0); }); max = Math.max(max, t); }
    else series.forEach(function (s) { max = Math.max(max, s.vals[i] || 0); });
  });
  max = max || 1;
  var G = o.gap, gmax = 0; if (G) G.vals.forEach(function (v) { gmax = Math.max(gmax, Math.abs(v || 0)); }); gmax = gmax || 1;
  return '<div class="chc" style="--h:' + (o.h || 170) + 'px">' + cats.map(function (c, i) {
    var bars;
    if (o.stack) {
      var t = 0; series.forEach(function (s) { t += Math.max(0, s.vals[i] || 0); });
      bars = '<i style="height:' + (t / max * 100).toFixed(1) + '%;max-width:34px" title="' + esc(c.label + ': ' + fmt(t)) + '">' + series.map(function (s) {
        var v = Math.max(0, s.vals[i] || 0); return v ? '<u style="height:' + (v / t * 100).toFixed(2) + '%;background:' + s.color + '" title="' + esc(s.name + ' · ' + c.label + ': ' + fmt(v)) + '"></u>' : ''; }).join('') + (t ? '<em>' + fmt(t) + '</em>' : '') + '</i>';
    } else bars = series.map(function (s) {
      var v = Math.max(0, s.vals[i] || 0), col = (s.colors && s.colors[i]) || s.color;
      return '<i style="height:' + (v / max * 100).toFixed(1) + '%;background:' + col + '" title="' + esc(s.name + ' · ' + c.label + ': ' + fmt(s.vals[i] || 0)) + '">' + (s.label && v ? '<em>' + fmt(v) + '</em>' : '') + '</i>'; }).join('');
    var gs = '';
    if (G) { var gv = G.vals[i] || 0, gg = G.good(gv), gh = Math.abs(gv) / gmax * 50, gcol = gv ? (gg ? CH_GOOD : CH_BAD) : 'var(--mute)';
      gs = '<div class="cgp">' + (gv ? '<i style="' + (gv > 0 ? 'bottom:50%' : 'top:50%') + ';height:' + gh.toFixed(1) + '%;background:' + (gg ? CH_GOODL : CH_BADL) + '"></i>' : '') + '</div><div class="cgv" style="color:' + gcol + '">' + (gv > 0 ? '+' : gv < 0 ? '−' : '') + (G.fmt || fmt)(Math.abs(gv)) + '</div>'; }
    return '<div class="cc' + (c.hi ? ' hi' : '') + (c.cls ? ' ' + c.cls : '') + (c.click ? ' click' : '') + '"' + (c.click ? ' onclick="' + c.click + '"' : '') + (c.tip ? ' title="' + esc(c.tip) + '"' : '') + '><div class="cbx">' + bars + '</div><div class="cl">' + esc(c.label) + '</div>' + gs + '</div>';
  }).join('') + '</div>';
}

// Thanh ngang (chồng). rows: [{label, sub, vals:[], mark (vạch, cùng thang), right, rsub, click}]; series: [{name,color}]
function chHBars(rows, series, o) {
  o = o || {}; var fmt = o.fmt || function (v) { return String(Math.round(v)); }, max = 0;
  rows.forEach(function (r) { var t = 0; r.vals.forEach(function (v) { t += Math.max(0, v || 0); }); max = Math.max(max, t, r.mark || 0); });
  max = max || 1;
  return rows.map(function (r) {
    var segs = r.vals.map(function (v, k) { v = Math.max(0, v || 0); var w = v / max * 100, c = series[k].color;
      return v ? '<i style="width:' + w.toFixed(2) + '%;background:' + c + ';color:' + chTx(c) + '" title="' + esc(series[k].name + ': ' + fmt(v)) + '">' + (w > 14 ? fmt(v) : '') + '</i>' : ''; }).join('');
    return '<div class="hr' + (r.click ? ' click' : '') + '"' + (r.click ? ' onclick="' + r.click + '"' : '') + '><div class="l"><b title="' + esc(r.label) + '">' + esc(r.label) + '</b>' + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</div>'
      + '<div class="t">' + segs + (r.mark ? '<b class="mk" style="left:calc(' + (r.mark / max * 100).toFixed(2) + '% - 1px)" title="' + esc((o.markName || 'Mốc') + ': ' + fmt(r.mark)) + '"></b>' : '') + '</div>'
      + '<div class="v">' + (r.right !== undefined ? r.right : '') + (r.rsub ? '<small>' + r.rsub + '</small>' : '') + '</div></div>';
  }).join('');
}

// Lệch hai phía quanh mốc 0. rows: [{label, sub, v, pct, click}]; o: {fmt, good(v)→bool, max, left, right}
function chDiv(rows, o) {
  o = o || {}; var fmt = o.fmt || function (v) { return String(Math.round(v)); }, max = o.max || 0;
  if (!max) rows.forEach(function (r) { max = Math.max(max, Math.abs(r.v || 0)); }); max = max || 1;
  return '<div class="dvh"><span>' + esc(o.head || 'Nhóm') + '</span><span>◀ ' + esc(o.left || 'dưới') + ' · ' + esc(o.right || 'trên') + ' ▶</span><span>Gap</span><span>%</span></div>'
    + rows.map(function (r) {
      var v = r.v || 0, bv = r.bar !== undefined ? r.bar : v, w = Math.min(50, Math.abs(bv) / max * 50), g = r.good !== undefined ? r.good : o.good ? o.good(v) : v >= 0, c = v ? (g ? CH_GOOD : CH_BAD) : 'var(--mute)';
      return '<div class="dvr' + (r.click ? ' click' : '') + '"' + (r.click ? ' onclick="' + r.click + '"' : '') + '><div class="l"><b title="' + esc(r.label) + '">' + esc(r.label) + '</b>' + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</div>'
        + '<div class="t">' + (v ? '<i style="' + (bv < 0 ? 'right:50%' : 'left:50%') + ';width:' + w.toFixed(2) + '%;background:' + (g ? CH_GOODL : CH_BADL) + '"></i>' : '') + '</div>'
        + '<div class="n" style="color:' + c + '">' + (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v)) + '</div><div class="n" style="color:' + c + '">' + (r.pct === null || r.pct === undefined ? '—' : (r.pct > 0 ? '+' : r.pct < 0 ? '−' : '') + Math.abs(r.pct) + '%') + '</div></div>';
    }).join('');
}

// Thẻ KPI kỳ / lũy kế: {cum, tag, title, label, val, of, gap, gapPct, goodGap, c3l, c3v, c3s, fa, bud, foot, footR, fmt}
function chKCard(k) {
  var sc = Math.max(k.fa || 0, k.bud || 0) || 1, inB = Math.min(k.fa || 0, k.bud || 0), over = Math.max(0, (k.fa || 0) - (k.bud || 0));
  var gc = k.gap ? (k.goodGap ? CH_GOOD : CH_BAD) : 'var(--mute)';
  return '<div class="kc' + (k.cum ? ' cum' : '') + '"><div class="kh"><span>' + esc(k.tag) + '</span>' + esc(k.title) + '</div>'
    + '<div class="kb"><div><small>' + esc(k.label) + '</small><div class="big">' + k.val + '</div><div class="of">' + k.of + '</div></div>'
    + '<div><small>Gap vs Budget</small><div class="mid" style="color:' + gc + '">' + k.gapPct + '</div><div class="of" style="color:' + gc + ';font-weight:700">' + k.gapTxt + '</div></div>'
    + '<div><small>' + esc(k.c3l) + '</small><div class="mid" style="color:#22384F">' + k.c3v + '</div><div class="of">' + k.c3s + '</div></div></div>'
    + '<div class="pb"><i style="width:' + (inB / sc * 100).toFixed(1) + '%;background:#5B87B8"></i><i style="width:' + (over / sc * 100).toFixed(1) + '%;background:' + (k.goodGap ? CH_GOOD : CH_BAD) + '"></i>'
    + (k.bud ? '<b style="left:calc(' + ((k.bud || 0) / sc * 100).toFixed(1) + '% - 1px)"></b>' : '') + '</div>'
    + '<div class="pf"><span>' + (k.foot || '') + '</span><span>' + (k.footR || '') + '</span></div></div>';
}
function kfmt(n) { n = n || 0; var a = Math.abs(n), s = n < 0 ? '−' : ''; return a >= 1e6 ? s + (a / 1e6).toFixed(2) + 'M' : a >= 1e4 ? s + Math.round(a / 1e3) + 'K' : a >= 1e3 ? s + (a / 1e3).toFixed(1) + 'K' : s + Math.round(a); }
