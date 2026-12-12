import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const studyBranch = 'feature/clarity-usability-testing'
const studyHost = process.env.VERCEL === '1' &&
  process.env.VERCEL_ENV === 'preview' &&
  process.env.VERCEL_GIT_COMMIT_REF === studyBranch
  ? process.env.VERCEL_URL ?? ''
  : ''

export default defineConfig({
  plugins: [tailwindcss()],
  define: { __TRAVIX_STUDY_HOST__: JSON.stringify(studyHost) },
})
