import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { EMPTY_QUEST_COVERS, PATH_SIDE_FRAMES, classicListCover, emptyQuestCover, pathSideFrame } from './unitVisuals.ts'
import { SOUND_MOTION_DEFAULT } from '../game/softMotion.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const ART = 'public/content/learning-map-illustrations'

const FILE_SHA: Record<string, string> = {
  'cover-f1-u1.png': '196e56af956d8b44eaf30947976dac70f29eadcc2e5480cf157b3d5fc1331c88',
  'cover-f1-u2.png': '408bec09ec594663b7b8d502aebac76612d4aa68a368c5a9657c43ba2092ecaa',
  'cover-f1-u3.png': '214b81fb0b1dd5e24f17894141998ec3dedae3ce437ee370bc800c5f84261aef',
  'cover-f1-u4.png': '9791358c487f229668ec0ba138cb18db8eb45c0dcdf32fb8ac252ab5616b93b8',
  'cover-f1-u5.png': '486eff44d89f028e0e052d4f0c8c9150558d485a79d255a692cc027cd390fd22',
  'cover-f1-u6.png': '7b7f278fa99739929901019168ea2b76a1ad9bc5b489e73ac1b6380551de81b1',
  'cover-f4-u3.png': 'edf2648d75a291a01e9eec7de98c9a5b8607b991f61af515ef1454eeee358342',
  'cover-f4-u7.png': '059445396189af8f4eccfa7316f47788e1545dc0159c139cd46857c74ff6f57d',
  'cover-f5-u2.png': '1935c87641778527bccacaf9a0b3ef48250db43885c19ec3d2118be412739ae9',
  'cover-f5-u3.png': 'cb5ecb180e4bf1c0dc18649489b44fe8c33e90bf656b51581a272627ad33ea0e',
  'cover-f5-u4.png': '2196513b58db201787e8f6fdae481073390cfa0abfb768bfc9a7f096380d466f',
  'cover-f5-u5.png': '121dde5a70f461494be37d5113b307f62100681ebcce2fe6462be6daa457f88c',
  'cover-f5-u6.png': 'cb15a5e04f8d3d6d6d9c14340ae9d691366a719c7a04264f90026af5881476ca',
  'cover-f5-u7.png': '3152a26066c40f0f0ca4083ec0ba766e19fbb896a428f5a4361de7eab12d75e1',
  'cover-f6-u2.png': '73a9f76dd9370892383fa25fbe0bcb9521533b62701da59562830b97d897bd2b',
  'cover-f6-u3.png': 'e23b58b9e414f98d72b9bf1dbfda703e6bf87fe06e3b4e05bee0c6211e633ff5',
  'cover-f6-u4.png': '2831e9980d9d25ffa25e9a0a9166b995935e56e18883dcdcaa854e7485e9bc68',
  'cover-f6-u5.png': 'ae5f6326005bcd6681b4442d7dc08a6725aa081641591af78be37fcdefe5b00b',
  'cover-f6-u6.png': '19f9ebff65262d7b5fb0639010102ba9627fc31d2c9e09015139d516efc508fb',
  'frame-f1-u1.png': '8117b31e357bf63cce427e6fb173e09b870f33b5cb27b285b202daf39c35163b',
  'frame-f1-u2.png': '07e0a1d12fd96e24b814b2870d38e75765e532c464db85862f398bd861353899',
  'frame-f1-u3.png': 'd2f1ee1b8d7ee4e7cb1068b3391e2f0150019f63a61b810b14ebb51405bb9a94',
  'frame-f1-u4.png': '3174bb898a9afcbab8b8cc15f95d16af6678d51df62ad4dbb0cb81d0240466e5',
  'frame-f1-u5.png': '2cb2b4d22e6e58985fedbf2882ccf78bc57fd1662b6338c6415ebf8deecda6e5',
  'frame-f1-u6.png': '86eeadb15380b8b7f322caa878794881a44636795a6c55ff4dace82909fef802',
  'frame-f2-u1.png': '54e225e67fc260b4b9c2e98680f4b04de3588d650fad7dded2b6ca96412b7396',
  'frame-f2-u2.png': 'fd89352b26f126ecdb71b7b4ba915b771a84e5d182dfd0d479ee6ac85b747125',
  'frame-f2-u3.png': '612244ff9a21ce973146d4bc62faa06f1e8440c2a7ee791619a1a8ffd6938173',
  'frame-f2-u4.png': '511733007fa353ebed206c200736b07e3a17512d98c04a8bfce045c83e870cbb',
  'frame-f2-u5.png': 'dd233cfba5fba50f16a182564337cf7890282a36891190c039ddd3016b8b20dc',
  'frame-f2-u6.png': '3ec5148df10e45f61475020b7507ec2a8cd154189abe17cb782e37b204e0f8e8',
  'frame-f3-u1.png': '8675c91bcbef8af65ead14f0783fc50880fa168fe47f22301b215977eaee7a39',
  'frame-f3-u2.png': 'e6614e65a213206e5150e23419166d25c11630e8a81e68bfb2177164153dd908',
  'frame-f3-u3.png': 'ad9cf73d3e46f13696ada3d45ae04a6c73ecd92e2557c9966ef0c0a1e3f32356',
  'frame-f3-u4.png': '1136e4bfa2cd35231406f54fe76316f17f00599cfae04f3109f0f4d8adebecfb',
  'frame-f3-u5.png': '9b60a136b4d3fe25d00f5e637feb1bc198660d010f6e1c121d5c76938cff1ec2',
  'frame-f3-u6.png': '03a99f11a27c5798a5ec2df468a5fd914e075f81f858b6026f3f8eb944900197',
  'frame-f4-u1.png': '1f9c290c67a97351452098c7e51cc7c23e6b4118671793b714e4b76173364e6d',
  'frame-f4-u3.png': '67c341ac1055ce3dbe8088e7392101c5acb936b69ef6cc54de76e5bb3fddd782',
  'frame-f4-u4.png': '816a760c46f227ac13b6ff4b776b4202f538cd8d402dc7b4ce532d964b3c275c',
  'frame-f4-u5.png': '130dfc9c0172716a643bbed4c96d315fddef0420cfa63fec6ad1c2e20f0c1767',
  'frame-f4-u6.png': '6fa2b006d23a54715b7a6f65ae24acf736fb771c6b83669209f1342137fa76e3',
  'frame-f4-u7.png': '5b8904b110ed7f18bec511ef80eacb6e4934962b609c298d6b1b5ca27eca843e',
  'frame-f5-u1.png': 'aaedfa70bbfdb12431c4994e72811460f144c5552c80eb02bc95f84035b625cb',
  'frame-f5-u2.png': 'e93e5164a988838d9ac601d6334592a6f66a5bd40d849ecc4c01b788a36cc158',
  'frame-f5-u3.png': '7a3db4472abd9c2786e3eb87e7fc36651a1bcffeaa68d425f23debda13aaf611',
  'frame-f5-u4.png': '771da2bc8f22cc5c6b89355170bbbd652aeba15431868156e7639a2a14b668c6',
  'frame-f5-u5.png': '0420d1acc02f5100fb357c066e7facb8ead6eb4aa2e985c841e5bcdd81400ceb',
  'frame-f5-u6.png': '22726649deac94cce34f3e04ac7131ce913275686821d61b313711bc90dd8274',
  'frame-f5-u7.png': '399512415e9deb07d0c980a15d2a88c87dbd8daa14129d769bc0f77d225647d9',
  'frame-f6-u1.png': '0d274f7664f6ccc238b4077c343eda098f78e54333ddb7150f48a918670f50d5',
  'frame-f6-u2.png': '23df6b79a75eebc4ee016ba44cbe5212268d8ccb9f9237552b2d855c06c54104',
  'frame-f6-u3.png': 'bb9b820a51e7c800021df7583ca63bb77509f6bf59e3f50a9436293900bb54d4',
  'frame-f6-u4.png': '79d078077e74a26f38c12bb5a12dac9854fa9ef4a373f2481b472f6388680bf7',
  'frame-f6-u5.png': '56682d8afaaf2918f720718f1a1d253b363d03547260831b4077842e633d9a83',
  'frame-f6-u6.png': 'cb3f1d563680e0d285b51d7fd8aa8ced741cb77e7a13c19ca19a3e1deccf07c7',
}

