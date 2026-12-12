import { readFile, writeFile } from 'node:fs/promises'

const read = (path) => readFile(path, 'utf8')
let html = await read('dist/index.html')
const js = html.match(/<script type="module"[^>]*src="\.\/(assets\/[\w.-]+\.js)"><\/script>/)
const css = html.match(/<link rel="stylesheet"[^>]*href="\.\/(assets\/[\w.-]+\.css)"\s*\/?>/)
if (!js || !css) throw Error('단일 파일 빌드에 필요한 번들을 확인하세요.')
const [code, style, icon] = await Promise.all([
  read('dist/' + js[1]),
  read('dist/' + css[1]),
  read('dist/mark.svg'),
])
const thirdParty = await Promise.all(
  ['react', 'react-dom', 'scheduler', 'zustand', 'lucide-react'].map(
    async (name) => name + '\n' + (await read('node_modules/' + name + '/LICENSE')),
  ),
)
const notices = thirdParty.join('\n\n')
await writeFile('dist/THIRD-PARTY.txt', notices)
html = html
  .replace(js[0], () => '<script type="module">' + code.replace(/<\/script/gi, '<\\/script') + '</script>')
  .replace(css[0], () => '<style>' + style + '</style>')
  .replace('./mark.svg', 'data:image/svg+xml;base64,' + Buffer.from(icon).toString('base64'))
  .replace(
    '</body>',
    () =>
      '<script type="text/plain" id="licenses">' +
      notices.replace(/<\/script/gi, '<\\/script') +
      '</script></body>',
  )
if (html.includes('src="./assets/') || html.includes('href="./assets/'))
  throw Error('분리된 리소스가 남았습니다.')
await writeFile('dist/hangeureut.html', html)
