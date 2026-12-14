// ---------- Canvas ----------

export type Tool =
  | 'select'
  | 'pencil'
  | 'brush'
  | 'eraser'
  | 'line'
  | 'rect'
  | 'circle'

interface BaseElement {
  id: string
  color: string
  strokeWidth: number
}

export interface StrokeElement extends BaseElement {
  type: 'stroke'
  tool: 'pencil' | 'brush' | 'eraser'
  x: number
  y: number
  points: number[]
}

export interface LineElement extends BaseElement {
  type: 'line'
  x: number
  y: number
  points: [number, number, number, number]
}

export interface RectElement extends BaseElement {
  type: 'rect'
  x: number
  y: number
  width: number
  height: number
  rotation: number
}

export interface EllipseElement extends BaseElement {
  type: 'ellipse'
  x: number
  y: number
  radiusX: number
  radiusY: number
  rotation: number
}

export interface ImageElement {
  id: string
  type: 'image'
  src: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
}

export type CanvasElement =
  | StrokeElement
  | LineElement
  | RectElement
  | EllipseElement
  | ImageElement

export type CanvasBackground = 'white' | 'paper' | 'grid' | 'dark'

export interface CanvasSize {
  label: string
  width: number
  height: number
}

// ---------- Chat / generation (mirrors the planned /api/v1 contracts) ----------

export type GenerationStatus =
  | 'queued'
  | 'analyzing'
  | 'generating'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'canceled'

export type ChatRole = 'user' | 'assistant' | 'system'

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  /** data URL of a sketch snapshot attached to this message */
  attachment?: string
  createdAt: number
}

export interface Generation {
  id: string
  type: 'image' | '3d'
  status: GenerationStatus
  message: string
  prompt: string
  sketch?: string
  outputUrl?: string
  createdAt: number
}

export interface GenerateImageRequest {
  sketch_id: string
  prompt: string
  style: string
  preserve_structure: boolean
  output_format: 'png'
}

export interface SketchVersion {
  id: string
  dataUrl: string
  createdAt: number
  label: string
}
