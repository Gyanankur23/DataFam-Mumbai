import type { VercelRequest, VercelResponse } from '@vercel/node'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return res.status(503).json({ error: 'Daily insight is not configured.' })

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: 'Write one original, warm, practical daily insight for DataFam Mumbai, a community for students and aspiring data professionals. Keep it to one sentence under 24 words. Focus on curiosity, data learning, thoughtful questions, or sharing work. Return only the sentence.',
            }],
          }],
          generationConfig: { maxOutputTokens: 70, temperature: 0.8 },
        }),
      },
    )

    if (!response.ok) {
      return res.status(502).json({ error: 'Daily insight provider is temporarily unavailable.' })
    }

    const payload: unknown = await response.json()
    if (!isRecord(payload) || !Array.isArray(payload.candidates)) {
      return res.status(502).json({ error: 'Daily insight response was not readable.' })
    }

    const candidate = payload.candidates[0]
    if (!isRecord(candidate) || !isRecord(candidate.content) || !Array.isArray(candidate.content.parts)) {
      return res.status(502).json({ error: 'Daily insight response did not contain text.' })
    }

    const firstPart = candidate.content.parts[0]
    if (!isRecord(firstPart) || typeof firstPart.text !== 'string' || firstPart.text.trim().length === 0) {
      return res.status(502).json({ error: 'Daily insight response did not contain text.' })
    }

    return res.status(200).json({ text: firstPart.text.trim(), author: 'DataFam Mumbai' })
  } catch {
    return res.status(502).json({ error: 'Daily insight provider is temporarily unavailable.' })
  }
}
