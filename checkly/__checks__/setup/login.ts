// Setup script for the authenticated API checks: logs in with the monitoring account and puts the
// Bearer token on the request. Credentials come from Checkly SECRET environment variables.
import axios from 'axios'

declare const request: { headers: Record<string, string> }

const email = process.env.FT_MONITOR_EMAIL
const password = process.env.FT_MONITOR_PASSWORD
if (!email || !password) {
  throw new Error('FT_MONITOR_EMAIL / FT_MONITOR_PASSWORD are not set in Checkly')
}

const { data } = await axios.post(
  'https://bfp-gamma.vercel.app/api/auth/login',
  { email, password },
  { headers: { 'Content-Type': 'application/json' }, timeout: 15000 },
)
request.headers['Authorization'] = `Bearer ${data.token}`