const FILLED_NODE_IDS = [
  'F2-U1-PEN',
  'F2-U2-PRINTMAKING',
  'F2-U3-INK',
  'F2-U4-CLAY',
  'F2-U5-THEME-STORY',
  'F2-U6-SHARED-PLACES',
  'F3-U1-MIXED-MEDIA',
  'F3-U2-HERITAGE-PATTERN',
  'F3-U3-ASSEMBLAGE',
  'F3-U4-PHOTO',
  'F3-U5-THEME-DESIGN',
  'F3-U6-PROCESS',
  'F4-U1-ORIENT',
  'F4-U4-SELF-RESEARCH',
  'F4-U5-ART-HIST',
  'F4-U6-THEME-SEEDS',
  'F5-U1-ORIENT',
  'F6-U1-ORIENT',
] as const

const UNTOUCHED = {
  'public/content/learning-map-illustrations/f4-covers/F4-U1-ORIENT.png':
    'e4acd4edb8235d000db7aa39002a0b0be9ca1b21dd0f9661232c28dd0a5fb58e',
  'public/content/learning-map-illustrations/f4-covers/F4-U3-COMMUNITY.png':
    'a50fe26c085f2ba16a7cfb3f0f38034d91952aa9f82092b936f46c715a8ff783',
  'public/content/learning-map-illustrations/f4-covers/F4-U4-SELF-RESEARCH.png':
    'a809ef2bc6e37eba77ade29cb8b7f6cddf5fd4ca6e4a534431b760372da98e77',
  'public/content/learning-map-illustrations/f4-covers/F4-U7-EXAM-STRUCT.png':
    '6ee041d48d8394395eb4d42d04711b412021a5457823ca51272d91b0b7192694',
  'public/content/learning-map-illustrations/map-covers/U1-CN-MODERN.png':
    '37befa3459b8c15257370fd04f4f386f869f1b01b0deaa698daa423a30c09201',
} as const

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

