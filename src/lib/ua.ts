// פענוח קל של User-Agent → מכשיר / דפדפן / מערכת הפעלה (ללא תלות חיצונית).
export function parseUA(ua: string): { device: string; browser: string; os: string } {
  const u = ua || ''
  const os =
    /Windows/.test(u) ? 'Windows'
    : /iPhone|iPad|iPod/.test(u) ? 'iOS'
    : /Android/.test(u) ? 'Android'
    : /Mac OS X|Macintosh/.test(u) ? 'macOS'
    : /CrOS/.test(u) ? 'ChromeOS'
    : /Linux/.test(u) ? 'Linux'
    : 'אחר'
  const browser =
    /Edg\//.test(u) ? 'Edge'
    : /OPR\/|Opera/.test(u) ? 'Opera'
    : /SamsungBrowser/.test(u) ? 'Samsung'
    : /Firefox\//.test(u) ? 'Firefox'
    : /Chrome\//.test(u) && !/Chromium/.test(u) ? 'Chrome'
    : /Safari\//.test(u) ? 'Safari'
    : 'אחר'
  const device =
    /iPad|Tablet/.test(u) ? 'טאבלט'
    : /Mobile|iPhone|Android/.test(u) ? 'נייד'
    : 'מחשב'
  return { device, browser, os }
}
