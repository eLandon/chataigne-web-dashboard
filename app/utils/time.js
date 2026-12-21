// Time display of Float and Integer parameters (Time style), as
// hh:mm:ss.mmm; a negative value gets a leading minus sign.
function pad(n, size) {
  let s = String(n);
  while (s.length < size) s = "0" + s;
  return s;
}

export function formatTime(value) {
  let v = Number(value);
  if (isNaN(v)) return "";
  let sign = v < 0 ? "-" : "";
  let totalMs = Math.round(Math.abs(v) * 1000);
  let ms = totalMs % 1000;
  let totalSeconds = Math.floor(totalMs / 1000);
  let seconds = totalSeconds % 60;
  let minutes = Math.floor(totalSeconds / 60) % 60;
  let hours = Math.floor(totalSeconds / 3600);
  return sign + pad(hours, 2) + ":" + pad(minutes, 2) + ":" + pad(seconds, 2) + "." + pad(ms, 3);
}

// "[-][[hh:]mm:]ss[.mmm]" -> seconds (NaN if not a time)
export function parseTime(text) {
  let t = String(text).trim();
  let sign = 1;
  if (t.startsWith("-")) { sign = -1; t = t.slice(1); }
  let parts = t.split(":");
  if (parts.length > 3) return NaN;
  let seconds = 0;
  for (const p of parts) {
    let n = parseFloat(p || "0");
    if (isNaN(n)) return NaN;
    seconds = seconds * 60 + n;
  }
  return sign * seconds;
}
