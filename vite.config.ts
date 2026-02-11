import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { IncomingMessage, ServerResponse } from 'http'

// Dev-only plugin that handles /api/* routes so the Vercel serverless
// functions work locally without needing `vercel dev`.
function apiDevPlugin(): Plugin {
  let env: Record<string, string> = {}

  return {
    name: 'api-dev-server',
    configResolved(config) {
      env = loadEnv(config.mode, config.root, '')
    },
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        if (!req.url?.startsWith('/api/')) return next()

        // Parse JSON body for POST requests
        const body = await parseBody(req)

        if (req.url === '/api/score' && req.method === 'POST') {
          return handleScore(body, env, res)
        }

        if (req.url?.startsWith('/api/og')) {
          return handleOg(req.url, res)
        }

        res.writeHead(404, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'Not found' }))
      })
    },
  }
}

// ─── Body parser helper ───
function parseBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    if (req.method !== 'POST') return resolve({})
    let data = ''
    req.on('data', (chunk: Buffer) => { data += chunk.toString() })
    req.on('end', () => {
      try { resolve(JSON.parse(data)) }
      catch { resolve({}) }
    })
  })
}

// ─── Default CICS dimensions (used when none provided) ───
interface DimensionDef { key: string; label: string; description: string }
const DEFAULT_DIMENSIONS: DimensionDef[] = [
  { key: 'context', label: 'Context', description: 'Background information, relevant details, and the situation the AI needs to understand.' },
  { key: 'intent', label: 'Intent', description: 'The clear goal or desired outcome of the prompt.' },
  { key: 'clarity', label: 'Clarity', description: 'How well-structured and unambiguous the prompt is.' },
  { key: 'specificity', label: 'Specificity', description: 'Concrete details like format, length, constraints, and examples.' },
]

// ─── /api/score handler ───
function buildSystemPrompt(dimensions: DimensionDef[], difficulty: string, exerciseType: string): string {
  const difficultyGuidance: Record<string, string> = {
    easy: 'Score generously. This is a beginner-level exercise. Focus on whether the core intent is communicated.',
    medium: 'Score fairly. This is a standard professional-level exercise. Expect clear structure and reasonable detail.',
    hard: 'Score strictly. This is an expert-level exercise. Expect comprehensive detail in every dimension. Penalize vague or incomplete prompts.',
  }

  const typeGuidance: Record<string, string> = {
    scenario: 'The user wrote a prompt from scratch for the given scenario.',
    debug: 'The user was given a flawed prompt and asked to rewrite it. Evaluate how much they improved it.',
    constraint: 'The user had to write within specific constraints. Consider how well they worked within those limits.',
    comparison: 'The user chose between two prompts and explained why. Evaluate their reasoning.',
    framework: 'The user filled in each dimension separately. Evaluate each dimension and the overall coherence.',
  }

  const dimensionBullets = dimensions.map(
    (d) => `- **${d.label}** (1-10): ${d.description}`
  ).join('\n')

  const scoreKeys = dimensions.map((d) => `"${d.key}": <1-10>`).join(', ')
  const tipKeys = dimensions.map((d) => `"${d.key}": "<specific tip for improving ${d.label.toLowerCase()} in this prompt>"`).join(',\n    ')

  return `You are an expert prompt engineering evaluator. Score the user's prompt on the following dimensions, each from 1-10:

${dimensionBullets}

${difficultyGuidance[difficulty] || 'Score fairly.'}

${typeGuidance[exerciseType] || 'Evaluate the prompt quality.'}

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
}`
}

