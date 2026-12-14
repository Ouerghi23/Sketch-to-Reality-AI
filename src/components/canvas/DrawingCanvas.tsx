import { useCallback, useEffect, useMemo, useRef } from 'react'
import Konva from 'konva'
import { Ellipse, Image as KImage, Layer, Line, Rect, Stage, Transformer } from 'react-konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import { useCanvasStore } from '../../stores/canvasStore'
import { useElementSize } from '../../hooks/useElementSize'
import { useHtmlImage } from '../../hooks/useHtmlImage'
import { canvasBridge } from '../../services/canvasBridge'
import { uid } from '../../utils/id'
import type { CanvasBackground, CanvasElement, ImageElement } from '../../types'

// Allow pinch gestures while a node is being touched.
Konva.hitOnDragEnabled = true

const PAGE_MARGIN = 32
const BG_FILL: Record<CanvasBackground, string> = {
  white: '#ffffff',
  paper: '#f7f3ea',
  grid: '#ffffff',
  dark: '#0f1117',
}

type Gesture =
  | { kind: 'draw'; id: string; startX: number; startY: number }
  | { kind: 'pan'; lastX: number; lastY: number }
  | { kind: 'pinch'; dist: number; centerX: number; centerY: number }
  | null

export function DrawingCanvas() {
  const [wrapRef, box] = useElementSize<HTMLDivElement>()
  const stageRef = useRef<Konva.Stage>(null)
  const trRef = useRef<Konva.Transformer>(null)
  const gesture = useRef<Gesture>(null)
  const spaceDown = useRef(false)

  const {
    tool, color, strokeWidth, background, size, zoom, pan, elements, selectedId,
  } = useCanvasStore()
  const store = useCanvasStore.getState

  // ---- view transform ------------------------------------------------------
  const fitScale = useMemo(() => {
    if (!box.width || !box.height) return 1
    return Math.min(
      (box.width - PAGE_MARGIN * 2) / size.width,
      (box.height - PAGE_MARGIN * 2) / size.height,
    )
  }, [box, size])
  const scale = Math.max(0.02, fitScale * zoom)

  const baseFor = useCallback(
    (s: number) => ({
      x: (box.width - size.width * s) / 2,
      y: (box.height - size.height * s) / 2,
    }),
    [box, size],
  )
  const base = baseFor(scale)
  const pos = { x: base.x + pan.x, y: base.y + pan.y }

  /** zoom so that screen point (qx,qy) stays fixed */
  const zoomAround = useCallback(
    (nextZoom: number, qx: number, qy: number) => {
      const { zoom: z, pan: p } = store()
      const s = fitScale * z
      const b = baseFor(s)
      const px = (qx - (b.x + p.x)) / s
      const py = (qy - (b.y + p.y)) / s
      const clamped = Math.min(8, Math.max(0.1, nextZoom))
      const s2 = fitScale * clamped
      const b2 = baseFor(s2)
      store().setZoom(clamped)
      store().setPan({ x: qx - px * s2 - b2.x, y: qy - py * s2 - b2.y })
    },
    [fitScale, baseFor, store],
  )

  // ---- export bridge -------------------------------------------------------
  useEffect(
    () =>
      canvasBridge.register(() => {
        const stage = stageRef.current
        if (!stage) return null
        const tr = trRef.current
        const wasVisible = tr?.visible()
        tr?.visible(false)
        const url = stage.toDataURL({
          x: pos.x,
          y: pos.y,
          width: size.width * scale,
          height: size.height * scale,
          pixelRatio: 1 / scale,
          mimeType: 'image/png',
        })
        tr?.visible(wasVisible ?? true)
        return url
      }),
    [pos.x, pos.y, scale, size],
  )

  // ---- selection transformer ----------------------------------------------
  useEffect(() => {
    const tr = trRef.current
    const stage = stageRef.current
    if (!tr || !stage) return
    const node = selectedId && tool === 'select' ? stage.findOne('#' + selectedId) : null
    tr.nodes(node ? [node] : [])
    const el = elements.find((e) => e.id === selectedId)
    const resizable = !!el && el.type !== 'stroke' && el.type !== 'line'
    tr.resizeEnabled(resizable)
    tr.rotateEnabled(resizable)
    tr.getLayer()?.batchDraw()
  }, [selectedId, tool, elements])

  // space-bar panning
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        spaceDown.current = true
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') spaceDown.current = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  // ---- pointer handling ----------------------------------------------------
  const logicalPointer = () => stageRef.current?.getRelativePointerPosition() ?? { x: 0, y: 0 }

  const discardCurrent = () => {
    const g = gesture.current
    if (g?.kind === 'draw') {
      store().undo()
      useCanvasStore.setState({ future: [] })
    }
  }

  const onPointerDown = (e: KonvaEventObject<PointerEvent>) => {
    const evt = e.evt
    if (gesture.current?.kind === 'pinch') return
    if (evt.pointerType === 'touch' && !evt.isPrimary) return

    // pan: middle mouse, space+drag, or select tool on empty space
    const onEmpty = e.target === e.target.getStage() || e.target.name() === 'page'
    if (evt.button === 1 || spaceDown.current || (tool === 'select' && onEmpty)) {
      if (tool === 'select' && onEmpty) store().select(null)
      gesture.current = { kind: 'pan', lastX: evt.clientX, lastY: evt.clientY }
      return
    }
    if (tool === 'select') return
    if (evt.button !== 0 && evt.pointerType === 'mouse') return

    const p = logicalPointer()
    const id = uid()
    const base = { id, color, strokeWidth }
    let el: CanvasElement
    switch (tool) {
      case 'pencil':
      case 'brush':
      case 'eraser':
        el = { ...base, type: 'stroke', tool, x: 0, y: 0, points: [p.x, p.y, p.x + 0.01, p.y] }
        break
      case 'line':
        el = { ...base, type: 'line', x: 0, y: 0, points: [p.x, p.y, p.x, p.y] }
        break
      case 'rect':
        el = { ...base, type: 'rect', x: p.x, y: p.y, width: 0, height: 0, rotation: 0 }
        break
      case 'circle':
        el = { ...base, type: 'ellipse', x: p.x, y: p.y, radiusX: 0, radiusY: 0, rotation: 0 }
        break
    }
    store().addElement(el)
    gesture.current = { kind: 'draw', id, startX: p.x, startY: p.y }
  }

  const onPointerMove = (e: KonvaEventObject<PointerEvent>) => {
    const g = gesture.current
    if (!g) return
    if (g.kind === 'pan') {
      const { pan: cur } = store()
      store().setPan({ x: cur.x + e.evt.clientX - g.lastX, y: cur.y + e.evt.clientY - g.lastY })
      gesture.current = { ...g, lastX: e.evt.clientX, lastY: e.evt.clientY }
      return
    }
    if (g.kind !== 'draw') return
    const p = logicalPointer()
    const el = store().elements.find((x) => x.id === g.id)
    if (!el) return
    const shift = e.evt.shiftKey
    switch (el.type) {
      case 'stroke':
        store().patchElementLive(g.id, { points: [...el.points, p.x, p.y] })
        break
      case 'line': {
        let { x, y } = p
        if (shift) {
          // snap to 45°
          const dx = x - g.startX, dy = y - g.startY
          const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4)
          const len = Math.hypot(dx, dy)
          x = g.startX + Math.cos(a) * len
          y = g.startY + Math.sin(a) * len
        }
        store().patchElementLive(g.id, { points: [g.startX, g.startY, x, y] })
        break
      }
      case 'rect': {
        let w = p.x - g.startX, h = p.y - g.startY
        if (shift) { const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w) * m; h = Math.sign(h) * m }
        store().patchElementLive(g.id, {
          x: Math.min(g.startX, g.startX + w), y: Math.min(g.startY, g.startY + h),
          width: Math.abs(w), height: Math.abs(h),
        })
        break
      }
      case 'ellipse': {
        let rx = Math.abs(p.x - g.startX) / 2, ry = Math.abs(p.y - g.startY) / 2
        if (shift) { rx = ry = Math.max(rx, ry) }
        store().patchElementLive(g.id, {
          x: g.startX + Math.sign(p.x - g.startX) * rx,
          y: g.startY + Math.sign(p.y - g.startY) * ry,
          radiusX: rx, radiusY: ry,
        })
        break
      }
    }
  }

  const onPointerUp = () => {
    const g = gesture.current
    if (g?.kind === 'draw') {
      const el = store().elements.find((x) => x.id === g.id)
      const tiny =
        (el?.type === 'rect' && el.width < 2 && el.height < 2) ||
        (el?.type === 'ellipse' && el.radiusX < 1 && el.radiusY < 1) ||
        (el?.type === 'line' && Math.hypot(el.points[2] - el.points[0], el.points[3] - el.points[1]) < 2)
      if (tiny) discardCurrent()
    }
    if (g?.kind !== 'pinch') gesture.current = null
  }

  // ---- touch: pinch to zoom / two-finger pan ------------------------------
  const onTouchStart = (e: KonvaEventObject<TouchEvent>) => {
    const t = e.evt.touches
    if (t.length === 2) {
      e.evt.preventDefault()
      discardCurrent()
      const rect = stageRef.current!.container().getBoundingClientRect()
      gesture.current = {
        kind: 'pinch',
        dist: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY),
        centerX: (t[0].clientX + t[1].clientX) / 2 - rect.left,
        centerY: (t[0].clientY + t[1].clientY) / 2 - rect.top,
      }
    }
  }
  const onTouchMove = (e: KonvaEventObject<TouchEvent>) => {
    const g = gesture.current
    const t = e.evt.touches
    if (g?.kind !== 'pinch' || t.length !== 2) return
    e.evt.preventDefault()
    const rect = stageRef.current!.container().getBoundingClientRect()
    const dist = Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const cx = (t[0].clientX + t[1].clientX) / 2 - rect.left
    const cy = (t[0].clientY + t[1].clientY) / 2 - rect.top
    const { pan: p, zoom: z } = store()
    store().setPan({ x: p.x + cx - g.centerX, y: p.y + cy - g.centerY })
    zoomAround(z * (dist / g.dist), cx, cy)
    gesture.current = { kind: 'pinch', dist, centerX: cx, centerY: cy }
  }
  const onTouchEnd = (e: KonvaEventObject<TouchEvent>) => {
    if (e.evt.touches.length < 2 && gesture.current?.kind === 'pinch') gesture.current = null
  }

  const onWheel = (e: KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault()
    const stage = stageRef.current
    if (!stage) return
    if (e.evt.ctrlKey || e.evt.metaKey) {
      const q = stage.getPointerPosition() ?? { x: box.width / 2, y: box.height / 2 }
      zoomAround(store().zoom * Math.exp(-e.evt.deltaY * 0.01), q.x, q.y)
    } else {
      const { pan: p } = store()
      store().setPan({ x: p.x - e.evt.deltaX, y: p.y - e.evt.deltaY })
    }
  }

  // ---- edit handlers for select tool --------------------------------------
  const draggable = tool === 'select'
  const onSelect = (id: string) => (e: KonvaEventObject<Event>) => {
    if (tool !== 'select') return
    e.cancelBubble = true
    store().select(id)
  }
  const onDragEnd = (id: string) => (e: KonvaEventObject<DragEvent>) =>
    store().updateElement(id, { x: e.target.x(), y: e.target.y() })

  const onTransformEnd = (el: CanvasElement) => (e: KonvaEventObject<Event>) => {
    const n = e.target
    const sx = n.scaleX(), sy = n.scaleY()
    n.scaleX(1); n.scaleY(1)
    const common = { x: n.x(), y: n.y(), rotation: n.rotation() }
    if (el.type === 'rect' || el.type === 'image') {
      store().updateElement(el.id, { ...common, width: Math.max(4, el.width * sx), height: Math.max(4, el.height * sy) })
    } else if (el.type === 'ellipse') {
      store().updateElement(el.id, { ...common, radiusX: Math.max(2, el.radiusX * sx), radiusY: Math.max(2, el.radiusY * sy) })
    }
  }

  const cursor =
    tool === 'select' ? 'default' : tool === 'eraser' ? 'cell' : 'crosshair'

  return (
    <div
      ref={wrapRef}
      className="relative h-full w-full touch-none select-none overflow-hidden"
      style={{ cursor }}
      role="application"
      aria-label="Drawing canvas"
    >
      {box.width > 0 && (
        <Stage
          ref={stageRef}
          width={box.width}
          height={box.height}
          x={pos.x}
          y={pos.y}
          scaleX={scale}
          scaleY={scale}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onWheel={onWheel}
        >
          {/* Page / background */}
          <Layer listening={true}>
            <Rect
              name="page"
              x={0}
              y={0}
              width={size.width}
              height={size.height}
              fill={BG_FILL[background]}
              shadowColor="black"
              shadowBlur={24 / scale}
              shadowOpacity={0.35}
            />
            {background === 'grid' && <GridLines w={size.width} h={size.height} />}
          </Layer>

          {/* Drawing */}
          <Layer clipX={0} clipY={0} clipWidth={size.width} clipHeight={size.height}>
            {elements.map((el) => (
              <ElementNode
                key={el.id}
                el={el}
                draggable={draggable}
                onSelect={onSelect(el.id)}
                onDragEnd={onDragEnd(el.id)}
                onTransformEnd={onTransformEnd(el)}
              />
            ))}
          </Layer>

          {/* UI only — hidden during export */}
          <Layer>
            <Transformer
              ref={trRef}
              rotateAnchorOffset={24}
              anchorSize={10}
              borderStroke="#8b5cf6"
              anchorStroke="#8b5cf6"
              anchorCornerRadius={3}
              ignoreStroke
              boundBoxFunc={(oldBox, newBox) => (newBox.width < 4 || newBox.height < 4 ? oldBox : newBox)}
            />
          </Layer>
        </Stage>
      )}
    </div>
  )
}

