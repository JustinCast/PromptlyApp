import type { SetResult } from '@/types';
import { getScoreEmoji } from './scoring';
import { getRankFromXP } from './scoring';

export function generateEmojiGrid(setResult: SetResult, streak: number, totalXP: number, dayNumber?: number): string {
  const dayLabel = dayNumber ? `#${dayNumber}` : '';
  const stars = '⭐'.repeat(Math.min(5, Math.floor(setResult.overallScore / 20)));

  const exerciseEmojis = setResult.exerciseResults
    .map((r) => getScoreEmoji(r.scoring.overall))
    .join('');

  const cicsAvg = {
    context: Math.round(
      setResult.exerciseResults.reduce((s, r) => s + r.scoring.scores.context, 0) /
        setResult.exerciseResults.length
    ),
    intent: Math.round(
      setResult.exerciseResults.reduce((s, r) => s + r.scoring.scores.intent, 0) /
        setResult.exerciseResults.length
    ),
    clarity: Math.round(
      setResult.exerciseResults.reduce((s, r) => s + r.scoring.scores.clarity, 0) /
        setResult.exerciseResults.length
    ),
    specificity: Math.round(
      setResult.exerciseResults.reduce((s, r) => s + r.scoring.scores.specificity, 0) /
        setResult.exerciseResults.length
    ),
  };

  const cicsLine = `C:${getScoreEmoji(cicsAvg.context * 10)} I:${getScoreEmoji(cicsAvg.intent * 10)} C:${getScoreEmoji(cicsAvg.clarity * 10)} S:${getScoreEmoji(cicsAvg.specificity * 10)}`;

  const rank = getRankFromXP(totalXP);

  const lines = [
    `🧠 Promptly ${dayLabel}`,
    `${stars} ${setResult.overallScore}/100`,
    exerciseEmojis,
    cicsLine,
  ];

  if (streak > 0) {
    lines.push(`🔥 ${streak}-day streak`);
  }

  lines.push(`${rank.title} | promptly.app/play`);

  return lines.join('\n');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

export function getTwitterShareUrl(text: string): string {
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

export function getLinkedInShareUrl(url: string): string {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
}
