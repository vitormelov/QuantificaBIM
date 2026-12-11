import type { PDFDocumentProxy } from 'pdfjs-dist'

/** PDF points per meter of paper (1 pt = 1/72 in). */
export const POINTS_PER_METER = 72 / 0.0254
/** Longest side of the rendered page, in pixels (sharp enough to zoom, light on memory). */
const MAX_PX = 4096

async function pdfjs() {
  const lib = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  lib.GlobalWorkerOptions.workerSrc = worker.default
  return lib
}

export async function openPdf(file: File): Promise<PDFDocumentProxy> {
  const lib = await pdfjs()
  return lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
}

export interface RenderedPage {
  blob: Blob
  width: number
  height: number
  /** Paper size in meters (for the print-scale option) */
  paperWidth: number
  /** Page width in PDF points */
  pointsWidth: number
  paperHeight: number
}

/** Renders one page (1-based) to a PNG, white background. */
export async function renderPdfPage(doc: PDFDocumentProxy, pageNumber: number): Promise<RenderedPage> {
  const page = await doc.getPage(pageNumber)
  const base = page.getViewport({ scale: 1 })
  const scale = Math.min(MAX_PX / Math.max(base.width, base.height), 8)
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(viewport.width)
  canvas.height = Math.round(viewport.height)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvas, canvasContext: ctx, viewport }).promise
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Falha ao gerar a imagem'))), 'image/png'),
  )
  return {
    blob,
    width: canvas.width,
    height: canvas.height,
    paperWidth: base.width / POINTS_PER_METER,
    pointsWidth: base.width,
    paperHeight: base.height / POINTS_PER_METER,
  }
}

/** Pictures (PNG/JPG) come in as they are. */
export async function readImage(file: File): Promise<RenderedPage> {
  const url = URL.createObjectURL(file)
  const img = new Image()
  await new Promise((resolve, reject) => {
    img.onload = resolve
    img.onerror = reject
    img.src = url
  })
  URL.revokeObjectURL(url)
  return { blob: file, width: img.naturalWidth, height: img.naturalHeight, paperWidth: 0, paperHeight: 0, pointsWidth: 0 }
}

const UNIT_METERS: Record<string, number> = {
  m: 1,
  mt: 1,
  cm: 0.01,
  mm: 0.001,
  km: 1000,
  in: 0.0254,
  '"': 0.0254,
  ft: 0.3048,
  "'": 0.3048,
  yd: 0.9144,
}

/** Bytes of every Flate stream inflated (object streams hide the measure dictionaries). */
async function inflateStreams(bytes: Uint8Array, latin: string): Promise<string[]> {
  const out: string[] = []
  const re = /\/FlateDecode[\s\S]{0,300}?stream\r?\n/g
  let m: RegExpExecArray | null
  let budget = 400
  while ((m = re.exec(latin)) && budget-- > 0) {
    const start = m.index + m[0].length
    const end = latin.indexOf('endstream', start)
    if (end < 0) break
    // Only small streams: measure info lives in object streams, not in page drawings.
    if (end - start > 2_000_000) continue
    try {
      const ds = new DecompressionStream('deflate')
      const buf = await new Response(new Blob([bytes.slice(start, end)]).stream().pipeThrough(ds)).arrayBuffer()
      const text = new TextDecoder('latin1').decode(buf)
      if (text.includes('/RL') || text.includes('/Measure')) out.push(text)
    } catch {
      /* not a plain zlib stream: skip */
    }
  }
  return out
}

/**
 * Real-world meters per PDF point, from the measurement dictionary that Revit, AutoCAD and
 * other CAD programs write into the viewports (/Measure /Subtype /RL /X [<< /U (m) /C … >>]).
 * Null when the file has none.
 */
export async function detectPdfScale(file: File): Promise<number | null> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const latin = new TextDecoder('latin1').decode(bytes)
  const texts = [latin]
  if (!/\/Subtype\s*\/RL/.test(latin)) texts.push(...(await inflateStreams(bytes, latin)))
  const found: number[] = []
  for (const text of texts) {
    const re = /\/Subtype\s*\/RL[\s\S]{0,800}?\/X\s*\[\s*(?:\d+\s+\d+\s+R|<<([\s\S]*?)>>)/g
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      const dict = m[1] ?? ''
      const c = /\/C\s+([\d.eE+-]+)/.exec(dict)
      const u = /\/U\s*\(([^)]*)\)/.exec(dict)
      if (!c || !u) continue
      const unit = UNIT_METERS[u[1].trim().toLowerCase()]
      const v = Number(c[1]) * (unit ?? NaN)
      if (Number.isFinite(v) && v > 0) found.push(v)
    }
  }
  if (!found.length) return null
  // Several viewports: the most frequent scale wins.
  const count = new Map<number, number>()
  for (const v of found) {
    const k = Number(v.toPrecision(6))
    count.set(k, (count.get(k) ?? 0) + 1)
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0][0]
}

/** Paper scale ("1:50") equivalent to meters-per-point, for display. */
export function scaleLabel(metersPerPoint: number) {
  return `1:${Math.round(metersPerPoint * POINTS_PER_METER)}`
}
