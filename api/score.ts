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
function buildSystemPrompt(dimensions: DimensionDef[], difficulty: string, exerciseType: string, freeform: boolean): string {
  const difficultyGuidance = {
    easy: 'Score generously. This is a beginner-level exercise. Focus on whether the core intent is communicated.',
    medium: 'Score fairly. This is a standard professional-level exercise. Expect clear structure and reasonable detail.',
    hard: 'Score strictly. This is an expert-level exercise. Expect comprehensive detail in every dimension. Penalize vague or incomplete prompts.',
  }[difficulty] || 'Score fairly.';

  const typeGuidance = freeform
    ? 'The user submitted a standalone prompt for general feedback. Evaluate its quality as a general-purpose AI prompt.'
    : ({
        scenario: 'The user wrote a prompt from scratch for the given scenario.',
        debug: 'The user was given a flawed prompt and asked to rewrite it. Evaluate how much they improved it.',
        constraint: 'The user had to write within specific constraints. Consider how well they worked within those limits.',
        comparison: 'The user chose between two prompts and explained why. Evaluate their reasoning.',
        framework: 'The user filled in each dimension separately. Evaluate each dimension and the overall coherence.',
      }[exerciseType] || 'Evaluate the prompt quality.');

  const dimensionBullets = dimensions.map(
    (d) => `- **${d.label}** (1-10): ${d.description}`
  ).join('\n');

  const scoreKeys = dimensions.map((d) => `"${d.key}": <1-10>`).join(', ');
  const tipKeys = dimensions.map((d) => `"${d.key}": "<specific tip for improving ${d.label.toLowerCase()} in this prompt>"`).join(',\n    ');

  const relevanceBlock = freeform ? '' : `## STEP 1 — RELEVANCE CHECK (mandatory)
First, determine if the user's prompt actually addresses the given exercise scenario.

A prompt is OFF-TOPIC if:
- It talks about a different subject than the scenario requires
- It ignores the scenario and writes about something else entirely
- It is a generic prompt that could apply to anything and does not reference the specific task

**If the prompt is OFF-TOPIC: set EVERY dimension score to 1. Set overall to 5. In feedback, state clearly that the prompt does not address the exercise scenario. Do NOT reward clarity, intent, or any other dimension for an off-topic prompt. A well-written prompt about the wrong topic is still a bad answer.**

Only proceed to nuanced scoring if the prompt genuinely attempts to address the scenario.

`;

  const intro = freeform
    ? `You are an expert prompt engineering evaluator. The user wants feedback on how well-crafted their prompt is as a general-purpose AI prompt. Evaluate it on its own merits — there is no specific exercise scenario to match against.`
    : `You are an expert prompt engineering evaluator for a training app. The user is given an exercise scenario and must write a prompt that addresses it.`;

  return `${intro}

${relevanceBlock}## Dimension Scoring
Score each dimension from 1-10:
${dimensionBullets}

${difficultyGuidance}

${typeGuidance}

## Output
Provide:
1. An overall score (0-100) based on weighted average of dimensions
2. Brief 1-2 sentence feedback.${freeform ? '' : ' If off-topic, say so explicitly.'}
3. An enhanced version of the prompt that ${freeform ? 'addresses weaknesses and improves overall quality' : 'is relevant to the scenario and addresses weaknesses'}
4. A list of specific improvements made
5. For EACH dimension, a short concrete tip to improve that dimension. Reference the user's actual prompt.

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

  const { prompt, scenario, exerciseType, difficulty, flawedPrompt, constraint, freeform } = req.body;
  const dimensions: DimensionDef[] = req.body.dimensions || DEFAULT_DIMENSIONS;

  if (!prompt) {
    return res.status(400).json({ error: 'Missing required field: prompt' });
  }
  if (!freeform && !scenario) {
    return res.status(400).json({ error: 'Missing required field: scenario (required when not freeform)' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GROQ_API_KEY not configured' });
  }

  // Build user message — exclude scenario and exercise-specific fields when freeform
  let userMessage: string;
  if (freeform) {
    userMessage = `**User's prompt:**\n${prompt}`;
  } else {
    userMessage = `**Scenario:** ${scenario}\n\n`;
    if (flawedPrompt) {
      userMessage += `**Original flawed prompt:** ${flawedPrompt}\n\n`;
    }
    if (constraint) {
      userMessage += `**Constraint:** ${constraint}\n\n`;
    }
    userMessage += `**User's prompt:**\n${prompt}`;
  }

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
          { role: 'system', content: buildSystemPrompt(dimensions, difficulty || 'medium', exerciseType || 'scenario', !!freeform) },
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
      const raw = parsed.scores?.[dim.key];
      if (raw == null) {
        console.warn(`LLM response missing score for dimension "${dim.key}", defaulting to 5`);
      }
      scores[dim.key] = Math.min(10, Math.max(1, raw || 5));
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
