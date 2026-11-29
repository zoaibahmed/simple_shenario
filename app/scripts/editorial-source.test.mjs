import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'

async function load(name) {
  const source = await readFile(new URL(`../src/data/${name}.ts`, import.meta.url), 'utf8')
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
  return import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)
}
const { philosophyCopy } = await load('philosophy')
const { editorialFilms, canPublishEditorialFilm } = await load('editorialMedia')
const { ritualCopy, applicationSteps, routines } = await load('ritual')
const { journalCopy, journalArticles, isPublishedArticle, visibleArticles, accessibleArticle } = await load('journal')
test('Our House retains the four actual source principles and official narrative', () => {
  assert.equal(philosophyCopy.title, 'A CONTEMPORARY VISION OF SKINCARE.')
  assert.deepEqual(philosophyCopy.principles.map(item => item.title), ['Purposeful formulation', 'Inspired by innovation', 'Refined simplicity', 'A long-term vision'])
  assert.match(philosophyCopy.london, /founded in London/)
  assert.match(philosophyCopy.korea, /formulated and manufactured in South Korea/)
  assert.equal(philosophyCopy.closing, 'A modern expression of elevated skincare.')
  assert.doesNotMatch(JSON.stringify(philosophyCopy), /centuries|our laboratories|clinical results|%/i)
})
test('unfinished editorial films cannot be published or pass with approval alone', () => {
  for (const film of Object.values(editorialFilms)) {
    assert.equal(canPublishEditorialFilm(film), false)
    assert.equal(canPublishEditorialFilm({ ...film, approved: true }), false)
    assert.equal(canPublishEditorialFilm({ ...film, approved: true, src: '/fixture.mp4', rightsRecord: 'QA fixture only' }), true)
    assert.equal(canPublishEditorialFilm({ ...film, approved: true, src: '/fixture.mp4', rightsRecord: ' ' }), false)
  }
})
test('Ritual keeps the complete source sequence, sunscreen and optional makeup qualifications', () => {
  assert.equal(ritualCopy.title, 'A MORE CONSIDERED APPROACH TO EVERYDAY SKINCARE.')
  assert.deepEqual(routines[0].steps.map(step => step.title), ['Cleanse', 'Treat', 'Moisturise', 'Protect', 'Your makeup routine'])
  assert.deepEqual(routines[1].steps.map(step => step.title), ['Cleanse', 'Treat', 'Nourish'])
  assert.match(routines[0].steps[3].text, /broad-spectrum sunscreen/)
  assert.match(routines[0].steps[3].context, /not a SHENERIO product/)
  assert.equal(routines[0].steps[4].optional, true)
  assert.match(routines[0].steps[4].context, /awaits approval/)
  assert.deepEqual(applicationSteps.map(step => step.price), [26, 36])
  assert.doesNotMatch(JSON.stringify({ routines, applicationSteps }), /5%|bifida|drops|clinical|replenish overnight/i)
})
test('Journal preserves ten proposed subjects without inventing ten complete manuscripts', () => {
  assert.equal(journalCopy.proposedTitles.length, 10)
  assert.equal(journalArticles.length, 2)
  assert.equal(journalArticles[0].sections[0].paragraphs.length, 4)
  assert.ok(journalArticles.every(article => article.status === 'draft' && !article.complete))
  assert.ok(journalArticles.every(article => !('author' in article) && !('publishedAt' in article)))
  assert.equal(visibleArticles(false).length, 0)
  assert.equal(visibleArticles(true).length, 2)
  assert.equal(accessibleArticle('niacinamide', false), undefined)
  assert.equal(accessibleArticle('not-a-story', true), undefined)
})
test('Article publication requires full approval, a complete manuscript and a sign-off record', () => {
  const approved = { ...journalArticles[0], status: 'published', complete: true, approval: { manuscript: true, claims: true, imagery: true, record: 'QA approval fixture only' } }
  assert.equal(isPublishedArticle(approved), true)
  assert.equal(isPublishedArticle({ ...approved, complete: false }), false)
  assert.equal(isPublishedArticle({ ...approved, sections: [] }), false)
  for (const key of ['manuscript', 'claims', 'imagery']) assert.equal(isPublishedArticle({ ...approved, approval: { ...approved.approval, [key]: false } }), false)
  assert.equal(isPublishedArticle({ ...approved, approval: { ...approved.approval, record: ' ' } }), false)
})
