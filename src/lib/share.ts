import type { SetResult } from '@/types';
import { getScoreEmoji } from './scoring';
import { getRankFromXP } from './scoring';

export function generateEmojiGrid(setResult: SetResult, streak: number, totalXP: number, dayNumber?: number): string {
  const dayLabel = dayNumber ? `#${dayNumber}` : '';
  const stars = '⭐'.repeat(Math.min(5, Math.floor(setResult.overallScore / 20)));

  const exerciseEmojis = setResult.exerciseResults
    .map((r) => getScoreEmoji(r.scoring.overall))
    .join('');

  // Compute average across all dimensions dynamically
  const firstScores = setResult.exerciseResults[0]?.scoring.scores || {};
  const dimKeys = Object.keys(firstScores);
  const dimLine = dimKeys
    .map((key) => {
      const avg = Math.round(
        setResult.exerciseResults.reduce((s, r) => s + (r.scoring.scores[key] || 0), 0) /
          setResult.exerciseResults.length
      );
      return `${key.charAt(0).toUpperCase()}:${getScoreEmoji(avg * 10)}`;
    })
    .join(' ');

  const rank = getRankFromXP(totalXP);

  const lines = [
    `🧠 Promptly ${dayLabel}`,
    `${stars} ${setResult.overallScore}/100`,
    exerciseEmojis,
    dimLine,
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
