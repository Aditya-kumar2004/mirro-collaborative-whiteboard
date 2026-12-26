import { config } from './config'

function extractJsonText(raw: string): string {
  const trimmed = raw.trim()
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenceMatch) return fenceMatch[1].trim()
  const firstBrace = trimmed.indexOf('{')
  const lastBrace = trimmed.lastIndexOf('}')
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1)
  }
  return trimmed
}

/**
 * Calls the configured real server-side LLM provider (Gemini or OpenAI-compatible)
 * and parses strictly as JSON. Never returns fake/hardcoded data.
 */
export async function callLlmJson(
  systemPrompt: string,
  userPrompt: string
): Promise<unknown> {
  if (!config.llmApiKey) {
    throw new Error(
      'LLM_API_KEY is not configured in ai-worker/.env. Please add a valid Gemini or OpenAI API key to run real AI jobs.'
    )
  }

  let textOutput = ''

  if (config.llmProvider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      config.llmModel
    )}:generateContent?key=${encodeURIComponent(config.llmApiKey)}`

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!res.ok) {
      const errBody = await res.text().catch(() => '')
      throw new Error(
        `Gemini API error (${res.status}): ${errBody.slice(0, 240)}`
      )
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> }
      }>
    }
    textOutput =
      data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || ''
  } else {
    const url = `${config.llmBaseUrl.replace(/\/+$/, '')}/chat/completions`
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.llmApiKey}`,
      },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        model: config.llmModel,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    })

    if (!res.ok) {
      const errBody = await res.text().catch(() => '')
      throw new Error(
        `OpenAI API error (${res.status}): ${errBody.slice(0, 240)}`
      )
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    textOutput = data.choices?.[0]?.message?.content?.trim() || ''
  }

  if (!textOutput) {
    throw new Error('LLM returned an empty response.')
  }

  const jsonStr = extractJsonText(textOutput)
  try {
    return JSON.parse(jsonStr)
  } catch {
    throw new Error('LLM returned malformed JSON that failed parsing.')
  }
}
