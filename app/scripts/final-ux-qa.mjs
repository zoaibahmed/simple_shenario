import { chromium, devices } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const site = 'http://localhost:3000/#'
const output = new URL('../../docs/implementation/final-ux/', import.meta.url)
const chapterSource = JSON.parse(await readFile(new URL('../src/data/brandChapters.json', import.meta.url), 'utf8'))
const product = '/product/lumiclear-target-serum'
const routes = [
  '/', '/shop', '/formulation', '/our-story', '/our-future', '/founders-letter', '/our-philosophy',
  '/skincare-stories', '/account/share', '/the-ritual', '/journal', '/journal/niacinamide', '/faq', '/contact',
  product, '/product/lumiclear-radiance-cream', '/account', '/checkout', '/forgot-password',
  '/reset-password', '/unsubscribe', '/shipping-delivery', '/returns-refunds', '/returns-policy',
  '/privacy-policy', '/cookie-policy', '/terms-conditions', '/order-tracking', '/missing',
]
const browser = await chromium.launch()
const errors = []
const screenshots = []
const main = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
const page = await main.newPage()
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
await mkdir(output, { recursive: true })

async function go(route) {
  await page.goto(site + route)
  await page.locator('h1').first().waitFor()
}
async function shot(name, locator) {
  const path = fileURLToPath(new URL(name + '.png', output))
  if (locator) await locator.screenshot({ path })
  else await page.screenshot({ path })
  screenshots.push(name)
}
async function audit(selector) {
  const report = await new AxeBuilder({ page }).include(selector)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  assert.deepEqual(report.violations.map(v => ({id:v.id, targets:v.nodes.map(n=>n.target)})), [], selector)
}
const menu = page.getByRole('dialog', { name: 'Menu', exact: true })
const trigger = page.getByRole('button', { name: 'Open menu', exact: true })

