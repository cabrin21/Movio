import type { SubtitleCue } from '../types/media';

function formatVttTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function buildVttContent(cues: SubtitleCue[], lang: 'fr' | 'en'): string {
  const lines = ['WEBVTT', ''];
  cues.forEach((cue, index) => {
    lines.push(String(index + 1));
    lines.push(`${formatVttTime(cue.startSec)} --> ${formatVttTime(cue.endSec)}`);
    lines.push(lang === 'fr' ? cue.fr : cue.en);
    lines.push('');
  });
  return lines.join('\n');
}

export function createVttBlobUrl(cues: SubtitleCue[], lang: 'fr' | 'en'): string {
  const content = buildVttContent(cues, lang);
  const blob = new Blob([content], { type: 'text/vtt;charset=utf-8' });
  return URL.createObjectURL(blob);
}

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}
