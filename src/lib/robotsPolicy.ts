// Staging (develop -> staging.foundsm.com) is built as a Vercel *preview* deployment of the
// same project that serves foundsm.com as *production*. Every non-production Vercel build is
// forced to noindex, nofollow so staging never gets indexed. Production builds (VERCEL_ENV
// === 'production') and local builds without VERCEL_ENV keep each page's own robots value.
const vercelEnvironment = import.meta.env.VERCEL_ENV;

export const NON_PRODUCTION_ROBOTS = 'noindex, nofollow';

export const forceNoindex = Boolean(vercelEnvironment) && vercelEnvironment !== 'production';
