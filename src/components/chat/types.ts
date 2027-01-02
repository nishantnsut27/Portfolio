export type ChatStreamEvent =
  | { type: 'conversation'; conversation_id: string }
  | { type: 'delta'; content: string }
  | { type: 'done'; sources: string[] }
  | { type: 'error'; error: string; status_code: number; code?: string }
