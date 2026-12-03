import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { MAP_ICONS, mapNodeFace } from './mapIcons.ts'
import { SOUND_MOTION_DEFAULT } from './softMotion.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

const LOCK = [
  ['nodeEmpty', 'node-empty.png', 1038, 1038, '16f679a0dbd489df9c797896dacfe3c11fa5af62436a676e6c262ff72c6b21f9'],
  ['nodeLocked', 'node-locked.png', 1046, 1046, 'c28f0519c7657904179b242b2517fb74af34928408d4a92a38554ecd0c1c1a14'],
  ['nodeCompleted', 'node-completed.png', 1036, 1036, 'b2f11f11a2e368bbdc5b8d00101b2cd1e9f29d99f8ac29d72d1af517e409af24'],
  ['nodeCurrent', 'node-current.png', 1046, 1046, 'f7883e2a4bd2ada4248f96fb922b4b3585da301706d61168a5f57c612387f81e'],
  ['iconLock', 'icon-lock.png', 1014, 1014, '15c5db7480c07b0db2ea9b484b16be9bdaaf0c68e1825f05d872e7646a240883'],
  ['iconCheckmark', 'icon-checkmark.png', 1035, 1035, 'a625c9d1645579ff6162754bca435a080dfcc6ef7871f02660a1907c4717f4ed'],
  ['chestClosed', 'chest-closed.png', 1009, 1009, '8d9df7b1889c8dfe0c7d4fc7936aa3af5f863e6e85effc02e1d231a2ffd9e2ad'],
  ['chestOpenable', 'chest-openable.png', 1178, 1178, 'f1966ad811cc023c60323e924761a39e9d53241ef1f47eaffaa8ac0f122688e2'],
  ['chestCelebrating', 'chest-celebrating.png', 899, 899, 'be6ad56c8ffe2ee621fda3e035a7f444168bdbfe8c77c42713f82da0ab00475e'],
  ['pointsPlusOne', 'points-plus-one.png', 1042, 1042, '7d55242179d64f877d489cc993b339ae3fba6eae2b3b440f9beef68622027f25'],
  ['arrowSmall', 'arrow-small.png', 1046, 1046, '0f8a7eba81453f00475c3d29f231eaf8e69435aeccac4c3496c44cfc5dd725ec'],
] as const

function pngSize(bytes: Buffer): { w: number; h: number; color: number } {
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(bytes.subarray(12, 16).toString('ascii'), 'IHDR')
  return {
    w: bytes.readUInt32BE(16),
    h: bytes.readUInt32BE(20),
    color: bytes[25],
  }
}

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

describe('map1 remake icons', () => {
  it('keeps the eleven RGBA files byte-identical to the lock table', () => {
    for (const [key, name, w, h, sha] of LOCK) {
      const bytes = readFileSync(join(root, 'public/content/learning-map-illustrations/map1', name))
      const size = pngSize(bytes)
      assert.equal(size.w, w, name)
      assert.equal(size.h, h, name)
      assert.equal(size.color, 6, name)
      assert.equal(createHash('sha256').update(bytes).digest('hex'), sha, name)
      assert.equal(MAP_ICONS[key].endsWith(`/${name}`), true, key)
    }
  })

  it('picks a face without inventing a cover', () => {
    assert.equal(mapNodeFace('current', false), MAP_ICONS.nodeCurrent)
    assert.equal(mapNodeFace('current', true), MAP_ICONS.nodeCurrent)
    assert.equal(mapNodeFace('done', false), MAP_ICONS.nodeCompleted)
    assert.equal(mapNodeFace('done', true), MAP_ICONS.nodeCompleted)
    assert.equal(mapNodeFace('locked', false), MAP_ICONS.nodeLocked)
    assert.equal(mapNodeFace('locked', true), MAP_ICONS.nodeEmpty)
    assert.equal(SOUND_MOTION_DEFAULT, false)
  })

  it('wires the faces into map1 and the lesson tray', () => {
    const quest = read('src/components/game/MapQuest.tsx')
    const reward = read('src/components/game/GoalReward.tsx')
    const player = read('src/components/game/LessonPlayer.tsx')
    const css = read('src/index.css')
    assert.match(quest, /mapNodeFace/)
    assert.match(quest, /MAP_ICONS\.iconLock/)
    assert.match(quest, /MAP_ICONS\.iconCheckmark/)
    assert.match(quest, /MAP_ICONS\.arrowSmall/)
    assert.match(quest, /quest-lock-nudge/)
    assert.match(quest, /quest-panel-in/)
    assert.match(quest, /quest-arrow-nudge/)
    assert.match(quest, /SOFT_EVENTS\.stepAdvance\.ms/)
    assert.match(quest, /data-quest-shape=\{framed \? 'frame' : 'ring'\}/)
    assert.match(reward, /MAP_ICONS\.chestClosed/)
    assert.match(reward, /MAP_ICONS\.chestOpenable/)
    assert.match(reward, /MAP_ICONS\.chestCelebrating/)
    assert.match(reward, /SOFT_EVENTS\.chestOpen/)
    assert.match(player, /MAP_ICONS\.pointsPlusOne/)
    assert.match(player, /MAP_ICONS\.iconCheckmark/)
    assert.match(player, /quest-mcq-in/)
    assert.match(player, /quest-check-pop/)
    assert.match(player, /quest-beat-in/)
    assert.match(player, /data-pace-glow/)
    assert.match(player, /lp\.gain/)
    assert.match(css, /\.quest-lock-nudge/)
    assert.match(css, /quest-wrong-nudge 180ms/)
    assert.match(css, /\.quest-pace-glow/)
    assert.match(css, /prefers-reduced-motion: reduce/)
    assert.match(css, /\.sen-reduce-motion \.quest-lock-nudge/)
    assert.equal(css.includes('infinite'), false)
    assert.equal(read('src/components/game/LearningMap.tsx').includes('map1/node-empty'), false)
  })
})
