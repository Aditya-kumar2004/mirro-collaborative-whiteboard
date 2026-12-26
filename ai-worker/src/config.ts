import path from 'path'
import dotenv from 'dotenv'

dotenv.config({ path: path.resolve(__dirname, '../.env') })
dotenv.config({ path: path.resolve(__dirname, '../../backend/.env') })

const rawProvider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase()
const provider: 'gemini' | 'openai' =
  rawProvider === 'openai' ? 'openai' : 'gemini'

export const config = {
  databaseUrl: process.env.DATABASE_URL || '',
  redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  llmProvider: provider,
  llmApiKey: process.env.LLM_API_KEY || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || '',
  llmModel:
    process.env.LLM_MODEL ||
    (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-3.5-flash-lite'),
  llmBaseUrl:
    process.env.LLM_BASE_URL || 'https://api.openai.com/v1',
  queueName: 'mirro-ai-jobs',
}
