import { fileURLToPath, URL } from 'node:url'
import { readFileSync, statSync } from 'node:fs'
import { prepareCookRcp } from './src/features/recipes/prepareCookRcp'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

function readLocal(key: string) {
  const path = process.env[key]
  if (!path || !statSync(path).isFile() || statSync(path).size > 32 * 1024 * 1024)
    throw Error(key + '에 32MiB 이하의 로컬 JSON 파일 경로를 지정하세요.')
  return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
}

export default defineConfig(({ mode }) => ({
  define: {
    __COOKRCP_DATA__: JSON.stringify(
      mode === 'cookrcp' ? prepareCookRcp(readLocal('COOKRCP_SOURCE'), readLocal('COOKRCP_REVIEW')) : [],
    ),
  },
  base: './',
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { environment: 'node', include: ['src/**/*.test.ts'], restoreMocks: true },
}))
