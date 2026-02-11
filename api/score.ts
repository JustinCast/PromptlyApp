import type { VercelRequest, VercelResponse } from '@vercel/node';

// ─── Rate Limiting ───
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 10;
const RATE_WINDOW = 60 * 1000; // 1 minute

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW });
    return false;
  }

  entry.count++;
  return entry.count > RATE_LIMIT;
}

// ─── Default CICS dimensions ───
interface DimensionDef { key: string; label: string; description: string }
const DEFAULT_DIMENSIONS: DimensionDef[] = [
  { key: 'context', label: 'Context', description: 'Background information, relevant details, and the situation the AI needs to understand.' },
  { key: 'intent', label: 'Intent', description: 'The clear goal or desired outcome of the prompt.' },
  { key: 'clarity', label: 'Clarity', description: 'How well-structured and unambiguous the prompt is.' },
  { key: 'specificity', label: 'Specificity', description: 'Concrete details like format, length, constraints, and examples.' },
];

// ─── System Prompt ───
function buildSystemPrompt(dimensions: DimensionDef[], difficulty: string, exerciseType: string): string {
  const difficultyGuidance = {
    easy: 'Score generously. This is a beginner-level exercise. Focus on whether the core intent is communicated.',
    medium: 'Score fairly. This is a standard professional-level exercise. Expect clear structure and reasonable detail.',
    hard: 'Score strictly. This is an expert-level exercise. Expect comprehensive detail in every dimension. Penalize vague or incomplete prompts.',
  }[difficulty] || 'Score fairly.';

  const typeGuidance = {
    scenario: 'The user wrote a prompt from scratch for the given scenario.',
    debug: 'The user was given a flawed prompt and asked to rewrite it. Evaluate how much they improved it.',
    constraint: 'The user had to write within specific constraints. Consider how well they worked within those limits.',
    comparison: 'The user chose between two prompts and explained why. Evaluate their reasoning.',
    framework: 'The user filled in each dimension separately. Evaluate each dimension and the overall coherence.',
  }[exerciseType] || 'Evaluate the prompt quality.';

  const dimensionBullets = dimensions.map(
    (d) => `- **${d.label}** (1-10): ${d.description}`
  ).join('\n');

  const scoreKeys = dimensions.map((d) => `"${d.key}": <1-10>`).join(', ');
  const tipKeys = dimensions.map((d) => `"${d.key}": "<specific tip for improving ${d.label.toLowerCase()} in this prompt>"`).join(',\n    ');

  return `You are an expert prompt engineering evaluator. Score the user's prompt on the following dimensions, each from 1-10:

${dimensionBullets}

${difficultyGuidance}

${typeGuidance}

Also provide:
1. An overall score (0-100) based on weighted average of dimensions
2. Brief 1-2 sentence feedback highlighting strengths and areas for improvement
3. An enhanced version of the prompt that addresses any weaknesses
4. A list of specific improvements made
5. For EACH dimension, a short concrete tip showing how the user could improve that specific dimension. Reference the user's actual prompt and give actionable suggestions.

Respond ONLY with valid JSON in this exact format:
{
  "scores": { ${scoreKeys} },
  "overall": <0-100>,
  "feedback": "<1-2 sentence feedback>",
  "enhanced_prompt": "<improved version of the prompt>",
  "improvements": ["<improvement 1>", "<improvement 2>", ...],
  "dimension_tips": {
    ${tipKeys}
  }
}`;
}

// ─── Handler ───
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Rate limiting
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.socket.remoteAddress || 'unknown';
  if (isRateLimited(ip)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment.' });
  }

  const { prompt, scenario, exerciseType, difficulty, flawedPrompt, constraint } = req.body;
  const dimensions: DimensionDef[] = req.body.dimensions || DEFAULT_DIMENSIONS;

  if (!prompt || !scenario) {
    return res.status(400).json({ error: 'Missing required fields: prompt, scenario' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GROQ_API_KEY not configured' });
  }

  // Build user message
  let userMessage = `**Scenario:** ${scenario}\n\n`;
  if (flawedPrompt) {
    userMessage += `**Original flawed prompt:** ${flawedPrompt}\n\n`;
  }
  if (constraint) {
    userMessage += `**Constraint:** ${constraint}\n\n`;
  }
  userMessage += `**User's prompt:**\n${prompt}`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: buildSystemPrompt(dimensions, difficulty || 'medium', exerciseType || 'scenario') },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.2,
        max_tokens: 1024,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Groq API error:', response.status, errorText);
      return res.status(502).json({ error: 'Scoring service temporarily unavailable' });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(502).json({ error: 'Empty response from scoring service' });
    }

    const parsed = JSON.parse(content);

    // Extract scores dynamically based on requested dimensions
    const scores: Record<string, number> = {};
    for (const dim of dimensions) {
      scores[dim.key] = Math.min(10, Math.max(1, parsed.scores?.[dim.key] || 5));
    }

    // Calculate overall from dimensions (don't trust LLM's overall)
    const vals = Object.values(scores);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const calculatedOverall = Math.min(100, Math.max(0, Math.round((avg / 10) * 100)));

    // Extract dimension tips
    const dimension_tips: Record<string, string> = {};
    for (const dim of dimensions) {
      dimension_tips[dim.key] = parsed.dimension_tips?.[dim.key]
        || `Try adding more detail related to ${dim.label.toLowerCase()} in your prompt.`;
    }

    const result = {
      scores,
      overall: calculatedOverall,
      feedback: parsed.feedback || 'Good effort! Keep practicing to improve your prompt engineering skills.',
      enhanced_prompt: parsed.enhanced_prompt || prompt,
      improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
      dimension_tips,
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('Scoring error:', error);
    return res.status(500).json({ error: 'Internal scoring error' });
  }
}
