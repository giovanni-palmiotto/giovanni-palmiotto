import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function getFFmpeg() {
  const installer = fileURLToPath(new URL('./Get-FFmpeg.ps1', import.meta.url));
  const bin = execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', installer], {
    encoding: 'utf8',
    windowsHide: true
  }).trim();
  return join(bin, 'ffmpeg.exe');
}
