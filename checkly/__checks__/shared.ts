import { EmailAlertChannel, RetryStrategyBuilder } from 'checkly/constructs'

export const BASE_URL = 'https://bfp-gamma.vercel.app'

// Closest Hobby-plan locations to the app (Vercel hnd1 / Supabase ap-northeast-1).
export const LOCATIONS: Array<'ap-southeast-1' | 'ap-southeast-2'> = ['ap-southeast-1', 'ap-southeast-2'] // Singapore, Sydney

// Retry once, 30 s later, from the OTHER location before a run counts as failed, so one network
// blip is not recorded as downtime. (Hobby uptime monitors cannot retry; see uptime.check.ts.)
export const RETRY_ONCE_ELSEWHERE = RetryStrategyBuilder.singleRetry({
  baseBackoffSeconds: 30,
  sameRegion: false,
})

// The address comes from the ALERT_EMAIL environment variable at deploy time, so it never lands in git.
const alertEmail = process.env.ALERT_EMAIL
export const alertChannels = alertEmail
  ? [
      new EmailAlertChannel('firetrack-alert-email', {
        address: alertEmail,
        sendFailure: true,
        sendRecovery: true,
        sendDegraded: false,
        sslExpiry: true,
      }),
    ]
  : []
