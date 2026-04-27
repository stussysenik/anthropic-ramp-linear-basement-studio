import { expect, test } from '@playwright/test'
import { AetherPage } from './pom/aether-page'

test.describe('Aether rapid interactions', () => {
  test('creates and focuses a text note from the capture dock', async ({
    page,
  }) => {
    const aether = new AetherPage(page)
    await aether.goto()

    await aether.createTextNote(
      'Rapid Note',
      'A fast interaction note for spec-driven testing.',
    )

    await expect(await aether.noteCard('Rapid Note')).toBeVisible()
    await expect(aether.selectedNoteTitle).toHaveValue('Rapid Note')
    await expect(aether.selectedNoteBody).toHaveValue(
      /fast interaction note for spec-driven testing/i,
    )
  })

  test('searches local notes through the command center', async ({ page }) => {
    const aether = new AetherPage(page)
    await aether.goto()

    await aether.createTextNote(
      'Query Beacon',
      'Search should find this note in local pglite storage.',
    )
    await aether.openCommandCenter()
    await aether.commandSearch.fill('Query Beacon')
    await page.getByRole('option', { name: /query beacon/i }).click()

    await expect(aether.commandCenter).toBeHidden()
    await expect(aether.selectedNoteTitle).toHaveValue('Query Beacon')
  })

  test('imports a text file and clusters locally', async ({ page }) => {
    const aether = new AetherPage(page)
    await aether.goto()

    await aether.importTextFixture('tests/fixtures/rapid-note.txt')
    await expect(await aether.noteCard('rapid-note')).toBeVisible()

    await aether.selectAiMode('local')
    await expect(aether.clusterSummary).toContainText(
      /local embeddings stay on-device/i,
    )
    await aether.clusterBoardButton.click()
    await expect(aether.clusterSummary).toContainText(/local cluster via/i, {
      timeout: 30_000,
    })
  })

  test('creates a scratch note from a rapid canvas double click', async ({
    page,
  }) => {
    const aether = new AetherPage(page)
    await aether.goto()

    const box = await aether.canvasLayer.boundingBox()
    if (!box) {
      throw new Error('Canvas bounding box unavailable')
    }

    await aether.canvasLayer.dblclick({
      position: { x: 160, y: box.height - 140 },
    })

    await expect(await aether.noteCard('Scratch note')).toBeVisible()
    await expect(aether.selectedNoteTitle).toHaveValue('Scratch note')
  })
})