try {
  for (const route of routes) {
    await go(route)
    await trigger.click()
    await menu.getByRole('link', { name: 'Shop', exact: true }).waitFor()
    assert.equal(await menu.getByRole('link', { name: 'Formulation', exact: true }).isVisible(), true, route)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Open menu')
  }
  const widths = [1440, 1024, 768, 390, 375, 720]
  for (const width of widths) {
    await page.setViewportSize({ width, height: width >= 768 ? 768 : 640 })
    await go('/skincare-stories')
    await trigger.click()
    const scroller = menu.locator('.nav-menu-scroll')
    assert.equal(await scroller.evaluate(node => node.scrollTop), 0, width)
    assert.deepEqual((await menu.locator('.nav-menu-primary').allTextContents()).map(text => text.trim()), ['Shop','Formulation','Our House','The Ritual','The Journal','FAQ','Contact'])
    const house = menu.getByRole('button', { name: 'Our House' })
    await house.press('Enter')
    const group = menu.locator('.nav-house-chapters')
    assert.deepEqual(await group.getByRole('link').allTextContents(), ['Our Story','Our Philosophy','Our Future','Our Founder'])
    assert.equal(await scroller.evaluate(node => getComputedStyle(node).scrollbarWidth), 'none')
    assert.equal(await page.locator('main').evaluate(node => node.inert), true)
    const originalY = await page.evaluate(() => scrollY)
    await scroller.hover()
    await page.mouse.wheel(0, 1400)
    await page.waitForTimeout(120)
    assert.equal(await page.evaluate(() => scrollY), originalY)
    await menu.getByRole('combobox').focus()
    await page.keyboard.press('Tab')
    assert.equal(await menu.getByRole('link', { name: 'SHENERIO LONDON' }).evaluate(node => document.activeElement === node), true)
    await page.keyboard.press('Shift+Tab')
    assert.equal(await menu.getByRole('combobox').evaluate(node => document.activeElement === node), true)
    await page.keyboard.press('Escape')
    await trigger.click()
    assert.equal(await scroller.evaluate(node => node.scrollTop), 0)
    assert.equal(await house.getAttribute('aria-expanded'), 'false')
    if ([1440, 390].includes(width)) {
      await house.click()
      await shot('menu-after-' + width)
      await audit('.nav-menu-dialog')
    }
    await page.keyboard.press('Escape')

    for (const route of ['/', '/skincare-stories', '/account/share', '/formulation', product, '/our-story', '/our-future', '/founders-letter', '/checkout']) {
      await go(route)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, width + ' ' + route)
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const [label, route] of [['Our Story','/our-story'],['Our Philosophy','/our-philosophy'],['Our Future','/our-future'],['Our Founder','/founders-letter']]) {
    await trigger.click()
    await menu.getByRole('button', { name: 'Our House' }).click()
    await menu.getByRole('link', { name: label, exact: true }).click()
    await page.waitForURL('**/#' + route)
  }
  const config = await fetch('http://localhost:4000/api/v1/checkout/delivery-availability').then(r => r.json())
  assert.equal(config.currency, 'GBP')
  await trigger.click()
  for (const [code, name] of [['BD','Bangladesh'],['GB','the United Kingdom']]) {
    await menu.getByRole('combobox').selectOption(code)
    const text = config.destinations[code].length ? `Delivery to ${name}:` : `Delivery to ${name} is currently unavailable.`
    await menu.getByText(text, { exact: false }).waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('shenerio-country')), code)
  }
  await page.keyboard.press('Escape')
  for (const [key, data] of Object.entries(chapterSource)) {
    await go('/' + key)
    const paragraphs = await page.locator('.chapter-prose').allTextContents()
    const signOff = new Set(['With sincere gratitude,', 'The Founder', 'SHENERIO', 'Beyond Beauty. Beyond Expectations.'])
    if (key === 'founders-letter') {
      await page.getByRole('heading', { name: 'Our Founder', exact: true }).waitFor()
      assert.equal(await page.getByText(data.intro, { exact: true }).count(), 0)
      const opening = await page.locator('.founder-opening-copy').textContent()
      assert.equal(opening, data.sections[0].paragraphs[0])
      paragraphs[0] = opening + paragraphs[0]
    }
    data.sections.forEach((section, i) => section.paragraphs
      .filter(paragraph => key !== 'founders-letter' || !signOff.has(paragraph))
      .forEach(paragraph => assert.ok(paragraphs[i].toLowerCase().includes(paragraph.replace(/^(CONSIDERATION|INNOVATION|RESPONSIBILITY)\s+/, '').toLowerCase()), key)))
    if (key === 'our-future') await page.getByText('Both initiatives are long-term ambitions', { exact: false }).waitFor()
  }
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await go('/skincare-stories')
    await page.getByRole('heading', { name: 'A conversation, beginning.' }).waitFor()
    await shot('stories-after-' + width)
    await audit('.skincare-stories-page')
    await page.getByRole('link', { name: 'Share your story', exact: true }).click()
    await page.getByRole('link', { name: 'Sign in to share' }).waitFor()
    assert.equal(await page.getByRole('form', { name: 'Your story submission' }).count(), 0)
    await shot('share-after-' + width)
    await audit('.share-experience')
    await go('/')
    const ingredients = page.locator('.ingredient-editorial')
    await ingredients.getByText('Panthenol', {exact:true}).waitFor()
    assert.equal(await ingredients.getByRole('tab').count(), 0)
    assert.equal(await ingredients.locator('img').count(), 1)
    assert.doesNotMatch(await ingredients.innerText(), /approval|pending|LUMICLEAR/i)
    await page.setViewportSize({ width, height: 1900 })
    const offset = await ingredients.evaluate(element => {
      const top = element.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top - 135, behavior: 'instant' })
      return top
    })
    assert.ok(offset > 0)
    await page.waitForTimeout(150)
    const clip = await ingredients.boundingBox()
    assert.ok(clip && clip.y >= 0)
    await page.screenshot({ path: fileURLToPath(new URL('ingredients-after-' + width + '.png', output)), clip })
    screenshots.push('ingredients-after-' + width)
    await page.setViewportSize({ width, height: 900 })
    await audit('.ingredient-editorial')
    await page.getByRole('heading', { name: 'A Note on Our Formulations' }).waitFor()
    await page.getByRole('heading', { name: 'A closer connection.' }).waitFor()
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('shenerio:invitation', { detail: 'newsletter' })))
    const popup = page.getByRole('dialog', { name: 'Stay close to the House.' })
    await popup.waitFor()
    const box = await popup.boundingBox()
    assert.ok(box && box.width <= width)
    await page.keyboard.press('Escape')
    await popup.waitFor({ state: 'hidden' })
  }
  const touch = await browser.newContext({ ...devices['iPhone 13'], reducedMotion: 'reduce' })
  const mobile = await touch.newPage()
  await mobile.goto(site + '/')
  await mobile.getByRole('button', { name: 'Open menu' }).tap()
  await mobile.getByRole('button', { name: 'Our House' }).tap()
  await mobile.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Our Future', exact: true }).tap()
  await mobile.waitForURL('**/#/our-future')
  assert.deepEqual(errors, [])
  await writeFile(new URL('browser-results.json', output), JSON.stringify({
    menuRoutes: routes, widths, zoomReflowViewport: 720, touch: 'iPhone 13 emulation',
    responsiveRoutesPerWidth: 9, screenshots, deliveryConfiguration: config, errors
  }, null, 2))
  console.log(`PASS ${routes.length} menu routes, 54 responsive route checks, focus, scrolling, touch, country status, PDF chapters, guest stories, ingredients, newsletter and 8 axe scans.`)
} finally {
  await browser.close()
}
