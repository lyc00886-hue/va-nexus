import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { researchToolFace } from './researchToolPair.ts'

const packs = [
  {
    grade: 'f1' as const,
    units: [
      { id: 'F1-U1-LOOK-RECORD', title: '看同記：觀察遊戲同速寫', nodes: [{ id: 'F1-U1-L1' }] },
      { id: 'F1-U3-APPRECIATE', title: '評賞活動入門：由課室物件開始', nodes: [{ id: 'F1-U3-L1' }] },
    ],
  },
  {
    grade: 'f4' as const,
    units: [
      { id: 'F4-U1-ORIENT', title: '中四視藝入門', nodes: [{ id: 'F4-U1-L1' }] },
      { id: 'F4-U2-DRAW-DESIGN', title: '寫生、美感同設計思維', nodes: [{ id: 'F4-U2-L1' }] },
      { id: 'F4-U3-COMMUNITY', title: '社區藝術', nodes: [{ id: 'F4-U3-L1' }] },
    ],
  },
  {
    grade: 'f5' as const,
    units: [{ id: 'F5-U2-AESTHETIC', title: '美感同設計', nodes: [{ id: 'F5-U2-L1' }] }],
  },
]

describe('shared research tool unit', () => {
  it('follows the selected year and does not enter paused Form 4 unit 2', () => {
    assert.deepEqual(researchToolFace(packs, 'F1-U3-L1', 'f1'), {
      grade: 'f1',
      id: 'F1-U3-APPRECIATE',
      title: '評賞活動入門：由課室物件開始',
    })
    assert.deepEqual(researchToolFace(packs, 'F4-U1-L1', 'f1'), {
      grade: 'f1',
      id: 'F1-U1-LOOK-RECORD',
      title: '看同記：觀察遊戲同速寫',
    })
    assert.equal(researchToolFace(packs, null, 'f1')?.title.includes('中四'), false)
    assert.deepEqual(researchToolFace(packs, 'F4-U2-L1', 'f4'), {
      grade: 'f4',
      id: 'F4-U1-ORIENT',
      title: '中四視藝入門',
    })
    assert.deepEqual(researchToolFace(packs, 'F4-U3-L1', 'f4'), {
      grade: 'f4',
      id: 'F4-U3-COMMUNITY',
      title: '社區藝術',
    })
    assert.deepEqual(researchToolFace(packs, 'F5-U2-L1', 'f5'), {
      grade: 'f5',
      id: 'F5-U2-AESTHETIC',
      title: '美感同設計',
    })
    assert.deepEqual(researchToolFace(packs, null, 'f4'), {
      grade: 'f4',
      id: 'F4-U1-ORIENT',
      title: '中四視藝入門',
    })
    assert.equal(researchToolFace(packs, 'not-a-course-node', 'f5')?.id, 'F5-U2-AESTHETIC')
  })
})
