export const securityConfig = {
  login: {
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000,
    lockoutMs: 15 * 60 * 1000,

    globalMaxAttempts: 60,
    globalWindowMs: 60 * 1000,

    retentionMs: 24 * 60 * 60 * 1000,
  },

  session: {
    cookieName: "cti_admin_session",
    maxAge: 8 * 60 * 60,
    idleTimeoutMs: 15 * 60 * 1000,
    warningBeforeMs: 60 * 1000,
    activitySyncMs: 30 * 1000,
  },
} as const;