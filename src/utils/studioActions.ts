export interface StudioActionHandlers {
  exportGlb: () => Promise<void>
  capturePhoto: () => void
}

let handlers: StudioActionHandlers | null = null

export function registerStudioActions(next: StudioActionHandlers | null): void {
  handlers = next
}

export function getStudioActions(): StudioActionHandlers | null {
  return handlers
}