async function handleScore(
  body: Record<string, unknown>,
  env: Record<string, string>,
  res: ServerResponse,
) {
  res.setHeader('Content-Type', 'application/json')

  const { prompt, scenario, exerciseType, difficulty, flawedPrompt, constraint } = body as Record<string, string>
  const dimensions = (body.dimensions as DimensionDef[] | undefined) || DEFAULT_DIMENSIONS

  if (!prompt || !scenario) {
    res.writeHead(400)
    return res.end(JSON.stringify({ error: 'Missing required fields: prompt, scenario' }))
  }

  const apiKey = env.GROQ_API_KEY
  if (!apiKey) {
    res.writeHead(500)
    return res.end(JSON.stringify({ error: 'GROQ_API_KEY not set in .env file' }))
  }

  let userMessage = `**Scenario:** ${scenario}\n\n`
  if (flawedPrompt) userMessage += `**Original flawed prompt:** ${flawedPrompt}\n\n`
  if (constraint) userMessage += `**Constraint:** ${constraint}\n\n`
  userMessage += `**User's prompt:**\n${prompt}`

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
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Groq API error:', response.status, errorText)
      res.writeHead(502)
      return res.end(JSON.stringify({ error: 'Scoring service temporarily unavailable' }))
    }

    const data = await response.json() as { choices?: { message?: { content?: string } }[] }
    const content = data.choices?.[0]?.message?.content

    if (!content) {
      res.writeHead(502)
      return res.end(JSON.stringify({ error: 'Empty response from scoring service' }))
    }

    const parsed = JSON.parse(content)

    // Extract scores dynamically based on requested dimensions
    const scores: Record<string, number> = {}
    for (const dim of dimensions) {
      scores[dim.key] = Math.min(10, Math.max(1, parsed.scores?.[dim.key] || 5))
    }

    // Calculate overall from dimensions (don't trust LLM's overall)
    const vals = Object.values(scores)
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length
    const calculatedOverall = Math.min(100, Math.max(0, Math.round((avg / 10) * 100)))

    // Extract dimension tips
    const dimension_tips: Record<string, string> = {}
    for (const dim of dimensions) {
      dimension_tips[dim.key] = parsed.dimension_tips?.[dim.key]
        || `Try adding more detail related to ${dim.label.toLowerCase()} in your prompt.`
    }

    const result = {
      scores,
      overall: calculatedOverall,
      feedback: parsed.feedback || 'Good effort! Keep practicing to improve your prompt engineering skills.',
      enhanced_prompt: parsed.enhanced_prompt || prompt,
      improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
      dimension_tips,
    }

    res.writeHead(200)
    return res.end(JSON.stringify(result))
  } catch (error) {
    console.error('Scoring error:', error)
    res.writeHead(500)
    return res.end(JSON.stringify({ error: 'Internal scoring error' }))
  }
}

// ─── /api/og handler ───
function handleOg(url: string, res: ServerResponse) {
  const params = new URL(url, 'http://localhost').searchParams
  const score = parseInt(params.get('score') || '0')
  const streak = parseInt(params.get('streak') || '0')
  const day = params.get('day') || ''
  const rank = params.get('rank') || 'Prompt Engineer'
  const scoreColor = score >= 85 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444'

  const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#0a0a0a"/>
    <rect x="0" y="0" width="1200" height="4" fill="#3b82f6"/>
    <text x="80" y="80" font-family="sans-serif" font-size="32" font-weight="bold" fill="#f5f5f5">Promptly</text>
    <text x="260" y="80" font-family="monospace" font-size="20" fill="#3b82f6">trainer</text>
    ${day ? `<text x="1120" y="80" font-family="monospace" font-size="24" fill="#666" text-anchor="end">#${day}</text>` : ''}
    <text x="600" y="300" font-family="monospace" font-size="140" font-weight="bold" fill="${scoreColor}" text-anchor="middle">${score}</text>
    <text x="600" y="350" font-family="sans-serif" font-size="28" fill="#a0a0a0" text-anchor="middle">/100</text>
    <text x="600" y="430" font-family="sans-serif" font-size="28" fill="#f5f5f5" text-anchor="middle">${rank}</text>
    ${streak > 0 ? `<text x="600" y="480" font-family="sans-serif" font-size="22" fill="#f59e0b" text-anchor="middle">🔥 ${streak}-day streak</text>` : ''}
    <text x="600" y="580" font-family="monospace" font-size="20" fill="#666" text-anchor="middle">promptly.app/play</text>
  </svg>`

  res.setHeader('Content-Type', 'image/svg+xml')
  res.writeHead(200)
  res.end(svg)
}

// ─── Vite Config ───
export default defineConfig({
  plugins: [react(), tailwindcss(), apiDevPlugin()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})
