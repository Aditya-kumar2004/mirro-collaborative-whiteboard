import crypto from 'crypto'
import { NextFunction, Request, Response, Router } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { AuthRequest, requireAuth } from '../middleware/auth'

const router = Router()

// Strict feature flag gate — returns 404 when ENABLE_EVAL_HOOKS !== 'true'
router.use((_req: Request, res: Response, next: NextFunction) => {
  if (process.env.ENABLE_EVAL_HOOKS !== 'true') {
    res.status(404).json({ message: 'Not Found' })
    return
  }
  next()
})

// All eval endpoints require standard JWT authentication (no auth bypass)
router.use(requireAuth)

const REALTIME_HTTP_URL = (
  process.env.REALTIME_HTTP_URL || 'http://localhost:1234'
).replace(/\/+$/, '')

function internalKey(): string {
  return crypto
    .createHash('sha256')
    .update(`mirro-eval:${process.env.JWT_SECRET || ''}`)
    .digest('hex')
}

function parseId(raw: string): number | null {
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) return null
  return num
}

async function getBoardAccess(boardId: number, userId: number) {
  const res = await db.query(
    `SELECT b.id, b.workspace_id, b.title, wm.role
     FROM boards b
     LEFT JOIN workspace_members wm
       ON wm.workspace_id = b.workspace_id AND wm.user_id = $2
     WHERE b.id = $1`,
    [boardId, userId]
  )
  if (!res.rowCount || res.rowCount === 0) return null
  return {
    id: Number(res.rows[0].id),
    workspaceId: Number(res.rows[0].workspace_id),
    title: String(res.rows[0].title),
    role: (res.rows[0].role as string | null) || null,
  }
}

