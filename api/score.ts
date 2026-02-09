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

// ─── System Prompt ───
function buildSystemPrompt(framework: string, difficulty: string, exerciseType: string): string {
  const difficultyGuidance = {
    easy: 'Score generously. This is a beginner-level exercise. Focus on whether the core intent is communicated.',
    medium: 'Score fairly. This is a standard professional-level exercise. Expect clear context, intent, and reasonable specificity.',
    hard: 'Score strictly. This is an expert-level exercise. Expect comprehensive context, precise intent, excellent clarity, and detailed specificity. Penalize vague or incomplete prompts.',
  }[difficulty] || 'Score fairly.';

  const typeGuidance = {
    scenario: 'The user wrote a prompt from scratch for the given scenario.',
    debug: 'The user was given a flawed prompt and asked to rewrite it. Evaluate how much they improved it.',
    constraint: 'The user had to write within specific constraints. Consider how well they worked within those limits.',
    comparison: 'The user chose between two prompts and explained why. Evaluate their reasoning.',
    framework: 'The user filled in each CICS dimension separately. Evaluate each dimension and the overall coherence.',
  }[exerciseType] || 'Evaluate the prompt quality.';

  return `You are an expert prompt engineering evaluator. Score the user's prompt on four CICS dimensions, each from 1-10:

- **Context** (1-10): How well does the prompt provide background, situation, and relevant details?
- **Intent** (1-10): How clearly does the prompt state the goal or desired outcome?
- **Clarity** (1-10): How well-structured, unambiguous, and easy to follow is the prompt?
- **Specificity** (1-10): How concrete are the details (format, length, constraints, examples)?

${difficultyGuidance}

${typeGuidance}

Also provide:
1. An overall score (0-100) based on weighted average of dimensions
2. Brief 1-2 sentence feedback highlighting strengths and areas for improvement
3. An enhanced version of the prompt that addresses any weaknesses
4. A list of specific improvements made
5. For EACH CICS dimension, a short concrete tip showing how the user could improve that specific dimension of their prompt. Reference the user's actual prompt and give a specific rewrite snippet or actionable suggestion.

Respond ONLY with valid JSON in this exact format:
{
  "scores": { "context": <1-10>, "intent": <1-10>, "clarity": <1-10>, "specificity": <1-10> },
  "overall": <0-100>,
  "feedback": "<1-2 sentence feedback>",
  "enhanced_prompt": "<improved version of the prompt>",
  "improvements": ["<improvement 1>", "<improvement 2>", ...],
  "dimension_tips": {
    "context": "<specific tip for improving context in this prompt>",
    "intent": "<specific tip for improving intent in this prompt>",
    "clarity": "<specific tip for improving clarity in this prompt>",
    "specificity": "<specific tip for improving specificity in this prompt>"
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

  const { prompt, scenario, exerciseType, framework, difficulty, flawedPrompt, constraint } = req.body;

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
          { role: 'system', content: buildSystemPrompt(framework || 'cics', difficulty || 'medium', exerciseType || 'scenario') },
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

    // Parse and validate
    const parsed = JSON.parse(content);

    // Ensure all required fields exist
    const scores = {
      context: Math.min(10, Math.max(1, parsed.scores?.context || 5)),
      intent: Math.min(10, Math.max(1, parsed.scores?.intent || 5)),
      clarity: Math.min(10, Math.max(1, parsed.scores?.clarity || 5)),
      specificity: Math.min(10, Math.max(1, parsed.scores?.specificity || 5)),
    };

    // Calculate overall from CICS dimensions (don't trust LLM's overall)
    const avg = (scores.context + scores.intent + scores.clarity + scores.specificity) / 4;
    const calculatedOverall = Math.min(100, Math.max(0, Math.round((avg / 10) * 100)));

    const defaultTips = {
      context: 'Add more background information about your situation and environment.',
      intent: 'State your goal or desired outcome more explicitly.',
      clarity: 'Break complex requests into numbered steps for clearer structure.',
      specificity: 'Include concrete details like format, length, constraints, or examples.',
    };

    const result = {
      scores,
      overall: calculatedOverall,
      feedback: parsed.feedback || 'Good effort! Keep practicing to improve your prompt engineering skills.',
      enhanced_prompt: parsed.enhanced_prompt || prompt,
      improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
      dimension_tips: {
        context: parsed.dimension_tips?.context || defaultTips.context,
        intent: parsed.dimension_tips?.intent || defaultTips.intent,
        clarity: parsed.dimension_tips?.clarity || defaultTips.clarity,
        specificity: parsed.dimension_tips?.specificity || defaultTips.specificity,
      },
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('Scoring error:', error);
    return res.status(500).json({ error: 'Internal scoring error' });
  }
}
