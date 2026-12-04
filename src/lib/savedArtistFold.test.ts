import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { savedArtistWindow } from './savedArtistFold.ts'

describe('saved reference artist fold', () => {
  it('shows one to three names with no fold control', () => {
    assert.deepEqual(savedArtistWindow(0, false), { visible: 0, hidden: 0, control: false })
    assert.deepEqual(savedArtistWindow(1, false), { visible: 1, hidden: 0, control: false })
    assert.deepEqual(savedArtistWindow(3, false), { visible: 3, hidden: 0, control: false })
    assert.deepEqual(savedArtistWindow(3, true), { visible: 3, hidden: 0, control: false })
  })

  it('folds to the first three and counts the rest', () => {
    assert.deepEqual(savedArtistWindow(4, false), { visible: 3, hidden: 1, control: true })
    assert.deepEqual(savedArtistWindow(10, false), { visible: 3, hidden: 7, control: true })
    assert.deepEqual(savedArtistWindow(10, true), { visible: 10, hidden: 7, control: true })
  })
})
