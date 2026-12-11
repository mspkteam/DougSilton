// Public identifiers (they appear in every image URL), so safe defaults let any environment build;
// environment variables still override them, e.g. to point a preview at another dataset.
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'u4oawmgi'
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
export const apiVersion = '2026-12-11'
