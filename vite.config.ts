import { defineConfig, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const studyBranch = 'feature/clarity-usability-testing'
const studyHost = process.env.VERCEL === '1' &&
  process.env.VERCEL_ENV === 'preview' &&
  process.env.VERCEL_GIT_COMMIT_REF === studyBranch
  ? process.env.VERCEL_URL ?? ''
  : ''

function captureStudyStyles(): Plugin {
  return {
    name: 'travix-study-inline-styles',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const html = bundle['index.html']
        if (html?.type !== 'asset' || typeof html.source !== 'string') {
          this.error('The study Preview requires a generated index.html.')
        }
        let inlined = false
        html.source = html.source.replace(/<link rel="stylesheet"[^>]* href="\/([^"]+\.css)"[^>]*>/g, (_, file: string) => {
          const css = bundle[file]
          if (css?.type !== 'asset' || typeof css.source !== 'string') {
            this.error(`The study Preview stylesheet ${file} is missing.`)
          }
          inlined = true
          // Preserve the generated stylesheet and its cascade order in replay snapshots.
          return `<style>${css.source.replace(/<\/style/gi, '<\\/style')}</style>`
        })
        if (!inlined) this.error('No stylesheet was inlined for the study Preview.')
      },
    },
  }
}

export default defineConfig({
  plugins: [tailwindcss(), ...(studyHost ? [captureStudyStyles()] : [])],
  build: studyHost ? {
    // Clarity cannot fetch fonts from a Vercel-authenticated deployment.
    assetsInlineLimit: file => file.endsWith('.woff2') ? true : undefined,
  } : undefined,
  define: { __TRAVIX_STUDY_HOST__: JSON.stringify(studyHost) },
})
