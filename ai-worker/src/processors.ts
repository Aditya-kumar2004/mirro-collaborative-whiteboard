import { Pool } from 'pg'
import * as Y from 'yjs'
import { config } from './config'
import { callLlmJson } from './llm'
import {
  clusterOutputSchema,
  diagramOutputSchema,
  summarizeOutputSchema,
} from './schemas'

export const pool = new Pool({ connectionString: config.databaseUrl })

interface YjsShapeRecord {
  id: string
  typeName?: string
  type?: string
  x?: number
  y?: number
  props?: {
    text?: string
    name?: string
    color?: string
    w?: number
    h?: number
    richText?: {
      content?: Array<{
        content?: Array<{ text?: string }>
      }>
    }
  }
}

function extractTextFromShape(shape: YjsShapeRecord): string {
  if (typeof shape.props?.text === 'string' && shape.props.text.trim()) {
    return shape.props.text.trim()
  }
  if (typeof shape.props?.name === 'string' && shape.props.name.trim()) {
    return shape.props.name.trim()
  }
  const paragraphs = shape.props?.richText?.content
  if (Array.isArray(paragraphs)) {
    const joined = paragraphs
      .map((p) => (p.content || []).map((c) => c.text || '').join(''))
      .join(' ')
      .trim()
    if (joined) return joined
  }
  return ''
}

export async function loadBoardShapesFromDb(
  boardId: number
): Promise<YjsShapeRecord[]> {
  const doc = new Y.Doc()
  try {
    const snapRes = await pool.query(
      `SELECT snapshot_data, last_seq
       FROM board_snapshots
       WHERE board_id = $1
       ORDER BY version_number DESC
       LIMIT 1`,
      [boardId]
    )

    let lastSeq = 0
    if (snapRes.rowCount && snapRes.rowCount > 0) {
      const bytes = new Uint8Array(snapRes.rows[0].snapshot_data as Buffer)
      if (bytes.byteLength > 0) Y.applyUpdate(doc, bytes)
      lastSeq = Number(snapRes.rows[0].last_seq)
    }

    const updRes = await pool.query(
      `SELECT update_data
       FROM board_updates
       WHERE board_id = $1 AND seq > $2
       ORDER BY seq ASC`,
      [boardId, lastSeq]
    )
    for (const row of updRes.rows) {
      const bytes = new Uint8Array(row.update_data as Buffer)
      if (bytes.byteLength > 0) Y.applyUpdate(doc, bytes)
    }

    const shapes: YjsShapeRecord[] = []
    doc.getMap<YjsShapeRecord>('objects').forEach((val) => {
      if (val && val.typeName === 'shape' && val.id) {
        shapes.push(val)
      }
    })
    return shapes
  } finally {
    doc.destroy()
  }
}

