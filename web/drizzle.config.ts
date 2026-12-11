import {defineConfig} from 'drizzle-kit'

if (!process.env.DATABASE_URL_UNPOOLED) {
  try {
    process.loadEnvFile('.env.local')
  } catch {}
}

export default defineConfig({
  schema: './src/db/schema/index.ts',
  out: './drizzle/migrations',
  dialect: 'postgresql',
  schemaFilter: ['public'], // never touch the 'wordpress' archive schema
  dbCredentials: {url: process.env.DATABASE_URL_UNPOOLED!},
  strict: true,
  verbose: true,
})
