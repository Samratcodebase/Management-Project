import 'dotenv/config'
import app from './app.js'
import { validateEnvironment } from './config.js'

const port = Number(process.env.PORT || 3000)

validateEnvironment()

app.listen(port, () => {
  console.log(`MateRank backend listening on http://localhost:${port}`)
})
