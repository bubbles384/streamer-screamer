import { spawnSync } from 'node:child_process';
import ffmpeg from '@ffmpeg-installer/ffmpeg';

export function runFfmpeg(args) {
  const result = spawnSync(ffmpeg.path, ['-hide_banner', '-nostdin', ...args], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  if (result.error) throw result.error;
  return result;
}

export function parseAudioInfo(info) {
  const duration = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(info);
  const channels = /Audio:.*?\b(mono|stereo|\d+ channels)\b/.exec(info);
  const format = /Input #\d+, (.+?), from /.exec(info);
  const codec = /Audio: ([a-z0-9_]+)/i.exec(info);
  if (!duration || !channels || !format || !codec) throw new Error('Cannot read audio format, duration or channels');
  const [, h, m, s] = duration;
  return { format: format[1], codec: codec[1].toLowerCase(), lengthMs: Math.round((Number(h) * 3600 + Number(m) * 60 + Number(s)) * 1000), channels: channels[1] === 'mono' ? 1 : channels[1] === 'stereo' ? 2 : Number.parseInt(channels[1]) };
}

export function probeAudio(file) {
  return parseAudioInfo(runFfmpeg(['-i', file]).stderr);
}

export function outputPaths(asset) {
  return asset.kind === 'audio' ? [`${asset.path}.ogg`, `${asset.path}.m4a`] : [asset.path];
}
