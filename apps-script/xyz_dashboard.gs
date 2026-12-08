/*
 * Copilab - midterm XyZ dashboard (landing page signups)
 * Run buildDashboard() once from the Apps Script editor. It (re)builds the "xyz" tab.
 * Uses the "visitors" and "tab_final" tabs filled by doGet (Code.gs).
 */
function buildDashboard() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  /* ---------- 1. "exclude" tab: test rows and my own visits ---------- */
  var ex = ss.getSheetByName('exclude');
  if (!ex) {
    ex = ss.insertSheet('exclude');
    // visitor IDs to skip (your own test visits). Add yours here or later in the "exclude" tab.
    var ids = ['test01'];
    ex.getRange(2, 1, ids.length, 1).setValues(ids.map(function (i) { return [i]; }));
    ex.getRange('B2').setValue('0.0.0.0');   // <-- your own wifi IP, to skip your visits
  }
  ex.getRange('A1:D1')
    .setValues([['IDs to skip (tests / me)', 'IPs to skip (my wifi)', '', 'All skipped IDs (automatic)']])
    .setFontWeight('bold');
  // column D = the IDs in column A + every visitor ID that came from an IP in column B
  var fromIp = 'IFERROR(FILTER(visitors!A2:A,ISNUMBER(MATCH(visitors!C2:C,B2:B,0))),"")';
  ex.getRange('D2').setFormula(
    '=IFERROR(UNIQUE(FILTER({A2:A;' + fromIp + '},{A2:A;' + fromIp + '}<>"")),"-")');
  ex.setColumnWidths(1, 4, 190);

  var EX = 'exclude!D2:D';
  function notExcluded(rng) { return 'ISNA(MATCH(' + rng + ',' + EX + ',0))'; }

  /* ---------- 2. "xyz" tab (rebuilt from scratch each run) ---------- */
  var sh = ss.getSheetByName('xyz');
  if (sh) {
    sh.getCharts().forEach(function (c) { sh.removeChart(c); });
    sh.clear();
  } else {
    sh = ss.insertSheet('xyz');
  }

  sh.getRange('A1').setValue('Copilab XyZ dashboard (updates automatically)')
    .setFontSize(14).setFontWeight('bold');

  // ----- hypothesis test -----
  var both = '{visitors!A2:A;tab_final!A2:A}';
  var rows = [
    ['X (목표 비율)', 0.1],
    ['Unique visitors (n)',
      '=IFERROR(COUNTUNIQUE(FILTER(' + both + ',' + both + '<>"",' + notExcluded(both) + ')),0)'],
    ['Signups (x)',
      '=IFERROR(COUNTUNIQUE(FILTER(tab_final!A2:A,tab_final!A2:A<>"",' + notExcluded('tab_final!A2:A') + ')),0)'],
    ['Signup rate (p̂)', '=IF(B4=0,0,B5/B4)'],
    ['Z', '=IF(B4=0,"",(B6-B3)/SQRT(B3*(1-B3)/B4))'],
    ['p-value (왼쪽 단측)', '=IF(B4=0,"",NORM.S.DIST(B7,TRUE))'],
    ['Binomial exact p', '=IF(B4=0,"",BINOM.DIST(B5,B4,B3,TRUE))'],
    ['결과 (α = 0.05)',
      '=IF(B4=0,"데이터 없음",IF(B8<0.05,"귀무가설 기각 → xyz 가설 기각","귀무가설 기각 못함 → xyz 가설 지지"))'],
    ['Last updated', '=NOW()']
  ];
  sh.getRange(3, 1, rows.length, 2).setValues(rows);
  sh.getRange('A3:A11').setFontWeight('bold');
  sh.getRange('B10').setFontWeight('bold');

  // ----- rate vs target (for the first chart) -----
  sh.getRange('A13:B15').setValues([['Compare', 'Rate'], ['Target (X)', '=B3'], ['Observed', '=B6']]);
  sh.getRange('A13:B13').setFontWeight('bold');

  // ----- by device -----
  sh.getRange('D3:G3').setValues([['Device', 'Visitors', 'Signups', 'Signup rate']]).setFontWeight('bold');
  ['mobile', 'desktop'].forEach(function (dev, i) {
    var r = 4 + i;
    sh.getRange(r, 4, 1, 4).setValues([[dev,
      '=IFERROR(COUNTUNIQUE(FILTER(visitors!A2:A,visitors!A2:A<>"",visitors!G2:G=D' + r + ',' + notExcluded('visitors!A2:A') + ')),0)',
      '=IFERROR(COUNTUNIQUE(FILTER(tab_final!A2:A,ISNUMBER(MATCH(tab_final!A2:A,FILTER(visitors!A2:A,visitors!G2:G=D' + r + '),0)),' + notExcluded('tab_final!A2:A') + ')),0)',
      '=IF(E' + r + '=0,"",F' + r + '/E' + r + ')']]);
  });

  // ----- by channel (?utm=...) : type more channel names in column D if you need -----
  sh.getRange('D8:G8').setValues([['Channel (utm)', 'Visitors', 'Signups', 'Signup rate']]).setFontWeight('bold');
  ['(none)', 'everytime', 'insta', 'kakao'].forEach(function (ch, i) {
    var r = 9 + i;
    var cond = 'IF(D' + r + '="(none)",visitors!F2:F="",visitors!F2:F=D' + r + ')';
    sh.getRange(r, 4, 1, 4).setValues([[ch,
      '=IFERROR(COUNTUNIQUE(FILTER(visitors!A2:A,visitors!A2:A<>"",' + cond + ',' + notExcluded('visitors!A2:A') + ')),0)',
      '=IFERROR(COUNTUNIQUE(FILTER(tab_final!A2:A,ISNUMBER(MATCH(tab_final!A2:A,FILTER(visitors!A2:A,' + cond + '),0)),' + notExcluded('tab_final!A2:A') + ')),0)',
      '=IF(E' + r + '=0,"",F' + r + '/E' + r + ')']]);
  });

  // ----- visits per day -----
  sh.getRange('D15').setFormula(
    '=IFERROR(QUERY(visitors!A2:E,"select toDate(E), count(A) where A is not null ' +
    'group by toDate(E) label toDate(E) \'Date\', count(A) \'Visits\'",0),"(time_stamp is stored as text)")');

  // ----- formats -----
  sh.getRangeList(['B3', 'B6', 'B14:B15', 'G4:G5', 'G9:G12']).setNumberFormat('0.0%');
  sh.getRange('B7').setNumberFormat('0.00');
  sh.getRange('B8:B9').setNumberFormat('0.0000');
  sh.getRange('B11').setNumberFormat('yyyy-mm-dd hh:mm');
  sh.getRange('D16:D60').setNumberFormat('yyyy-mm-dd');
  sh.setColumnWidth(1, 170);
  sh.setColumnWidth(2, 230);
  sh.setColumnWidth(4, 120);
  sh.getRange('B3').setBackground('#E6F7F5').setNote('Change X here, everything else updates.');

  /* ---------- 3. charts ---------- */
  function addChart(type, range, row, col, title, extra) {
    var b = sh.newChart().setChartType(type).addRange(sh.getRange(range))
      .setNumHeaders(1).setPosition(row, col, 0, 0)
      .setOption('title', title).setOption('width', 460).setOption('height', 300)
      .setOption('colors', ['#99DED6', '#B084E0', '#4A4492', '#FB80C0']);
    if (extra) extra(b);
    sh.insertChart(b.build());
  }
  addChart(Charts.ChartType.COLUMN, 'A13:B15', 3, 9, 'Signup rate vs target X',
    function (b) { b.setOption('legend.position', 'none').setOption('vAxis.format', 'percent').setOption('vAxis.minValue', 0); });
  addChart(Charts.ChartType.PIE, 'D3:E5', 3, 15, 'Visitors by device');
  addChart(Charts.ChartType.COLUMN, 'D8:F12', 20, 9, 'Visitors & signups by channel');
  addChart(Charts.ChartType.LINE, 'D15:E45', 20, 15, 'Visits per day');

  sh.activate();
}
