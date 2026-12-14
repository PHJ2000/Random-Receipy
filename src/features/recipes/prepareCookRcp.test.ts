import { expect, it } from 'vitest'
import { prepareCookRcp } from './prepareCookRcp'
import rows from './data/cookRcpDataset.json'

const source = { COOKRCP01: { row: rows }, key: 'never-in-bundle' }
const menu = { seq: '101', name: '된장찌개', servings: 2, category: '국·찌개' }
const review = { retrievedOn: '2026-12-01', recipes: [menu] }

it('builds only explicitly selected entries without unreviewed fields or external images', () => {
  const data = prepareCookRcp(source, review)
  expect(data).toHaveLength(1)
  expect(data[0].id).toBe('cookrcp-101')
  expect(data[0].ingredients).toHaveLength(9)
  expect(data[0].instructions).toHaveLength(5)
  expect(data[0].sourceNote).toContain(review.retrievedOn)
  expect(JSON.stringify(data)).not.toMatch(/https?:|never-in-bundle/)
})

it('rejects stale, empty, incomplete and duplicate input without substituting demo recipes', () => {
  for (const bad of [
    { recipes: [] }, { retrievedOn: '2026-02-30' }, { recipes: [menu, menu] },
    ...[{ seq: '999' }, { name: '다른 요리' }, { servings: 0 }, { minutes: -1 }, { category: '' }]
      .map((patch) => ({ recipes: [{ ...menu, ...patch }] })),
  ]) expect(() => prepareCookRcp(source, { ...review, ...bad })).toThrow()
  for (const row of [[], [rows[1], rows[1]], [{ ...rows[1], RCP_PARTS_DTLS: '' }]])
    expect(() => prepareCookRcp({ COOKRCP01: { row } }, review)).toThrow()
})
