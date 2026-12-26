import type { A2uiActionMessage, A2uiSession } from '@wevu/a2ui'
import type { A2uiSurfaceNode, A2uiSurfaceView } from './presentation'
import { createA2uiSession as createWevuSession } from '@wevu/a2ui'
import catalog from './catalog.json' with { type: 'json' }
import { toVaroNode } from './presentation.ts'

export type { A2uiInteraction, A2uiSurfaceNode, A2uiSurfaceView } from './presentation'
export type { A2uiActionMessage, A2uiSession } from '@wevu/a2ui'

export const A2UI_CATALOG_ID = catalog.catalogId

interface SessionListeners {
  onSurfaces: (views: A2uiSurfaceView[]) => void
  onAction: (message: A2uiActionMessage) => void | Promise<void>
}

function allowsAction(node: A2uiSurfaceNode, id: string): boolean {
  if (node.type === 'Button') { return node.id === id && !node.disabled }
  if (node.type === 'Card' && node.child) { return allowsAction(node.child, id) }
  return node.type === 'Column' && node.children.some(child => allowsAction(child, id))
}

export function createA2uiSession({ onSurfaces, onAction }: SessionListeners): A2uiSession {
  let views: A2uiSurfaceView[] | undefined = []
  const session = createWevuSession({
    catalog,
    onAction: message => onAction(message),
    onSurfaces(next) {
      views = next.flatMap(({ id, root }) => {
        const node = toVaroNode(root)
        return node ? [{ id, root: node }] : []
      })
      onSurfaces(views)
    },
  })

  return {
    receive(message) {
      if (!views) { return }
      // The renderer accepts one state transition, not the SDK's batch transport.
      if (Array.isArray(message) || (message !== null && typeof message === 'object' && Object.hasOwn(message, 'messages'))) {
        throw new TypeError('Expected one A2UI 1.0 surface state message.')
      }
      session.receive(message)
    },
    async interact(surfaceId, event) {
      if (event.type === 'action') {
        const surface = views?.find(view => view.id === surfaceId)
        if (!surface || !allowsAction(surface.root, event.nodeId)) { return }
      }
      await session.interact(surfaceId, event)
    },
    dispose() {
      views = undefined
      session.dispose()
    },
  }
}