function GridLines({ w, h }: { w: number; h: number }) {
  const step = 32
  const lines = []
  for (let x = step; x < w; x += step) lines.push(<Line key={'v' + x} points={[x, 0, x, h]} stroke="#e5e7eb" strokeWidth={1} listening={false} />)
  for (let y = step; y < h; y += step) lines.push(<Line key={'h' + y} points={[0, y, w, y]} stroke="#e5e7eb" strokeWidth={1} listening={false} />)
  return <>{lines}</>
}

interface NodeProps {
  el: CanvasElement
  draggable: boolean
  onSelect: (e: KonvaEventObject<Event>) => void
  onDragEnd: (e: KonvaEventObject<DragEvent>) => void
  onTransformEnd: (e: KonvaEventObject<Event>) => void
}

function ElementNode({ el, draggable, onSelect, onDragEnd, onTransformEnd }: NodeProps) {
  const shared = {
    id: el.id,
    draggable,
    onPointerDown: onSelect,
    onDragEnd,
    onTransformEnd,
  }
  switch (el.type) {
    case 'stroke': {
      const isEraser = el.tool === 'eraser'
      const isBrush = el.tool === 'brush'
      return (
        <Line
          {...shared}
          draggable={draggable && !isEraser}
          listening={!isEraser}
          x={el.x}
          y={el.y}
          points={el.points}
          stroke={isEraser ? '#000' : el.color}
          strokeWidth={isEraser ? el.strokeWidth * 4 : isBrush ? el.strokeWidth * 2.5 : el.strokeWidth}
          opacity={isBrush ? 0.9 : 1}
          tension={isBrush ? 0.45 : 0.15}
          lineCap="round"
          lineJoin="round"
          hitStrokeWidth={Math.max(12, el.strokeWidth)}
          globalCompositeOperation={isEraser ? 'destination-out' : 'source-over'}
          perfectDrawEnabled={false}
        />
      )
    }
    case 'line':
      return (
        <Line {...shared} x={el.x} y={el.y} points={el.points} stroke={el.color}
          strokeWidth={el.strokeWidth} lineCap="round" hitStrokeWidth={Math.max(12, el.strokeWidth)} />
      )
    case 'rect':
      return (
        <Rect {...shared} x={el.x} y={el.y} width={el.width} height={el.height} rotation={el.rotation}
          stroke={el.color} strokeWidth={el.strokeWidth} cornerRadius={2} fillEnabled={false}
          hitStrokeWidth={Math.max(12, el.strokeWidth)} />
      )
    case 'ellipse':
      return (
        <Ellipse {...shared} x={el.x} y={el.y} radiusX={el.radiusX} radiusY={el.radiusY} rotation={el.rotation}
          stroke={el.color} strokeWidth={el.strokeWidth} fillEnabled={false}
          hitStrokeWidth={Math.max(12, el.strokeWidth)} />
      )
    case 'image':
      return <UploadedImage el={el} shared={shared} />
  }
}

function UploadedImage({ el, shared }: { el: ImageElement; shared: Record<string, unknown> }) {
  const img = useHtmlImage(el.src)
  if (!img) return null
  return <KImage {...shared} image={img} x={el.x} y={el.y} width={el.width} height={el.height} rotation={el.rotation} />
}
