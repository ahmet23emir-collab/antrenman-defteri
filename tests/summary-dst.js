/* Test only. GÖREV 14: week boundaries across summer/winter time.
   Takes the app's own date helpers out of index.html and runs them under time zones that switch clocks.
   Usage: TZ=Europe/Berlin node tests/summary-dst.js  (also America/New_York, Europe/Istanbul) */
var fs = require('fs');
var src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
var code = ['ymd', 'parseYmd', 'addDays', 'dayDiff', 'mondayOf'].map(function (n) {
  var m = src.match(new RegExp('  function ' + n + '\\([^)]*\\) \\{[^\\n]*\\}\\n'));
  if (!m) { throw new Error('bulunamadı: ' + n); }
  return m[0];
}).join('');
var f = new Function(code + 'return { ymd: ymd, parseYmd: parseYmd, addDays: addDays, dayDiff: dayDiff, mondayOf: mondayOf };')();
var errs = [];
function eq(a, b, m) { if (a !== b) { errs.push(m + ': ' + a + ' != ' + b); } }
/* Europe: clocks change on Sun 2026-03-29 and Sun 2026-10-25; US: Sun 2026-03-08 and Sun 2026-11-01 */
[['2026-03-29', '2026-03-23'], ['2026-03-30', '2026-03-30'], ['2026-03-28', '2026-03-23'], ['2026-10-25', '2026-10-19'], ['2026-10-26', '2026-10-26'],
 ['2026-03-08', '2026-03-02'], ['2026-03-09', '2026-03-09'], ['2026-11-01', '2026-10-26'], ['2026-11-02', '2026-11-02'], ['2026-01-01', '2025-12-29']].forEach(function (c) {
  eq(f.mondayOf(c[0]), c[1], 'mondayOf(' + c[0] + ')');
});
eq(f.addDays('2026-03-29', 1), '2026-03-30', 'addDays yaz saati');
eq(f.addDays('2026-10-25', 1), '2026-10-26', 'addDays kış saati');
eq(f.addDays('2026-03-23', 6), '2026-03-29', 'hafta sonu (Pazar) yaz saati haftası');
eq(f.dayDiff('2026-03-30', '2026-03-23'), 7, 'dayDiff yaz saati haftası');
eq(f.dayDiff('2026-10-26', '2026-10-19'), 7, 'dayDiff kış saati haftası');
/* every day of a year maps to a Monday 0..6 days before it, and consecutive weeks are 7 days apart */
for (var d = '2026-01-01'; d <= '2026-12-31'; d = f.addDays(d, 1)) {
  var mo = f.mondayOf(d), k = f.dayDiff(d, mo);
  if (k < 0 || k > 6 || f.parseYmd(mo).getDay() !== 1) { errs.push('gün ' + d + ' -> ' + mo); }
}
var wi = []; for (var w = '2026-01-05'; w <= '2026-12-28'; w = f.addDays(w, 7)) { wi.push(Math.round(f.dayDiff(w, '2024-01-01') / 7)); }
for (var i = 1; i < wi.length; i++) { if (wi[i] !== wi[i - 1] + 1) { errs.push('hafta sırası atladı: ' + wi[i - 1] + ' -> ' + wi[i]); } }
console.log(JSON.stringify({ tz: process.env.TZ || Intl.DateTimeFormat().resolvedOptions().timeZone, pass: errs.length === 0, errors: errs.slice(0, 10) }));
process.exit(errs.length ? 1 : 0);