export async function processClusterJob(
  boardId: number,
  inputMeta: { note_ids?: string[] }
) {
  const shapes = await loadBoardShapesFromDb(boardId)
  const filterSet =
    inputMeta.note_ids && inputMeta.note_ids.length > 0
      ? new Set(inputMeta.note_ids)
      : null

  // Pre-collect floating text shapes so users who place a Text tool box
  // on top of a blank sticky note still get clustered seamlessly.
  const textShapes = shapes
    .filter((s) => s.type === 'text')
    .map((s) => ({
      id: s.id,
      x: Number(s.x ?? 0),
      y: Number(s.y ?? 0),
      text: extractTextFromShape(s),
    }))
    .filter((t) => t.text.length > 0)

  const getOverlayTextForNote = (note: YjsShapeRecord): string => {
    const nx = Number(note.x ?? 0)
    const ny = Number(note.y ?? 0)
    const nw = Number(note.props?.w ?? 200)
    const nh = Number(note.props?.h ?? 200)
    const pad = 25
    const inside = textShapes.filter(
      (t) =>
        t.x >= nx - pad &&
        t.x <= nx + nw + pad &&
        t.y >= ny - pad &&
        t.y <= ny + nh + pad
    )
    return inside.map((t) => t.text).join(' ').trim()
  }

  const notes = shapes
    .filter((s) => s.type === 'note' && (!filterSet || filterSet.has(s.id)))
    .map((s) => ({
      id: s.id,
      text: extractTextFromShape(s) || getOverlayTextForNote(s),
    }))
    .filter((n) => n.text.length > 0)

  if (notes.length < 2) {
    throw new Error(
      'Select or add at least 2 sticky notes with text before clustering.'
    )
  }

  const raw = await callLlmJson(
    'You are an expert workshop facilitator. Group related sticky notes into concise, meaningful thematic categories. Return ONLY valid JSON with shape: {"clusters":[{"name":"Category Name","color":"light-green","noteIds":["id1","id2"]}]}. Every input note id must appear in exactly one cluster. Allowed colors: yellow, light-green, green, orange, light-blue, blue, light-red, grey.',
    `Cluster these sticky notes:\n${JSON.stringify(notes)}`
  )

  const parsed = clusterOutputSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(
      `Invalid clustering output from LLM: ${parsed.error.issues[0]?.message}`
    )
  }

  // Strictly validate returned noteIds against real authorized board notes
  const validIds = new Set(notes.map((n) => n.id))
  const seen = new Set<string>()
  const cleanClusters = parsed.data.clusters
    .map((c) => ({
      name: c.name,
      color: c.color,
      noteIds: c.noteIds.filter((id) => {
        if (!validIds.has(id) || seen.has(id)) return false
        seen.add(id)
        return true
      }),
    }))
    .filter((c) => c.noteIds.length > 0)

  if (cleanClusters.length === 0) {
    throw new Error('LLM clustering did not reference any valid board notes.')
  }

  return {
    type: 'cluster',
    clusters: cleanClusters,
    totalNotes: notes.length,
    noteTexts: Object.fromEntries(notes.map((n) => [n.id, n.text])),
  }
}

export async function processDiagramJob(inputMeta: { prompt?: string }) {
  const prompt = String(inputMeta.prompt || '').trim()
  if (prompt.length < 5) {
    throw new Error('Please provide a clear description for the diagram.')
  }

  const raw = await callLlmJson(
    'You are a software architect creating clean, readable whiteboard diagrams. Return ONLY valid JSON with shape: {"title":"Diagram Title","nodes":[{"id":"n1","type":"rect","label":"Label","x":100,"y":120,"w":190,"h":90,"color":"light-blue"}],"edges":[{"from":"n1","to":"n2","label":"optional"}]}. Allowed node types: rect, ellipse, sticky, text. Allowed colors: yellow, light-green, green, orange, light-blue, blue, light-red, black, grey. Arrange nodes cleanly left-to-right or top-to-bottom with generous spacing (~340px X, ~230px Y) and no overlapping. Keep edge labels short (1-3 words max).',
    `Generate an editable diagram for:\n${prompt}`
  )

  const parsed = diagramOutputSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(
      `Invalid diagram JSON from LLM: ${parsed.error.issues[0]?.message}`
    )
  }

  const validNodeIds = new Set(parsed.data.nodes.map((n) => n.id))
  const cleanEdges = parsed.data.edges.filter(
    (e) => validNodeIds.has(e.from) && validNodeIds.has(e.to) && e.from !== e.to
  )

  return {
    type: 'diagram',
    title: parsed.data.title || 'Generated Diagram',
    nodes: parsed.data.nodes,
    edges: cleanEdges,
  }
}

export async function processSummarizeJob(boardId: number) {
  const shapes = await loadBoardShapesFromDb(boardId)
  const items = shapes
    .map((s) => ({
      type: s.type || 'shape',
      text: extractTextFromShape(s),
    }))
    .filter((i) => i.text.length > 0)

  if (items.length === 0) {
    throw new Error('This board has no text content to summarize yet.')
  }

  const raw = await callLlmJson(
    'You are an expert product & engineering facilitator. Analyze whiteboard items and extract structured insights. Return ONLY valid JSON with keys: {"overview":"string","mainTopics":["..."],"importantIdeas":["..."],"decisions":["..."],"actionItems":["..."],"risks":["..."],"nextSteps":["..."]}.',
    `Summarize this whiteboard:\n${JSON.stringify(items)}`
  )

  const parsed = summarizeOutputSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(
      `Invalid summary output from LLM: ${parsed.error.issues[0]?.message}`
    )
  }

  return {
    type: 'summarize',
    itemCount: items.length,
    ...parsed.data,
  }
}
