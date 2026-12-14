import { it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { prepareCookRcp } from './prepareCookRcp'
import { catalog } from './catalog'
import { blankBook, filterRecipes, groceryList, schedule, scaled } from './kitchen'
import { verified } from './verified'

it('keeps legacy examples outside the five primary choices and scales each dish for 1–8 people', () => {
  expect(catalog.map((d) => d.id)).toEqual(['cookrcp-28', 'cookrcp-29', 'cookrcp-31', 'cookrcp-32', 'cookrcp-33'])
  expect(filterRecipes(['계란', '두부'], '전체', 0)).toEqual([verified[0]])
  const day = '2026-12-14'
  for (const dish of verified) {
    expect(dish.servings).toBe(1)
    for (let servings = 1; servings <= 8; servings++) {
      const meal = schedule(blankBook(), day, { id: dish.id, servings })
      const list = groceryList(meal, day)
      expect(list.length).toBe(dish.ingredients.length)
      for (const { name, measure } of dish.ingredients) {
        const q = list.find((item) => item.name === name)?.quantity
        const metric = /^([\d.]+)(ml|g)$/.exec(measure ?? '')
        let expected = '약간'
        if (metric) {
          const n = Number(metric[1]) * servings
          expected = (Number.isInteger(n) ? String(n) : Math.floor(n) + ' 1/2') + metric[2]
        }
        expect(q).toBe(expected)
        expect(scaled(measure, servings, dish.servings)).toBe(expected)
      }
    }
  }
})

it('removes headers and secondary measures without inventing quantities', () => {
  const row = {
    RCP_SEQ: '77', RCP_NM: '오이 찜',
    RCP_PARTS_DTLS: '오이찜\n[1인분]오이 20g(1/8개), 다진 마늘 2.5 g(1/2쪽)\n고명\n참깨 약간\n●양념장 :\n물 2ml(1/3작은술)',
    MANUAL01: '재료를 준비한다.',
  }
  const [dish] = prepareCookRcp({ COOKRCP01: { row: [row] } }, {
    retrievedOn: '2026-12-14', recipes: [{ seq: '77', name: row.RCP_NM, servings: 1, category: '반찬' }],
  })
  expect(dish.ingredients.map((v) => [v.name, v.measure])).toEqual([
    ['오이', '20g'], ['다진 마늘', '2.5g'], ['참깨', '약간'], ['물', '2ml'],
  ])
})

if (process.env.COOKRCP_CHECK_FILE) {
  it('matches every name and primary quantity against the local MFDS response', () => {
    const source = JSON.parse(readFileSync(process.env.COOKRCP_CHECK_FILE!, 'utf8'))
    const reviewed = prepareCookRcp(source, {
      retrievedOn: '2026-12-14',
      recipes: verified.map((dish) => ({
        seq: dish.id.split('-')[1], name: dish.title, servings: dish.servings, category: dish.category,
      })),
    })
    expect(reviewed.flatMap((d) => d.ingredients)).toHaveLength(36)
    reviewed.forEach((dish, i) => expect(dish.ingredients).toEqual(verified[i].ingredients))
  })
}
