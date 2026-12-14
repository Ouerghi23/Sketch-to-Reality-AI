/**
 * AI service boundary.
 *
 * The frontend never talks to OpenAI / Meshy directly (spec §3.2). Every AI call
 * goes through this interface, which will be backed by the FastAPI /api/v1
 * endpoints in Phase 3. Until then `mockAiService` simulates the contracts so the
 * whole studio flow — chat, status tracking, results — can be built and tested.
 */
import type { ChatMessage, Generation, GenerationStatus } from '../types'
import { uid } from '../utils/id'

export interface ChatReply {
  content: string
  /** enhanced prompt the assistant proposes for generation */
  enhancedPrompt?: string
}

export interface AiService {
  readonly mode: 'mock' | 'live'
  chat(history: ChatMessage[], sketch: string | null): Promise<ChatReply>
  /** starts a generation; `onUpdate` receives every status change */
  generateImage(
    args: { prompt: string; sketch: string; style: string; preserveStructure: boolean },
    onUpdate: (g: Generation) => void,
    signal?: AbortSignal,
  ): Promise<Generation>
}

// ---------------------------------------------------------------------------
// Prompt builder — client-side preview of the backend's prompt_builder.py
// ---------------------------------------------------------------------------

const STYLE_HINTS: Record<string, string> = {
  photorealistic: 'photorealistic, professional product photography, studio lighting, neutral background',
  'product render': 'clean 3D product render, soft global illumination, seamless backdrop',
  'concept art': 'detailed concept art, painterly lighting, cinematic composition',
  architectural: 'architectural visualization, natural daylight, realistic materials',
  cartoon: 'polished stylized illustration, clean shading, vibrant colors',
}
export const STYLES = Object.keys(STYLE_HINTS)

export function buildEnhancedPrompt(userText: string, style: string) {
  const intent = userText.trim().replace(/\.$/, '') || 'Make my drawing realistic'
  return [
    `Create an image based on the supplied sketch: ${intent}.`,
    'Preserve the original silhouette, proportions, component count and orientation of the drawing.',
    `Style: ${STYLE_HINTS[style] ?? style}.`,
    'Do not add unrelated components.',
  ].join(' ')
}

// ---------------------------------------------------------------------------
// Mock implementation
// ---------------------------------------------------------------------------

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(t)
      reject(new DOMException('Canceled', 'AbortError'))
    })
  })

export const mockAiService: AiService = {
  mode: 'mock',

  async chat(history, sketch) {
    await wait(650 + Math.random() * 500)
    const last = [...history].reverse().find((m) => m.role === 'user')?.content ?? ''
    const lower = last.toLowerCase()

    if (!sketch) {
      return {
        content:
          "I don't see a sketch yet. Draw something on the canvas or upload an image, then tell me what you'd like it to become.",
      }
    }
    if (/^(hi|hello|hey)\b/.test(lower)) {
      return { content: 'Hi! Tell me what your drawing is and how it should look — material, colour, style, setting.' }
    }
    if (lower.length < 12) {
      return {
        content:
          "Could you tell me a bit more? For example: what the object is, the material (wood, metal, glass…), and the style you're after.",
      }
    }
    const enhancedPrompt = buildEnhancedPrompt(last, 'photorealistic')
    return {
      content:
        "Got it. Here's how I'd brief the image model — it keeps your sketch's structure and adds the look you described. Press **Generate** when you're ready, or keep refining.",
      enhancedPrompt,
    }
  },

  async generateImage({ prompt, sketch }, onUpdate, signal) {
    const g: Generation = {
      id: uid('gen'),
      type: 'image',
      status: 'queued',
      message: 'Your creation is being prepared.',
      prompt,
      sketch,
      createdAt: Date.now(),
    }
    const step = async (status: GenerationStatus, message: string, ms: number) => {
      Object.assign(g, { status, message })
      onUpdate({ ...g })
      await wait(ms, signal)
    }
    try {
      await step('queued', 'Your creation is being prepared.', 700)
      await step('analyzing', 'Reading the shapes in your sketch…', 1100)
      await step('generating', 'Generating the image…', 1600)
      await step('processing', 'Saving your result…', 600)
      Object.assign(g, {
        status: 'succeeded',
        message: 'Demo mode: the image model connects in Phase 3, so your sketch is shown as a placeholder result.',
        outputUrl: sketch,
      })
    } catch {
      Object.assign(g, { status: 'canceled', message: 'Generation canceled.' })
    }
    onUpdate({ ...g })
    return g
  },
}

/** Swap for the HTTP implementation once /api/v1 exists. */
export const aiService: AiService = mockAiService
