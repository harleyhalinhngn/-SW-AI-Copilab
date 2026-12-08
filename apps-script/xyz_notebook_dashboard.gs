/**
 * Copilab - notebook XyZ dashboard (final presentation)
 *
 * XyZ hypothesis:
 *   "At least X = 20% of visitors who open the Copilab notebook
 *    will approve and run code that Coco proposes."
 *   H0: p = X,  H1: p < X  (left-tailed, same method as the midterm dashboard)
 *
 * Run buildNotebookDashboard() from the Apps Script editor. It (re)builds the "xyz_notebook" tab
 * from the "events" tab (events_doPost.gs). Run buildDashboard() once first: it makes the "exclude" tab.
 */
function buildNotebookDashboard() {
  var EV = 'events';           // <-- name of your events tab
  var X_TARGET = 0.2;          // <-- X of the XyZ hypothesis

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(EV)) throw new Error('No tab named "' + EV + '". Change EV at the top.');
  if (!ss.getSheetByName('exclude')) throw new Error('Run the old buildDashboard() once first (it creates the "exclude" tab).');

  /* ---------- formula helpers ---------- */
  var A = EV + '!A2:A', D = EV + '!D2:D', E = EV + '!E2:E', F = EV + '!F2:F', G = EV + '!G2:G';
  function notExcluded(rng) { return 'ISNA(MATCH(' + rng + ',exclude!D2:D,0))'; }
  // unique visitors whose rows match the condition(s)
  function uc(cond) {
    return '=IFERROR(ROWS(UNIQUE(FILTER(' + A + ',' + A + '<>"",' + cond + ',' + notExcluded(A) + '))),0)';
  }
  function ev(name) { return E + '="' + name + '"'; }
  var exploredCond = '((' + ev('file_open') + ')+(' + ev('tab_switch') + '))>0';

  /* ---------- rebuild the tab ---------- */
  var sh = ss.getSheetByName('xyz_notebook');
  if (sh) {
    sh.getCharts().forEach(function (c) { sh.removeChart(c); });
    sh.clear();
  } else {
    sh = ss.insertSheet('xyz_notebook');
  }
  sh.getRange('A1').setValue('Copilab notebook XyZ dashboard (updates automatically)')
    .setFontSize(14).setFontWeight('bold');

  /* ---------- funnel (D3:G10) ---------- */
  sh.getRange('D3:G3').setValues([['Step', 'Visitors', '% of landing', '% of notebook']]).setFontWeight('bold');
  var steps = [
    ['Landing page', uc(ev('landing_view'))],
    ['Opened notebook', uc(ev('notebook_open'))],
    ['Explored files / tabs', uc(exploredCond)],
    ['Chatted with Coco', uc(ev('coco_chat'))],
    ['Approved & ran code', uc(ev('code_approved'))],
    ['Saved to notebook', uc(ev('notebook_accepted'))],
    // signups only from visitors who are in the events log (same cohort as the funnel)
    ['Signed up', '=IFERROR(ROWS(UNIQUE(FILTER(tab_final!A2:A,tab_final!A2:A<>"",' +
      'ISNUMBER(MATCH(tab_final!A2:A,FILTER(' + A + ',' + ev('landing_view') + '),0)),' +
      notExcluded('tab_final!A2:A') + '))),0)']
  ];
  steps.forEach(function (s, i) {
    var r = 4 + i;
    sh.getRange(r, 4, 1, 4).setValues([[
      s[0], s[1],
      '=IF($E$4=0,"",E' + r + '/$E$4)',
      r >= 5 ? '=IF($E$5=0,"",E' + r + '/$E$5)' : ''
    ]]);
  });

  /* ---------- hypothesis test (A3:B11) ---------- */
  var rows = [
    ['X (목표 비율)', X_TARGET],
    ['Notebook visitors (n)', '=E5'],
    ['Approved & ran code (x)', '=E8'],
    ['Rate (p̂)', '=IF(B4=0,0,B5/B4)'],
    ['Z', '=IF(B4=0,"",(B6-B3)/SQRT(B3*(1-B3)/B4))'],
    ['p-value (Z, 왼쪽 단측)', '=IF(B4=0,"",NORM.S.DIST(B7,TRUE))'],
    ['Binomial exact p ← use this', '=IF(B4=0,"",BINOM.DIST(B5,B4,B3,TRUE))'],
    ['결과 (α = 0.05, exact)',
      '=IF(B4=0,"데이터 없음",IF(B9<0.05,"귀무가설 기각 → xyz 가설 기각","귀무가설 기각 못함 → xyz 가설 지지"))'],
    ['Last updated', '=NOW()']
  ];
  sh.getRange(3, 1, rows.length, 2).setValues(rows);
  sh.getRange('A3:A11').setFontWeight('bold');
  sh.getRange('B10').setFontWeight('bold');
  sh.getRange('A13').setValue('XyZ: At least X of visitors who open the Copilab notebook will approve and run code that Coco proposes.')
    .setFontStyle('italic');

  /* ---------- helper columns (R:T): one row per notebook visitor ---------- */
  sh.getRange('R1:T1').setValues([['notebook visitor', 'depth (1-5)', 'notebook seconds']]).setFontWeight('bold');
  sh.getRange('R2').setFormula('=IFERROR(UNIQUE(FILTER(' + A + ',' + A + '<>"",' + ev('notebook_open') + ',' + notExcluded(A) + ')),"")');
  // depth = how many of the 5 core steps this visitor reached
  function has(name) { return '(COUNTIFS(' + A + ',id,' + E + ',"' + name + '")>0)'; }
  var depth = has('notebook_open') +
    '+((COUNTIFS(' + A + ',id,' + E + ',"file_open")+COUNTIFS(' + A + ',id,' + E + ',"tab_switch"))>0)' +
    '+' + has('coco_chat') + '+' + has('code_approved') + '+' + has('notebook_accepted');
  sh.getRange('S2').setFormula('=MAP(R2:R,LAMBDA(id,IF(id="","",' + depth + ')))');
  var secs = 'SUMPRODUCT((' + A + '=id)*(' + D + '="notebook")*(' + E + '="time_on_page")*IFERROR(VALUE(' + F + '),0))';
  sh.getRange('T2').setFormula('=MAP(R2:R,LAMBDA(id,IF(id="","",' + secs + ')))');

  /* ---------- exploration depth (A15:B23) ---------- */
  sh.getRange('A15:B15').setValues([['Exploration depth (core steps reached)', 'Visitors']]).setFontWeight('bold');
  var labels = ['1 step (opened only)', '2 steps', '3 steps', '4 steps', '5 steps (everything)'];
  labels.forEach(function (lab, i) {
    sh.getRange(16 + i, 1, 1, 2).setValues([[lab, '=COUNTIF(S2:S,' + (i + 1) + ')']]);
  });
  sh.getRange('A21:B23').setValues([
    ['Average depth (out of 5)', '=IFERROR(AVERAGE(S2:S),"")'],
    ['Median time in notebook (s)', '=IFERROR(MEDIAN(T2:T),"")'],
    ['Average time in notebook (s)', '=IFERROR(AVERAGE(T2:T),"")']
  ]);
  sh.getRange('A21:A23').setFontWeight('bold');
  sh.getRange('A24').setValue('Steps: open notebook · explore files/tabs · chat with Coco · approve code · save to notebook')
    .setFontColor('#5A5788');

  /* ---------- entry points (D12:E18) ---------- */
  sh.getRange('D12:E12').setValues([['Entry point (cta_click)', 'Visitors']]).setFontWeight('bold');
  ['hero_button', 'header', 'preview_q1', 'preview_q2', 'preview_q3', 'feature_panel'].forEach(function (d, i) {
    sh.getRange(13 + i, 4, 1, 2).setValues([[d, uc(ev('cta_click') + ',' + F + '="' + d + '"')]]);
  });

  /* ---------- by device (D20:G22) ---------- */
  sh.getRange('D20:G20').setValues([['Device', 'Opened notebook', 'Chatted with Coco', 'Approved code']]).setFontWeight('bold');
  ['mobile', 'desktop'].forEach(function (dev, i) {
    var dc = ',' + G + '="' + dev + '"';
    sh.getRange(21 + i, 4, 1, 4).setValues([[dev,
      uc(ev('notebook_open') + dc), uc(ev('coco_chat') + dc), uc(ev('code_approved') + dc)]]);
  });

  /* ---------- formats ---------- */
  sh.getRangeList(['B3', 'B6', 'F4:G10']).setNumberFormat('0.0%');
  sh.getRange('B7').setNumberFormat('0.00');
  sh.getRange('B8:B9').setNumberFormat('0.0000');
  sh.getRange('B11').setNumberFormat('yyyy-mm-dd hh:mm');
  sh.getRange('B21:B23').setNumberFormat('0.0');
  sh.getRange('B3').setBackground('#E6F7F5').setNote('Change X here, everything else updates.');
  sh.setColumnWidth(1, 230);
  sh.setColumnWidth(2, 210);
  sh.setColumnWidth(4, 170);

  /* ---------- charts ---------- */
  function addChart(type, range, row, col, title, extra) {
    var b = sh.newChart().setChartType(type).addRange(sh.getRange(range))
      .setNumHeaders(1).setPosition(row, col, 0, 0)
      .setOption('title', title).setOption('width', 460).setOption('height', 300)
      .setOption('legend.position', 'none')
      .setOption('colors', ['#99DED6', '#B084E0', '#4A4492', '#FB80C0']);
    if (extra) extra(b);
    sh.insertChart(b.build());
  }
  addChart(Charts.ChartType.BAR, 'D3:E10', 3, 9, 'Funnel: landing → notebook → Coco → code');
  addChart(Charts.ChartType.COLUMN, 'A15:B20', 20, 9, 'How deep did notebook visitors explore?');
  addChart(Charts.ChartType.COLUMN, 'D12:E18', 37, 9, 'Which button brought people in?');

  sh.activate();
}
