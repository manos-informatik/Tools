import { copyFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'

// The repository's static Pages workflow publishes index.html as-is.
await copyFile('dist/index.html', 'index.html')
await copyFile('dist/index.html', 'dist/Java-Silent-Learning.html')

// Optional, untracked local tools run only after both public files are complete.
const extension = new URL('../private/build.mjs', import.meta.url)
if (!process.env.CI && existsSync(extension)) await import(extension.href)
