import { readFile, writeFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
let html = await readFile(resolve(root, 'dist/index.html'), 'utf8')
const script = html.match(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/)
const style = html.match(/<link\b[^>]*href="([^"]+\.css)"[^>]*>/)
if (!script || !style) throw new Error('构建产物缺少脚本或样式，无法生成单文件。')
const js = await readFile(resolve(root, 'dist', script[1]), 'utf8')
const css = await readFile(resolve(root, 'dist', style[1]), 'utf8')
const favicon = await readFile(resolve(root, 'public/favicon.svg'), 'utf8')
html = html.replace(script[0], () => `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`)
html = html.replace(style[0], () => `<style>${css}</style>`)
html = html.replace(/href="[^\"]*favicon\.svg"/, `href="data:image/svg+xml;base64,${Buffer.from(favicon).toString('base64')}"`)
await writeFile(resolve(root, 'dist/价哨初版.html'), html, 'utf8')
console.log('已生成 dist/价哨初版.html，可直接用现代浏览器打开。')
