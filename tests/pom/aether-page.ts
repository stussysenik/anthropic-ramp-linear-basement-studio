import { expect, type Locator, type Page } from '@playwright/test'

export class AetherPage {
  readonly page: Page
  readonly canvasLayer: Locator
  readonly canvasWorld: Locator
  readonly captureTitle: Locator
  readonly captureBody: Locator
  readonly createTextNoteButton: Locator
  readonly importFilesInput: Locator
  readonly clusterBoardButton: Locator
  readonly clusterSummary: Locator
  readonly selectedNoteTitle: Locator
  readonly selectedNoteBody: Locator
  readonly openLocalSearchButton: Locator
  readonly commandCenter: Locator
  readonly commandSearch: Locator

  constructor(page: Page) {
    this.page = page
    this.canvasLayer = page.getByTestId('canvas-layer')
    this.canvasWorld = page.getByTestId('canvas-world')
    this.captureTitle = page.getByLabel('Capture title')
    this.captureBody = page.getByLabel('Capture body')
    this.createTextNoteButton = page.getByRole('button', {
      name: /create text note/i,
    })
    this.importFilesInput = page.getByLabel('Import files input')
    this.clusterBoardButton = page.getByRole('button', {
      name: /cluster board/i,
    })
    this.clusterSummary = page.getByTestId('cluster-summary')
    this.selectedNoteTitle = page.getByTestId('selected-note-title')
    this.selectedNoteBody = page.getByTestId('selected-note-body')
    this.openLocalSearchButton = page.getByRole('button', {
      name: /search notes/i,
    })
    this.commandCenter = page.getByTestId('command-center')
    this.commandSearch = page.getByRole('combobox', {
      name: /command center/i,
    })
  }

  async goto() {
    await this.page.goto('/')
    await expect(
      this.page.getByRole('heading', { name: 'Aether' }),
    ).toBeVisible()
    await expect(this.canvasLayer).toBeVisible()
  }

  async createTextNote(title: string, body: string) {
    await this.captureTitle.fill(title)
    await this.captureBody.fill(body)
    await this.createTextNoteButton.click()
  }

  async openCommandCenter() {
    await this.openLocalSearchButton.click()
    await expect(this.commandCenter).toBeVisible()
  }

  async selectAiMode(mode: 'local' | 'hybrid' | 'cloud') {
    await this.page
      .getByRole('button', { name: new RegExp(`^${mode}$`, 'i') })
      .click()
  }

  async importTextFixture(path: string) {
    await this.importFilesInput.setInputFiles(path)
  }

  async noteCard(title: string) {
    return this.page.getByRole('button', { name: new RegExp(title, 'i') })
  }
}
