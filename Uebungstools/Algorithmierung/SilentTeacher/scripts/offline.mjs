import { copyFile } from 'node:fs/promises'

// The repository's static Pages workflow publishes index.html as-is.
await copyFile('dist/index.html', 'index.html')
await copyFile('dist/index.html', 'dist/Java-Silent-Learning.html')
