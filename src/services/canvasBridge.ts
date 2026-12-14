// A tiny bridge so components outside the canvas (chat, results, header)
// can request a PNG snapshot of the sketch without holding a Konva ref.

type SnapshotFn = () => string | null
let snapshotFn: SnapshotFn = () => null

export const canvasBridge = {
  register(fn: SnapshotFn) {
    snapshotFn = fn
    return () => {
      if (snapshotFn === fn) snapshotFn = () => null
    }
  },
  /** PNG data URL of the sketch at its logical canvas size, background included. */
  snapshot(): string | null {
    return snapshotFn()
  },
}
