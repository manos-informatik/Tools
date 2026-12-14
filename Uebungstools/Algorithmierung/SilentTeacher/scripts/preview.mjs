import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'

const html = readFileSync('index.html')
createServer((req, res) => {
  if (req.url !== '/Tools/Uebungstools/Algorithmierung/SilentTeacher/') return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(html)
}).listen(4186, '127.0.0.1')
