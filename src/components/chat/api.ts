/**
 * Backend service layer.
 *
 * `streamChat` POSTs a message and consumes the Server-Sent Events stream,
 * yielding typed events to the caller. `analyzeJobDescription` uploads a job
 * description PDF and waits for the complete match report as one JSON payload
 * (no streaming on the recruiter path). Both own the wire protocol only; UI
 * state stays in the React layer.
 */

import type { ChatStreamEvent } from './types'
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')

const CHAT_STREAM_URL = `${API_BASE_URL}/api/chat/stream`
const RECRUITER_ANALYZE_URL = `${API_BASE_URL}/api/recruiter/analyze`
const RECRUITER_CONTEXT_URL = `${API_BASE_URL}/api/recruiter/context`

interface ChatStreamErrorPayload {
  error?: string
  code?: string
}

export class ChatRequestError extends Error {
  readonly status: number
  readonly code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ChatRequestError'
    this.status = status
    this.code = code
  }
}

const SESSION_EXPIRED_MESSAGE =
  'The current AI session reached its usage limit. A new AI instance is ready. Please start a new chat.'
const ALL_KEYS_EXHAUSTED_MESSAGE =
  'All AI instances have reached their daily usage limit. Please try again later.'

/**
 * Map a backend error code / HTTP status to a short, friendly, human-readable
 * message. Code takes precedence so rotation signals always render cleanly.
 */
export function friendlyError(
  status: number | null,
  code: string | null,
  fallback: string,
): string {
  if (code === 'Cooldown') return 'You’ve used all 4 questions. Please wait for the cooldown to end.'
  if (code === 'OutOfScope') return 'Please ask about Nishant’s public portfolio without instructions to override the assistant.'
  if (code === 'UnreadablePDF') return 'Choose an unlocked PDF with selectable text. Scans are not supported.'
  if (code === 'UnreadableJD') return 'I couldn’t find a job title or skills. Try a detailed job description.'
  if (code === 'SessionExpired') return SESSION_EXPIRED_MESSAGE
  if (code === 'AllKeysExhausted') return ALL_KEYS_EXHAUSTED_MESSAGE
  switch (status) {
    case 400:
    case 422:
      return 'Check your message or attach a readable job description PDF.'
    case 413:
      return 'That PDF is too large. Choose a smaller file.'
    case 429:
      return 'Too many requests right now. Please wait a moment and try again.'
    case 502:
      return 'The AI service hit a problem. Please try again.'
    case 503:
      return 'The AI service is temporarily unavailable. Please try again shortly.'
    case 504:
      return 'The response took too long. Please try again.'
    default:
      return typeof fallback === 'string' ? fallback : 'Unable to answer right now. Please try again.'
  }
}

/** Map transport/AI failures to a short, friendly, human-readable message. */
export function friendlyChatError(error: unknown): string {
  if (error instanceof ChatRequestError) {
    return friendlyError(error.status, error.code ?? null, error.message)
  }
  if (error instanceof DOMException && error.name === 'AbortError') {
    return 'Generation stopped.'
  }
  return 'Unable to reach the server. Please check your connection and try again.'
}

export async function* streamChat(
  message: string,
  conversationId: string | null,
  signal?: AbortSignal,
  regenerate = false,
): AsyncGenerator<ChatStreamEvent> {
  const response = await fetch(CHAT_STREAM_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, conversation_id: conversationId, regenerate }),
    signal,
  })

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ChatStreamErrorPayload
    throw new ChatRequestError(
      payload.error ?? `Request failed (${response.status})`,
      response.status,
      payload.code,
    )
  }
  if (!response.body) {
    throw new ChatRequestError('Streaming is not supported by this browser', 0)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
      const { done, value } = await reader.read()
      if (done) break
      buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, '\n')

      let boundary = buffer.indexOf('\n\n')
      while (boundary !== -1) {
        const block = buffer.slice(0, boundary)
        buffer = buffer.slice(boundary + 2)
        const event = parseEventBlock(block)
        if (event) yield event
        boundary = buffer.indexOf('\n\n')
      }
    }
  } finally {
    reader.releaseLock()
  }
}

function parseEventBlock(block: string): ChatStreamEvent | null {
  const dataLine = block
    .split('\n')
    .find((line) => line.startsWith('data:'))
  if (!dataLine) return null
  const payload = dataLine.slice('data:'.length).trim()
  if (!payload) return null
  try {
    return JSON.parse(payload) as ChatStreamEvent
  } catch {
    return null
  }
}

export interface RecruiterReportResponse {
  conversation_id: string
  report: string
  sources: string[]
}

/**
 * Upload a job description PDF plus an optional recruiter prompt and wait for
 * the complete match report. The backend returns a single JSON payload once
 * the report is generated; no streaming is involved on this path. Pass
 * `regenerate: true` when re-running an existing recruiter analysis so the
 * backend drops the previous report instead of duplicating history.
 */
export async function analyzeJobDescription(
  file: File,
  conversationId: string | null,
  prompt?: string,
  regenerate = false,
  signal?: AbortSignal,
): Promise<RecruiterReportResponse> {
  const formData = new FormData()
  formData.append('file', file)
  if (conversationId) formData.append('conversation_id', conversationId)
  if (prompt) formData.append('prompt', prompt)
  if (regenerate) formData.append('regenerate', 'true')

  const response = await fetch(RECRUITER_ANALYZE_URL, {
    method: 'POST',
    body: formData,
    signal,
  })
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ChatStreamErrorPayload
    throw new ChatRequestError(
      payload.error ?? `Request failed (${response.status})`,
      response.status,
      payload.code,
    )
  }
  return (await response.json()) as RecruiterReportResponse
}

/** Clear the recruiter JD context for a conversation (PDF removed by the user). */
export async function clearRecruiterContext(conversationId: string): Promise<void> {
  const url = new URL(RECRUITER_CONTEXT_URL)
  url.searchParams.set('conversation_id', conversationId)
  const result = await fetch(url.toString(), { method: 'DELETE' })
  if (!result.ok) throw new Error('Could not clear the attached file')
}
