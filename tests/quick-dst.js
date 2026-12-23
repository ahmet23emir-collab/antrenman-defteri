/* Test only. GÖREV 20: the evening card starts at 20:00 local time, also on the days clocks change.
   Takes eodHour out of index.html. Usage: node tests/quick-dst.js Europe/Berlin (also America/New_York, Europe/Istanbul; default: every one) */
if (process.argv[2]) { process.env.TZ = process.argv[2]; }
var fs = require('fs');
var src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
var m = src.match(/  function eodHour\([^)]*\) \{[^\n]*\}\n/);
if (!m) { throw new Error('eodHour bulunamadı'); }
var eodHour = new Function(m[0] + 'return eodHour;')();
var errs = [];
function at(y, mo, d, h, mi) { return new Date(y, mo - 1, d, h, mi).getTime(); }
/* ordinary day, both clock-change days in Europe and the US, New Year's Eve */
[[2026, 12, 22], [2026, 3, 29], [2026, 10, 25], [2026, 3, 8], [2026, 11, 1], [2026, 12, 31]].forEach(function (c) {
  var tag = c.join('-');
  if (eodHour(at(c[0], c[1], c[2], 19, 59))) { errs.push(tag + ' 19:59 kart açık'); }
  if (!eodHour(at(c[0], c[1], c[2], 20, 0))) { errs.push(tag + ' 20:00 kart kapalı'); }
  if (!eodHour(at(c[0], c[1], c[2], 23, 59))) { errs.push(tag + ' 23:59 kart kapalı'); }
  if (eodHour(at(c[0], c[1], c[2], 0, 0))) { errs.push(tag + ' 00:00 kart açık'); }
  if (eodHour(at(c[0], c[1], c[2], 12, 0))) { errs.push(tag + ' 12:00 kart açık'); }
  /* 24 hours after 20:30 the day before: on a clock-change day that is 19:30 or 21:30, and only the local hour decides */
  var prev = at(c[0], c[1], c[2], 20, 30) - 86400000, h = new Date(prev).getHours();
  if (eodHour(prev) !== (h >= 20)) { errs.push(tag + ' 24 saat öncesi yerel saati izlemedi'); }
});
console.log(JSON.stringify({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone, offsets: [new Date(2026, 2, 28, 12).getTimezoneOffset(), new Date(2026, 2, 30, 12).getTimezoneOffset()], pass: errs.length === 0, errors: errs }));
process.exit(errs.length ? 1 : 0);
