import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { initDatabase } from './db'
import subscribeRouter from './routes/subscribe'
import authRouter from './routes/auth'
import workspacesRouter from './routes/workspaces'
import boardsRouter from './routes/boards'
import versionsRouter from './routes/versions'
import notificationsRouter from './routes/notifications'
import commentsRouter from './routes/comments'
import aiRouter from './routes/ai'
import onboardingRouter from './routes/onboarding'
import evalRouter from './routes/eval'
import {
  invitationsRouter,
  workspaceMembersRouter,
} from './routes/members'

dotenv.config()

const app = express()
const PORT = Number(process.env.API_PORT) || 5000
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173'

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
)
app.use(express.json())

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'mirro-backend' })
})

// Subscribe, Auth & Workspaces routes
app.use('/api/subscribe', subscribeRouter)
app.use('/api/auth', authRouter)
app.use('/api/workspaces', workspacesRouter)
app.use('/api/workspaces', workspaceMembersRouter)
app.use('/api/invitations', invitationsRouter)
// Feature-flag gate eval routes BEFORE /api/boards routers so disabled hooks always return 404
app.use(['/api/eval', '/api/boards/:boardId/objects'], (_req, res, next) => {
  if (process.env.ENABLE_EVAL_HOOKS !== 'true') {
    res.status(404).json({ message: 'Not Found' })
    return
  }
  next()
})

app.use('/api/boards', boardsRouter)
app.use('/api/boards', versionsRouter)
app.use('/api/boards', commentsRouter)
app.use('/api/boards', aiRouter)
app.use('/api/notifications', notificationsRouter)
app.use('/api/onboarding', onboardingRouter)
app.use('/api', evalRouter)

async function startServer() {
  try {
    await initDatabase()
    app.listen(PORT, () => {
      console.log(`Mirro backend running on http://localhost:${PORT}`)
    })
  } catch (err) {
    console.error('Failed to start server:', err)
    process.exit(1)
  }
}

startServer()