async function callRealtime(
  method: 'GET' | 'POST' | 'PATCH',
  path: string,
  body?: unknown
) {
  const res = await fetch(`${REALTIME_HTTP_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-internal-key': internalKey(),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  return { status: res.status, data }
}

const createObjectSchema = z
  .object({
    id: z.string().trim().min(1).max(120).optional(),
    type: z.enum(['sticky', 'rect', 'ellipse', 'text', 'connector', 'frame']),
    x: z.number().finite().min(-100000).max(100000).default(100),
    y: z.number().finite().min(-100000).max(100000).default(100),
    w: z.number().finite().min(10).max(5000).optional(),
    h: z.number().finite().min(10).max(5000).optional(),
    text: z.string().max(4000).optional(),
    title: z.string().max(200).optional(),
    color: z
      .enum([
        'black',
        'grey',
        'light-violet',
        'violet',
        'blue',
        'light-blue',
        'yellow',
        'orange',
        'green',
        'light-green',
        'light-red',
        'red',
      ])
      .optional(),
    start: z
      .object({ x: z.number().finite(), y: z.number().finite() })
      .optional(),
    end: z
      .object({ x: z.number().finite(), y: z.number().finite() })
      .optional(),
  })
  .strict()

const patchObjectSchema = z
  .object({
    x: z.number().finite().min(-100000).max(100000).optional(),
    y: z.number().finite().min(-100000).max(100000).optional(),
    w: z.number().finite().min(10).max(5000).optional(),
    h: z.number().finite().min(10).max(5000).optional(),
    rotation: z.number().finite().min(-360).max(360).optional(),
    isLocked: z.boolean().optional(),
    opacity: z.number().finite().min(0.1).max(1).optional(),
    text: z.string().max(4000).optional(),
    title: z.string().max(200).optional(),
    color: z
      .enum([
        'black',
        'grey',
        'light-violet',
        'violet',
        'blue',
        'light-blue',
        'yellow',
        'orange',
        'green',
        'light-green',
        'light-red',
        'red',
      ])
      .optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Provide at least one property to update.',
  })

function toRichText(text: string) {
  return {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: text ? [{ type: 'text', text }] : [],
      },
    ],
  }
}

function buildTldrawRecord(input: z.infer<typeof createObjectSchema>) {
  const rawId =
    input.id || `eval_${crypto.randomBytes(6).toString('hex')}`
  const id = rawId.startsWith('shape:') ? rawId : `shape:${rawId}`
  const base = {
    id,
    typeName: 'shape',
    parentId: 'page:page',
    index: `a${Date.now().toString(36)}`,
    x: input.x,
    y: input.y,
    rotation: 0,
    isLocked: false,
    opacity: 1,
    meta: { source: 'eval-api' },
  }

  switch (input.type) {
    case 'sticky':
      return {
        ...base,
        type: 'note',
        props: {
          color: input.color || 'yellow',
          size: 'm',
          font: 'sans',
          align: 'middle',
          verticalAlign: 'middle',
          labelColor: 'black',
          growY: 0,
          fontSizeAdjustment: 1,
          url: '',
          scale: 1,
          richText: toRichText(input.text || ''),
        },
      }
    case 'rect':
    case 'ellipse':
      return {
        ...base,
        type: 'geo',
        props: {
          geo: input.type === 'ellipse' ? 'ellipse' : 'rectangle',
          w: input.w ?? 180,
          h: input.h ?? 100,
          fill: 'semi',
          color: input.color || 'light-blue',
          dash: 'solid',
          size: 'm',
          font: 'sans',
          align: 'middle',
          verticalAlign: 'middle',
          labelColor: 'black',
          growY: 0,
          url: '',
          scale: 1,
          richText: toRichText(input.text || ''),
        },
      }
    case 'text':
      return {
        ...base,
        type: 'text',
        props: {
          color: input.color || 'black',
          size: 'm',
          font: 'sans',
          textAlign: 'start',
          w: input.w ?? 200,
          autoSize: true,
          scale: 1,
          richText: toRichText(input.text || 'Text'),
        },
      }
    case 'connector':
      return {
        ...base,
        type: 'arrow',
        props: {
          kind: 'arc',
          color: input.color || 'black',
          dash: 'solid',
          size: 'm',
          fill: 'none',
          arrowheadStart: 'none',
          arrowheadEnd: 'arrow',
          font: 'sans',
          bend: 0,
          start: input.start || { x: 0, y: 0 },
          end: input.end || { x: input.w ?? 160, y: input.h ?? 0 },
          labelPosition: 0.5,
          labelColor: 'black',
          scale: 1,
          elbowMidPoint: 0.5,
          richText: toRichText(input.text || ''),
        },
      }
    case 'frame':
      return {
        ...base,
        type: 'frame',
        props: {
          w: input.w ?? 360,
          h: input.h ?? 260,
          name: input.title || input.text || 'Frame',
          color: input.color || 'black',
        },
      }
  }
}

// POST /api/eval/session — initialize evaluation session for authenticated user
router.post('/eval/session', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId
  const sessionId = `eval_${crypto.randomBytes(12).toString('hex')}`
  res.status(201).json({
    session: {
      id: sessionId,
      user_id: userId,
      email: req.user!.email,
      enabled: true,
      started_at: new Date().toISOString(),
    },
  })
})

// GET /api/boards/:boardId/objects — read live Yjs objects (Owner, Editor, Commenter, Viewer)
router.get(
  '/boards/:boardId/objects',
  async (req: AuthRequest, res: Response) => {
    const boardId = parseId(String(req.params.boardId))
    if (!boardId) {
      res.status(400).json({ message: 'Invalid board ID.' })
      return
    }

    try {
      const access = await getBoardAccess(boardId, req.user!.userId)
      if (!access) {
        res.status(404).json({ message: 'Board not found.' })
        return
      }
      if (!access.role) {
        res.status(403).json({ message: 'Access denied.' })
        return
      }

      const rt = await callRealtime(
        'GET',
        `/internal/boards/${boardId}/objects`
      )
      if (rt.status !== 200) {
        res.status(502).json({
          message: String(rt.data.message || 'Realtime service unavailable.'),
        })
        return
      }

      const objects = Array.isArray(rt.data.objects) ? rt.data.objects : []
      res.json({
        board_id: boardId,
        count: objects.length,
        objects,
      })
    } catch (err) {
      console.error('Eval GET objects error:', err)
      res.status(503).json({ message: 'Realtime service is unavailable.' })
    }
  }
)

// POST /api/boards/:boardId/objects — create object in live Yjs doc (Owner & Editor only)
router.post(
  '/boards/:boardId/objects',
  async (req: AuthRequest, res: Response) => {
    const boardId = parseId(String(req.params.boardId))
    if (!boardId) {
      res.status(400).json({ message: 'Invalid board ID.' })
      return
    }

    const parsed = createObjectSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid object payload.',
      })
      return
    }

    try {
      const access = await getBoardAccess(boardId, req.user!.userId)
      if (!access) {
        res.status(404).json({ message: 'Board not found.' })
        return
      }
      if (access.role !== 'owner' && access.role !== 'editor') {
        res.status(403).json({
          message: 'Only Owners and Editors can create board objects.',
        })
        return
      }

      const record = buildTldrawRecord(parsed.data)
      const rt = await callRealtime(
        'POST',
        `/internal/boards/${boardId}/objects`,
        { record, userId: req.user!.userId }
      )
      if (rt.status !== 201) {
        res.status(502).json({
          message: String(rt.data.message || 'Realtime service unavailable.'),
        })
        return
      }

      res.status(201).json({
        board_id: boardId,
        object: rt.data.object,
      })
    } catch (err) {
      console.error('Eval POST object error:', err)
      res.status(503).json({ message: 'Realtime service is unavailable.' })
    }
  }
)

// PATCH /api/boards/:boardId/objects/:id — update object in live Yjs doc (Owner & Editor only)
router.patch(
  '/boards/:boardId/objects/:id',
  async (req: AuthRequest, res: Response) => {
    const boardId = parseId(String(req.params.boardId))
    const rawObjectId = String(req.params.id || '').trim()
    if (!boardId || !rawObjectId) {
      res.status(400).json({ message: 'Invalid board or object ID.' })
      return
    }

    const parsed = patchObjectSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid update payload.',
      })
      return
    }

    try {
      const access = await getBoardAccess(boardId, req.user!.userId)
      if (!access) {
        res.status(404).json({ message: 'Board not found.' })
        return
      }
      if (access.role !== 'owner' && access.role !== 'editor') {
        res.status(403).json({
          message: 'Only Owners and Editors can update board objects.',
        })
        return
      }

      const objectId = rawObjectId.startsWith('shape:')
        ? rawObjectId
        : `shape:${rawObjectId}`
      const propsPatch: Record<string, unknown> = {}
      if (parsed.data.w !== undefined) propsPatch.w = parsed.data.w
      if (parsed.data.h !== undefined) propsPatch.h = parsed.data.h
      if (parsed.data.color !== undefined) propsPatch.color = parsed.data.color
      if (parsed.data.title !== undefined) propsPatch.name = parsed.data.title
      if (parsed.data.text !== undefined) {
        propsPatch.richText = toRichText(parsed.data.text)
      }

      const patch: Record<string, unknown> = {}
      if (parsed.data.x !== undefined) patch.x = parsed.data.x
      if (parsed.data.y !== undefined) patch.y = parsed.data.y
      if (parsed.data.rotation !== undefined)
        patch.rotation = parsed.data.rotation
      if (parsed.data.isLocked !== undefined)
        patch.isLocked = parsed.data.isLocked
      if (parsed.data.opacity !== undefined) patch.opacity = parsed.data.opacity
      if (Object.keys(propsPatch).length > 0) patch.props = propsPatch

      const rt = await callRealtime(
        'PATCH',
        `/internal/boards/${boardId}/objects/${encodeURIComponent(objectId)}`,
        { patch, userId: req.user!.userId }
      )
      if (rt.status === 404) {
        res.status(404).json({ message: 'Object not found on this board.' })
        return
      }
      if (rt.status !== 200) {
        res.status(502).json({
          message: String(rt.data.message || 'Realtime service unavailable.'),
        })
        return
      }

      res.json({
        board_id: boardId,
        object: rt.data.object,
      })
    } catch (err) {
      console.error('Eval PATCH object error:', err)
      res.status(503).json({ message: 'Realtime service is unavailable.' })
    }
  }
)

export default router
