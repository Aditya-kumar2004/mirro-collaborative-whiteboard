import { jsPDF } from 'jspdf'

export function buildExportFilename(boardTitle, ext) {
  const slug = String(boardTitle || 'board')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `mirro-${slug || 'board'}.${ext}`
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function getExportShapeIds(editor, scope = 'all') {
  if (!editor) {
    throw new Error('Whiteboard editor is not ready yet.')
  }
  const ids =
    scope === 'selection'
      ? [...editor.getSelectedShapeIds()]
      : [...editor.getCurrentPageShapeIds()]

  if (ids.length === 0) {
    throw new Error(
      scope === 'selection'
        ? 'Select at least one object before exporting the selection.'
        : 'This board has no objects to export yet.'
    )
  }
  return ids
}

/**
 * Prevent browser canvas crashes on very large boards by capping
 * exported raster scale relative to the total bounding box size.
 */
function computeSafeScale(editor, ids, preferredScale = 2) {
  try {
    const bounds = editor.getSelectionPageBounds?.()
    const pageBounds =
      ids.length === editor.getCurrentPageShapeIds().size
        ? editor.getCurrentPageBounds?.()
        : bounds || editor.getCurrentPageBounds?.()
    if (!pageBounds) return preferredScale
    const maxDim = Math.max(pageBounds.w || 1, pageBounds.h || 1)
    if (maxDim > 6000) return 0.75
    if (maxDim > 4000) return 1
    if (maxDim > 2500) return 1.5
    return preferredScale
  } catch {
    return 1.5
  }
}

export async function exportBoardAsPng(
  editor,
  boardTitle,
  { scope = 'all', background = true } = {}
) {
  const ids = getExportShapeIds(editor, scope)
  const scale = computeSafeScale(editor, ids, 2)
  const result = await editor.toImage(ids, {
    format: 'png',
    background,
    scale,
    padding: 32,
  })
  if (!result?.blob) {
    throw new Error('Unable to generate PNG image from this board.')
  }
  const filename = buildExportFilename(boardTitle, 'png')
  triggerDownload(result.blob, filename)
  return { filename, count: ids.length, width: result.width, height: result.height }
}

export async function exportBoardAsSvg(
  editor,
  boardTitle,
  { scope = 'all', background = true } = {}
) {
  const ids = getExportShapeIds(editor, scope)
  const result = await editor.getSvgString(ids, {
    background,
    padding: 32,
  })
  if (!result?.svg) {
    throw new Error('Unable to generate SVG vector from this board.')
  }
  const blob = new Blob([result.svg], { type: 'image/svg+xml;charset=utf-8' })
  const filename = buildExportFilename(boardTitle, 'svg')
  triggerDownload(blob, filename)
  return { filename, count: ids.length, width: result.width, height: result.height }
}

export async function exportBoardAsPdf(
  editor,
  boardTitle,
  { scope = 'all', background = true } = {}
) {
  const ids = getExportShapeIds(editor, scope)
  const scale = computeSafeScale(editor, ids, 2)
  const result = await editor.toImageDataUrl(ids, {
    format: 'png',
    background: true,
    scale,
    padding: 36,
  })
  if (!result?.url || !result.width || !result.height) {
    throw new Error('Unable to render board image for PDF export.')
  }

  // Convert pixels to points/mm cleanly with orientation matching board shape
  const orientation = result.width >= result.height ? 'landscape' : 'portrait'
  const margin = 24
  const maxPagePt = 1440 // comfortable high-res ceiling even for large boards
  const rawW = result.width
  const rawH = result.height
  const fitRatio = Math.min(1, maxPagePt / Math.max(rawW, rawH))
  const imgW = rawW * fitRatio
  const imgH = rawH * fitRatio
  const pageW = Math.max(400, imgW + margin * 2)
  const pageH = Math.max(300, imgH + margin * 2)

  const doc = new jsPDF({
    orientation,
    unit: 'pt',
    format: [pageW, pageH],
    compress: true,
  })

  doc.setProperties({
    title: boardTitle || 'Mirro Whiteboard',
    creator: 'Mirro',
  })

  if (background) {
    doc.setFillColor('#FFFFFF')
    doc.rect(0, 0, pageW, pageH, 'F')
  }

  doc.addImage(result.url, 'PNG', margin, margin, imgW, imgH, undefined, 'FAST')

  const filename = buildExportFilename(boardTitle, 'pdf')
  doc.save(filename)
  return { filename, count: ids.length, width: rawW, height: rawH }
}
