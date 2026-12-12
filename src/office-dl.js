// GRIT AI Office installers, served from our own payments server as normal file downloads.
export const OFFICE_DL = 'https://pay.grittech.io/get/office/';

// Best guess at this computer: Windows, Mac with Apple chip, or Intel Mac. null = let the person pick.
export function officePlatform() {
  const ua = navigator.userAgent || '';
  if (/Windows/i.test(ua)) return 'windows';
  if (!/Macintosh|Mac OS X/i.test(ua) || /iPhone|iPad/i.test(ua) || navigator.maxTouchPoints > 1) return null;
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/Apple M\d|Apple GPU/i.test(gpu)) return 'mac-arm64';
    if (/Intel|AMD|Radeon|NVIDIA/i.test(gpu)) return 'mac-x86_64';
  } catch { /* */ }
  return 'mac-arm64'; // most Macs sold since 2020
}

// Start the download in place (the file arrives as an attachment, so the page stays put).
export function startOfficeDownload(platform) {
  const a = document.createElement('a');
  a.href = OFFICE_DL + platform; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}
