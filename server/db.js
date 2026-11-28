import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import Admin from './models/Admin.js'
import AppSetting from './models/AppSetting.js'
import { validateEnvironment } from './config.js'

let connectionPromise
let initialized = false

export async function connectDatabase() {
  validateEnvironment()

  if (mongoose.connection.readyState === 1 && initialized) return
  if (mongoose.connection.readyState === 0) connectionPromise = undefined

  if (!connectionPromise) {
    connectionPromise = (async () => {
      if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(process.env.MONGODB_URI)
      }
      await initializeRecords()
      initialized = true
    })().catch((error) => {
      connectionPromise = undefined
      throw error
    })
  }

  await connectionPromise
}

async function initializeRecords() {
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD

  const existingAdmin = await Admin.exists({ username })
  if (!existingAdmin) {
    try {
      await Admin.create({
        username,
        passwordHash: await bcrypt.hash(password, 12),
      })
    } catch (error) {
      if (error.code !== 11000) throw error
    }
  }

  try {
    await AppSetting.updateOne(
      { key: 'materank' },
      { $setOnInsert: { key: 'materank', live: false } },
      { upsert: true },
    )
  } catch (error) {
    if (error.code !== 11000) throw error
  }
}
