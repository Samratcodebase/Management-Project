import cookieParser from 'cookie-parser'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import Admin from './models/Admin.js'
import AppSetting from './models/AppSetting.js'
import { connectDatabase } from './db.js'

const app = express()
const distPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist')
const tokenCookie = 'materank_admin'

app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use(express.json({ limit: '16kb' }))
app.use(cookieParser())
app.use(async (request, _response, next) => {
  const isApiRequest = request.path.startsWith('/api/') ||
    request.path === '/status' ||
    request.path.startsWith('/admin/') ||
    request.path.toLowerCase() === '/materank'
  if (!isApiRequest) return next()

  try {
    await connectDatabase()
    next()
  } catch (error) {
    next(error)
  }
})

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Try again later.' },
})

function requireAdmin(request, response, next) {
  const token = request.cookies[tokenCookie]
  if (!token) return response.status(401).json({ error: 'Admin login required' })

  try {
    request.admin = jwt.verify(token, process.env.JWT_SECRET)
    return next()
  } catch {
    return response.status(401).json({ error: 'Admin session expired. Log in again.' })
  }
}

async function readLiveStatus() {
  const setting = await AppSetting.findOne({ key: 'materank' }).lean()
  return setting?.live === true
}

app.get(['/api/status', '/status'], async (_request, response, next) => {
  try {
    response.json({ live: await readLiveStatus() })
  } catch (error) {
    next(error)
  }
})

app.post(['/api/admin/login', '/admin/login'], loginLimiter, async (request, response, next) => {
  try {
    const username = String(request.body.username || '').trim().toLowerCase()
    const password = String(request.body.password || '')
    const admin = await Admin.findOne({ username })

    if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
      return response.status(401).json({ error: 'Invalid username or password' })
    }

    const token = jwt.sign(
      { adminId: admin._id.toString(), username: admin.username },
      process.env.JWT_SECRET,
      { expiresIn: '12h' },
    )
    response.cookie(tokenCookie, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 12 * 60 * 60 * 1000,
    })
    return response.json({ username: admin.username })
  } catch (error) {
    next(error)
  }
})

app.get(['/api/admin/session', '/admin/session'], requireAdmin, (request, response) => {
  response.json({ username: request.admin.username })
})

app.post(['/api/admin/logout', '/admin/logout'], (_request, response) => {
  response.clearCookie(tokenCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  })
  response.json({ ok: true })
})

app.get(['/api/admin/live', '/admin/live'], requireAdmin, async (_request, response, next) => {
  try {
    response.json({ live: await readLiveStatus() })
  } catch (error) {
    next(error)
  }
})

app.patch(['/api/admin/live', '/admin/live'], requireAdmin, async (request, response, next) => {
  try {
    if (typeof request.body.live !== 'boolean') {
      return response.status(400).json({ error: 'live must be a boolean' })
    }

    const setting = await AppSetting.findOneAndUpdate(
      { key: 'materank' },
      { $set: { live: request.body.live } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    )
    return response.json({ live: setting.live })
  } catch (error) {
    next(error)
  }
})

if (process.env.VERCEL !== '1') {
  app.use(express.static(distPath))
  app.get('/', (_request, response) => response.redirect('/MateRank'))
  app.get('/admin', (_request, response) => response.sendFile(path.join(distPath, 'index.html')))

  app.get(['/MateRank', '/materank'], async (_request, response, next) => {
    try {
      if (!(await readLiveStatus())) {
        return response.status(404).send('No Such Page Exists')
      }
      return response.sendFile(path.join(distPath, 'index.html'))
    } catch (error) {
      next(error)
    }
  })

  app.use((_request, response) => response.status(404).send('No Such Page Exists'))
}

app.use((error, _request, response, _next) => {
  console.error(error)
  response.status(500).json({ error: 'Internal server error' })
})

export default app
