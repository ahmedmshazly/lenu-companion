// Vercel serverless entry for the Express API.
// The rewrite in vercel.json sends every path here; the Express app itself
// owns the routes (/health, /v1/...). No listen() call: Vercel invokes the
// exported app as a function. Verified pattern per Vercel's Express guide.
import app from '../index.mjs';
export default app;
