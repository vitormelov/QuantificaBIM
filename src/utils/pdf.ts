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
  return { blob: file, width: img.naturalWidth, height: img.naturalHeight, paperWidth: 0, paperHeight: 0 }
}
