import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const action = process.argv[2]
if (!['--check', '--update'].includes(action)) throw Error('--check 또는 --update를 지정하세요.')

const name = 'hangeureut.html'
const html = await readFile('dist/' + name)
const hash = createHash('sha256').update(html).digest('hex')
const files = [
  [name, html],
  ['SHA256SUMS.txt', Buffer.from(hash + '  ' + name + '\n')],
]
if (action === '--update') await mkdir('portable', { recursive: true })
for (const [filename, expected] of files) {
  const path = 'portable/' + filename
  if (action === '--update') await writeFile(path, expected)
  if (!(await readFile(path)).equals(expected))
    throw Error(path + '이 기본 빌드와 다릅니다. 갱신하려면 npm run portable:update를 실행하세요.')
}
console.log('배포용 HTML과 SHA-256이 기본 빌드와 일치합니다.')
