import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import {
  handleCropAsk,
  setCropAskBackgroundFinderForTests,
  setCropAskGeneratorForTests,
  type CropAskGenerator,
} from './crop-ask.ts'

const JPEG =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxAQEBUQEBIVEBUQFREVFRUVFRUVFRUVFRUWFhUVFRUYHSggGBolHRUVITEhJSsrLi4uFx8zODMtNygtLisBCgoKDg0OGhAQGi0fHyUtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAAEAAQMBIgACEQEDEQH/xAAbAAACAwEBAQAAAAAAAAAAAAADBAECBQYAB//EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAAEQEBAQEBAQEBAQEAAAAAAAAAAQIDEQQSITFBURMiYf/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AJrS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tP/2Q=='

const SECTIONS = {
  seen: '框入面見到一粒淺色圓形，右下方有一抹較深的影子。',
  understood: '呢個局部可以理解成寫生時對形狀同明暗的觀察。',
  evidence: '圓形右下的深色塊支持上面對光源方向的理解。',
}

function request(body: unknown, method = 'POST'): Request {
  return new Request('https://example.test/api/crop-ask', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body),
  })
}

describe('crop ask route', { concurrency: false }, () => {
  const previousKey = process.env.GEMINI_API_KEY

  afterEach(() => {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = previousKey
    setCropAskGeneratorForTests(null)
    setCropAskBackgroundFinderForTests(null)
  })

  it('stays unavailable when no model key is configured and does not invent a draft', async () => {
    delete process.env.GEMINI_API_KEY
    let generated = false
    setCropAskGeneratorForTests(async () => {
      generated = true
      return null
    })
    const res = await handleCropAsk(request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: '寫生、美感同設計思維' }))
    assert.equal(res.status, 503)
    assert.deepEqual(await res.json(), { ok: false, reason: 'unavailable' })
    assert.equal(generated, false)
  })

  it('rejects a response that includes a band or the wrong section names', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const generate: CropAskGenerator = async () => JSON.stringify({ ...SECTIONS, band: 'practice-secure' })
    setCropAskGeneratorForTests(generate)
    const banded = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: '寫生、美感同設計思維' }),
    )
    assert.equal(banded.status, 502)
    assert.deepEqual(await banded.json(), { ok: false, reason: 'failed' })

    setCropAskGeneratorForTests(async () =>
      JSON.stringify({ describe: SECTIONS.seen, analyze: SECTIONS.understood, interpret: SECTIONS.evidence, judge: SECTIONS.evidence }),
    )
    const feldman = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'en', unitTitle: 'Drawing and design' }),
    )
    assert.equal(feldman.status, 502)
  })

  it('returns the three sections only, for the attached region', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const seen: { system: string; user: string }[] = []
    const generate: CropAskGenerator = async (input) => {
      seen.push({ system: input.system, user: input.user })
      return JSON.stringify(SECTIONS)
    }
    setCropAskGeneratorForTests(generate)
    const res = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: '寫生、美感同設計思維' }),
    )
    assert.equal(res.status, 200)
    const body = (await res.json()) as Record<string, unknown>
    assert.equal(body.ok, true)
    assert.equal(body.seen, SECTIONS.seen)
    assert.equal(body.understood, SECTIONS.understood)
    assert.equal(body.evidence, SECTIONS.evidence)
    assert.equal(body.background, 'notFound')
    assert.equal(body.speculation, null)
    assert.equal('band' in body, false)
    assert.match(seen[0].system, /selected region only/)
    assert.match(seen[0].system, /Do not invent a title/)
    assert.match(seen[0].system, /reasonable estimate/)
    assert.equal(seen[0].system.includes('Do not guess.'), false)
    assert.match(seen[0].system, /寫生、美感同設計思維/)
    assert.equal(seen[0].system.includes('practice-secure'), false)
    assert.equal(seen[0].user.includes('only the cropped region'), true)
  })

  it('does not call the model for a missing region image', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    let generated = false
    setCropAskGeneratorForTests(async () => {
      generated = true
      return JSON.stringify(SECTIONS)
    })
    let looked = false
    setCropAskBackgroundFinderForTests(async () => {
      looked = true
      return { status: 'notFound' }
    })
    const res = await handleCropAsk(request({ mime: 'image/png', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: '寫生、美感同設計思維' }))
    assert.equal(res.status, 400)
    assert.equal(generated, false)
    assert.equal(looked, false)
    assert.deepEqual(await res.json(), { ok: false, reason: 'failed' })
  })

  it('checks the whole image first and still writes the cropped region', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const lookup: { mime?: string; base64?: string }[] = []
    setCropAskBackgroundFinderForTests(async (input) => {
      lookup.push(input)
      return {
        status: 'found',
        title: 'Starry Night',
        artist: 'Vincent van Gogh',
        background: 'Painted in 1889 at Saint-Rémy.',
        meaning: 'A swirling night sky over a quiet town.',
      }
    })
    let sectionImage = ''
    let system = ''
    setCropAskGeneratorForTests(async (input) => {
      sectionImage = input.base64
      system = input.system
      return JSON.stringify(SECTIONS)
    })
    const res = await handleCropAsk(
      request({
        mime: 'image/jpeg',
        imageBase64: JPEG,
        sourceImageBase64: 'AAAA',
        locale: 'zh-Hant',
        unitTitle: '寫生、美感同設計思維',
        studentId: 'S123456',
        studentName: '陳同學',
        school: '某中學',
      }),
    )
    assert.equal(res.status, 200)
    const body = (await res.json()) as Record<string, unknown>
    assert.equal(body.background, 'found')
    assert.equal(body.understood, SECTIONS.understood)
    assert.equal(body.speculation, null)
    assert.equal('studentId' in body, false)
    assert.equal('title' in body, false)
    assert.equal(lookup[0].base64, 'AAAA')
    assert.deepEqual(Object.keys(lookup[0]).sort(), ['base64', 'mime'])
    assert.equal(sectionImage, JPEG)
    assert.match(system, /Starry Night/)
    assert.match(system, /Do not replace this confirmed background/)
    assert.equal(system.includes('"speculation"'), false)
    assert.match(system, /selected region only/)
    assert.equal(system.includes('陳同學'), false)
    assert.equal(system.includes('S123456'), false)
    assert.equal(system.includes('某中學'), false)
  })

  it('keeps a pale miss when the work is not confirmed and still returns the crop note', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    setCropAskBackgroundFinderForTests(async () => ({ status: 'notFound', title: 'Starry Night' }) as { status: 'notFound' })
    let system = ''
    setCropAskGeneratorForTests(async (input) => {
      system = input.system
      return JSON.stringify(SECTIONS)
    })
    const missed = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'en', unitTitle: 'Drawing and design' }),
    )
    assert.equal(missed.status, 200)
    const missedBody = (await missed.json()) as Record<string, unknown>
    assert.equal(missedBody.background, 'notFound')
    assert.equal(missedBody.speculation, null)
    assert.equal(system.includes('Starry Night'), false)
    assert.match(system, /Do not invent a title/)
    assert.match(system, /reasonable estimate/)

    setCropAskBackgroundFinderForTests(async () => ({ status: 'failed' }))
    const failed = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: '寫生、美感同設計思維' }),
    )
    assert.equal(failed.status, 200)
    assert.equal(((await failed.json()) as { background: string }).background, 'failed')
  })

  it('returns a marked estimate only when the work is unconfirmed, and never replaces a confirmed background', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const estimate = 'The pale circle and the darker shadow beneath it may suggest a quiet enclosed subject, in line with this drawing unit.'
    setCropAskBackgroundFinderForTests(async () => ({ status: 'notFound' }))
    setCropAskGeneratorForTests(async () => JSON.stringify({ ...SECTIONS, speculation: estimate }))
    const missed = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'en', unitTitle: 'Drawing and design' }),
    )
    assert.equal(missed.status, 200)
    const missedBody = (await missed.json()) as Record<string, unknown>
    assert.equal(missedBody.background, 'notFound')
    assert.equal(missedBody.speculation, estimate)
    assert.equal(missedBody.understood, SECTIONS.understood)

    setCropAskGeneratorForTests(async () => JSON.stringify({ ...SECTIONS, speculation: '' }))
    const empty = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'en', unitTitle: 'Drawing and design' }),
    )
    assert.equal(empty.status, 200)
    assert.equal(((await empty.json()) as { speculation: unknown }).speculation, null)

    setCropAskGeneratorForTests(async () => JSON.stringify({ ...SECTIONS, speculation: 'The title is Starry Night.' }))
    const invented = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'en', unitTitle: 'Drawing and design' }),
    )
    assert.equal(invented.status, 200)
    const inventedBody = (await invented.json()) as Record<string, unknown>
    assert.equal(inventedBody.speculation, null)
    assert.equal(inventedBody.understood, SECTIONS.understood)

    setCropAskBackgroundFinderForTests(async () => ({ status: 'failed' }))
    setCropAskGeneratorForTests(async () => JSON.stringify({ ...SECTIONS, speculation: estimate }))
    const failed = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: '寫生、美感同設計思維' }),
    )
    assert.equal(failed.status, 200)
    const failedBody = (await failed.json()) as Record<string, unknown>
    assert.equal(failedBody.background, 'failed')
    assert.equal(failedBody.speculation, estimate)

    setCropAskBackgroundFinderForTests(async () => ({
      status: 'found',
      title: 'Starry Night',
      artist: 'Vincent van Gogh',
      background: 'Painted in 1889 at Saint-Rémy.',
      meaning: 'A swirling night sky over a quiet town.',
    }))
    setCropAskGeneratorForTests(async () => JSON.stringify({ ...SECTIONS, speculation: estimate }))
    const found = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'en', unitTitle: 'Drawing and design' }),
    )
    assert.equal(found.status, 200)
    const foundBody = (await found.json()) as Record<string, unknown>
    assert.equal(foundBody.background, 'found')
    assert.equal(foundBody.speculation, null)
    assert.equal(foundBody.understood, SECTIONS.understood)
    assert.equal(foundBody.understood === estimate, false)
  })

  it('accepts a draft that names a live unit title containing 起步, and still fails closed', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const f6Title = '中六視藝起步：視覺日記同作品集整理'
    const f5Title = '中五視藝起步：公開試結構同視覺日記'
    const f6 = {
      seen: '框入面見到一粒淺色圓形，右下方有一抹較深嘅影子。',
      understood: '呢個局部可以理解成對齊而家單元「中六視藝起步：視覺日記同作品集整理」，用視覺日記記錄形狀同明暗。',
      evidence: '圓形右下嘅深色塊同左邊轉折，支持上面對形狀同明暗嘅理解。',
    }
    let system = ''
    setCropAskGeneratorForTests(async (input) => {
      system = input.system
      return JSON.stringify(f6)
    })
    const form6 = await handleCropAsk(request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: f6Title }))
    assert.equal(form6.status, 200)
    const form6Body = (await form6.json()) as Record<string, unknown>
    assert.equal(form6Body.ok, true)
    assert.equal(form6Body.understood, f6.understood)
    assert.equal('band' in form6Body, false)
    assert.equal('score' in form6Body, false)
    assert.equal('grade' in form6Body, false)
    assert.match(system, /The student's current unit is: 中六視藝起步：視覺日記同作品集整理/)
    assert.match(system, /in light of the current unit/)

    setCropAskGeneratorForTests(async () =>
      JSON.stringify({
        ...f6,
        understood: '呢個局部對齊而家單元「中五視藝起步：公開試結構同視覺日記」，圓形同影子可以讀成視覺日記入面嘅觀察。',
      }),
    )
    const form5 = await handleCropAsk(request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: f5Title }))
    assert.equal(form5.status, 200)
    assert.equal(((await form5.json()) as { ok: boolean }).ok, true)

    setCropAskGeneratorForTests(async () =>
      JSON.stringify({
        ...f6,
        understood: '構圖穩固，色彩良好，技巧仍然發展中，圓形同影子仍然可以對齊寫生對形狀同明暗嘅觀察。',
      }),
    )
    const ordinary = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: f6Title }),
    )
    assert.equal(ordinary.status, 200)
    const ordinaryBody = (await ordinary.json()) as { understood: string }
    assert.match(ordinaryBody.understood, /構圖穩固/)
    assert.match(ordinaryBody.understood, /色彩良好/)
    assert.match(ordinaryBody.understood, /技巧仍然發展中/)

    setCropAskGeneratorForTests(async () =>
      JSON.stringify({ ...f6, understood: '呢個學生屬於起步，框入面只見到淺色圓形同影子。' }),
    )
    const assigned = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: f6Title }),
    )
    assert.equal(assigned.status, 502)
    assert.deepEqual(await assigned.json(), { ok: false, reason: 'failed' })

    setCropAskGeneratorForTests(async () => JSON.stringify({ ...f6, score: 4 }))
    const scored = await handleCropAsk(request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: f6Title }))
    assert.equal(scored.status, 502)
    assert.deepEqual(await scored.json(), { ok: false, reason: 'failed' })

    setCropAskGeneratorForTests(async () => JSON.stringify({ ...f6, grade: 'f6' }))
    const graded = await handleCropAsk(request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'en', unitTitle: 'Form 6 VA start: visual diary and portfolio organisation' }))
    assert.equal(graded.status, 502)

    const english = {
      seen: 'A pale circle sits in the selected region, with a darker shadow toward the lower right.',
      understood: 'This region can be read in light of Form 6 VA start: visual diary and portfolio organisation.',
      evidence: 'The darker block under the circle supports that reading of shape and light.',
    }
    setCropAskGeneratorForTests(async (input) => {
      system = input.system
      return JSON.stringify(english)
    })
    const en = await handleCropAsk(
      request({
        mime: 'image/jpeg',
        imageBase64: JPEG,
        locale: 'en',
        unitTitle: 'Form 6 VA start: visual diary and portfolio organisation',
      }),
    )
    assert.equal(en.status, 200)
    const enBody = (await en.json()) as Record<string, unknown>
    assert.equal(enBody.ok, true)
    assert.equal(enBody.understood, english.understood)
    assert.match(system, /Form 6 VA start: visual diary and portfolio organisation/)

    setCropAskGeneratorForTests(async () => '')
    const empty = await handleCropAsk(request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: f6Title }))
    assert.equal(empty.status, 502)
    assert.deepEqual(await empty.json(), { ok: false, reason: 'failed' })

    setCropAskGeneratorForTests(async () => 'not json at all')
    const unparsed = await handleCropAsk(
      request({ mime: 'image/jpeg', imageBase64: JPEG, locale: 'zh-Hant', unitTitle: f6Title }),
    )
    assert.equal(unparsed.status, 502)
    const unparsedBody = (await unparsed.json()) as Record<string, unknown>
    assert.deepEqual(unparsedBody, { ok: false, reason: 'failed' })
    assert.equal('seen' in unparsedBody, false)
    assert.equal('understood' in unparsedBody, false)
  })
})
