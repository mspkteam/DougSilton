import {createClient} from 'next-sanity'
import {apiVersion, dataset, projectId} from './env'

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false, // Next caches every read; the API CDN can lag and would re-cache old content right after a publish
})
