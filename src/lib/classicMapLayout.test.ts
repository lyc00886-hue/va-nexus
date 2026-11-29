import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

describe('classic map art and layout', () => {
  it('keeps both map modes and the classic list or full-width cards', () => {
    const map = read('src/components/game/LearningMap.tsx')
    const year = read('src/components/game/F4YearList.tsx')
    const trail = read('src/components/game/ClassroomTrail.tsx')
    const quest = read('src/components/game/MapQuest.tsx')
    assert.match(map, /data-map-scope="quest"/)
    assert.match(map, /data-map-scope="classic"/)
    assert.match(map, /data-classic-bottom-clearance/)
    assert.match(map, /mapOne=\{false\}/)
    assert.match(map, /<MapQuest/)
    assert.match(map, /data-classic-domains/)
    assert.match(map, /map\.track\.history/)
    assert.match(map, /map\.track\.media/)
    assert.match(year, /UnitImageCard/)
    assert.match(year, /unit\.coverImage/)
    assert.match(year, /data-classic-cards/)
    assert.equal(year.includes('grid-cols-2'), false)
    assert.equal(year.includes('MapPath'), false)
    assert.equal(year.includes('MapQuest'), false)
    assert.match(trail, /w-full/)
    assert.match(trail, /min-w-0/)
    assert.match(trail, /object-cover/)
    assert.match(trail, /keepWords/)
    assert.match(trail, /#0D9488/)
    assert.match(trail, /#FFF9E9/)
    assert.match(map, /h-36 w-full rounded-t-3xl object-cover/)
    assert.match(quest, /data-quest-bottom-clearance/)
    assert.match(quest, /data-quest-map/)
    assert.equal(map.includes('ux=classic'), false)
  })

  it('gives the classic map a clearer phone end gap without moving the quest gap', () => {
    const css = read('src/index.css')
    assert.match(css, /\[data-classic-bottom-clearance\]/)
    assert.match(css, /padding-bottom:\s*calc\(3rem \+ env\(safe-area-inset-bottom, 0px\)\)/)
    assert.match(css, /padding-bottom:\s*calc\(11rem \+ env\(safe-area-inset-bottom, 0px\)\)/)
    const classicAt = css.indexOf('[data-classic-bottom-clearance]')
    const questAt = css.indexOf('[data-quest-bottom-clearance]')
    assert.ok(questAt >= 0 && classicAt > questAt)
  })
})