function sha256(path: string): string {
  return createHash('sha256').update(readFileSync(join(root, path))).digest('hex')
}

function pngSize(path: string): { w: number; h: number; depth: number; color: number } {
  const bytes = readFileSync(join(root, path))
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', path)
  assert.equal(bytes.subarray(12, 16).toString('ascii'), 'IHDR', path)
  return { w: bytes.readUInt32BE(16), h: bytes.readUInt32BE(20), depth: bytes[24], color: bytes[25] }
}

type UnitRow = { id?: string; lessons?: { id?: string; cards?: unknown; quiz?: unknown }[] }

function playableIds(path: string): string[] {
  const pack = JSON.parse(read(path)) as { units?: UnitRow[] }
  return (pack.units ?? [])
    .filter((unit) =>
      (unit.lessons ?? []).some(
        (lesson) => typeof lesson.id === 'string' && Array.isArray(lesson.cards) && Array.isArray(lesson.quiz),
      ),
    )
    .map((unit) => unit.id ?? '')
}

describe('empty quest covers and path-side frames', () => {
  it('keeps the 56 unified files byte-identical at the illustration root', () => {
    assert.equal(Object.keys(FILE_SHA).length, 56)
    const covers = Object.keys(FILE_SHA).filter((name) => name.startsWith('cover-'))
    const frames = Object.keys(FILE_SHA).filter((name) => name.startsWith('frame-'))
    assert.equal(covers.length, 19)
    assert.equal(frames.length, 37)
    for (const [name, digest] of Object.entries(FILE_SHA)) {
      const rel = `${ART}/${name}`
      assert.equal(sha256(rel), digest, name)
      const size = pngSize(rel)
      assert.equal(size.w, 1024, name)
      assert.equal(size.h, 1024, name)
      assert.equal(size.depth, 8, name)
      assert.equal(size.color, 2, name)
    }
    assert.equal(existsSync(join(root, ART, 'frame-f4-u2.png')), false)
    assert.equal(existsSync(join(root, ART, 'cover-f4-u1.png')), false)
    assert.equal(existsSync(join(root, ART, 'cover-f4-u2.png')), false)
    assert.equal(existsSync(join(root, ART, 'cover-f4-u4.png')), false)
  })

  it('maps live unit ids, and skips the Form 4 U2 pause', () => {
    assert.equal(Object.keys(EMPTY_QUEST_COVERS).length, 19)
    assert.equal(Object.keys(PATH_SIDE_FRAMES).length, 37)
    assert.equal(pathSideFrame('F4-U2-DRAW-DESIGN'), undefined)
    assert.equal(emptyQuestCover('F4-U2-DRAW-DESIGN'), undefined)
    assert.equal(classicListCover('F4-U2-DRAW-DESIGN'), undefined)
    for (const id of FILLED_NODE_IDS) {
      assert.equal(emptyQuestCover(id), undefined, id)
      assert.equal(classicListCover(id), undefined, id)
      assert.match(pathSideFrame(id) ?? '', /\/frame-f\d-u\d\.png$/, id)
    }
    const f4 = playableIds('src/content/f4-demo.json')
    assert.deepEqual(f4, [
      'F4-U1-ORIENT',
      'F4-U3-COMMUNITY',
      'F4-U4-SELF-RESEARCH',
      'F4-U5-ART-HIST',
      'F4-U6-THEME-SEEDS',
      'F4-U7-EXAM-STRUCT',
    ])
    assert.deepEqual(
      f4.map((id) => pathSideFrame(id)),
      [
        '/content/learning-map-illustrations/frame-f4-u1.png',
        '/content/learning-map-illustrations/frame-f4-u3.png',
        '/content/learning-map-illustrations/frame-f4-u4.png',
        '/content/learning-map-illustrations/frame-f4-u5.png',
        '/content/learning-map-illustrations/frame-f4-u6.png',
        '/content/learning-map-illustrations/frame-f4-u7.png',
      ],
    )
    assert.deepEqual(
      f4.map((id) => emptyQuestCover(id)),
      [
        undefined,
        '/content/learning-map-illustrations/cover-f4-u3.png',
        undefined,
        undefined,
        undefined,
        '/content/learning-map-illustrations/cover-f4-u7.png',
      ],
    )
    const f1 = playableIds('src/content/f1.json')
    assert.deepEqual(f1, [
      'F1-U1-LOOK-RECORD',
      'F1-U2-ELEMENTS',
      'F1-U3-APPRECIATE',
      'F1-U4-WATERCOLOUR',
      'F1-U5-COLLAGE',
      'F1-U6-PAPER-SCULPTURE',
    ])
    for (const id of f1) {
      const cover = emptyQuestCover(id)
      assert.equal(classicListCover(id), cover, id)
      assert.match(cover ?? '', /\/cover-f1-u\d\.png$/, id)
      assert.match(pathSideFrame(id) ?? '', /\/frame-f1-u\d\.png$/, id)
    }
    for (const id of [...playableIds('src/content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f2.json'), ...playableIds('src/content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f3.json')]) {
      assert.equal(emptyQuestCover(id), undefined, id)
      assert.equal(classicListCover(id), undefined, id)
      assert.ok(pathSideFrame(id), id)
    }
    const f5 = playableIds('src/content/f5-demo.json')
    const f6 = playableIds('src/content/f6-demo.json')
    assert.equal(f5[0], 'F5-U1-ORIENT')
    assert.equal(f6[0], 'F6-U1-ORIENT')
    assert.equal(emptyQuestCover(f5[0]), undefined)
    assert.equal(emptyQuestCover(f6[0]), undefined)
    for (const id of [...f5.slice(1), ...f6.slice(1)]) assert.ok(emptyQuestCover(id), id)
    for (const id of [...f1, ...f4, ...f5, ...f6]) assert.ok(pathSideFrame(id), id)
    const wired = new Set([...Object.values(EMPTY_QUEST_COVERS), ...Object.values(PATH_SIDE_FRAMES)].map((path) => path.split('/').pop()))
    assert.deepEqual([...wired].sort(), Object.keys(FILE_SHA).sort())
  })

  it('wires quest covers and decorative frames without new student copy or a motion default change', () => {
    const quest = read('src/components/game/MapQuest.tsx')
    const art = read('src/components/game/QuestPathArt.tsx')
    const year = read('src/components/game/F4YearList.tsx')
    const path = read('src/components/game/MapPath.tsx')
    assert.match(quest, /coverForStudent\(unit\)\.coverImage \?\? emptyQuestCover\(unit\.id\)/)
    assert.match(quest, /frames=\{yearUnits\.map\(\(unit\) => pathSideFrame\(unit\.id\)\)\}/)
    assert.equal(quest.includes('unit.coverImage'), false)
    assert.match(art, /data-quest-slot="empty"/)
    assert.match(art, /#FFF9E9/)
    assert.match(art, /#0D9488/)
    assert.equal(art.includes('data-quest-shape'), false)
    assert.equal(art.includes('data-quest-node'), false)
    assert.match(year, /unit\.coverImage \|\| classicListCover\(unit\.id\)/)
    assert.equal(year.includes('MapPath'), false)
    assert.equal(year.includes('MapQuest'), false)
    assert.equal(year.includes('data-quest-slot'), false)
    assert.equal(year.includes('data-quest-node'), false)
    assert.equal(path.includes('unitVisuals'), false)
    assert.equal(path.includes('pathSideFrame'), false)
    assert.equal(path.includes('data-quest-slot'), false)
    assert.equal(SOUND_MOTION_DEFAULT, false)
    assert.match(read('src/game/softMotion.ts'), /SOUND_MOTION_DEFAULT = false/)
    assert.equal(/[\u3400-\u9FFF]/.test(read('src/content/unitVisuals.ts')), false)
    for (const [rel, digest] of Object.entries(UNTOUCHED)) assert.equal(sha256(rel), digest, rel)
  })
})
