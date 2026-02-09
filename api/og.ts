import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { score, streak, day, rank } = req.query;

  const scoreNum = parseInt(score as string) || 0;
  const streakNum = parseInt(streak as string) || 0;
  const dayLabel = day ? `#${day}` : '';
  const rankLabel = (rank as string) || 'Prompt Engineer';

  const scoreColor = scoreNum >= 85 ? '#22c55e' : scoreNum >= 60 ? '#f59e0b' : '#ef4444';

  // Generate a simple SVG-based OG image
  const svg = `
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#0a0a0a;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#141414;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#bg)"/>
      <rect x="0" y="0" width="1200" height="4" fill="#3b82f6"/>

      <!-- Logo -->
      <text x="80" y="80" font-family="sans-serif" font-size="32" font-weight="bold" fill="#f5f5f5">Promptly</text>
      <text x="260" y="80" font-family="monospace" font-size="20" fill="#3b82f6">trainer</text>
      ${dayLabel ? `<text x="1120" y="80" font-family="monospace" font-size="24" fill="#666666" text-anchor="end">${dayLabel}</text>` : ''}

      <!-- Score -->
      <text x="600" y="300" font-family="monospace" font-size="140" font-weight="bold" fill="${scoreColor}" text-anchor="middle">${scoreNum}</text>
      <text x="600" y="350" font-family="sans-serif" font-size="28" fill="#a0a0a0" text-anchor="middle">/100</text>

      <!-- Rank -->
      <text x="600" y="430" font-family="sans-serif" font-size="28" fill="#f5f5f5" text-anchor="middle">${rankLabel}</text>

      <!-- Streak -->
      ${streakNum > 0 ? `<text x="600" y="480" font-family="sans-serif" font-size="22" fill="#f59e0b" text-anchor="middle">🔥 ${streakNum}-day streak</text>` : ''}

      <!-- URL -->
      <text x="600" y="580" font-family="monospace" font-size="20" fill="#666666" text-anchor="middle">promptly.app/play</text>
    </svg>
  `;

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.status(200).send(svg);
}
