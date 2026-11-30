import type { A2uiNode, A2uiSurfaceView } from '@wevu/a2ui'
import type { Plugin } from 'vite'

export interface VaroA2uiOptions {
  catalogs: string[]
  subpackageRoot: string
  configFile: string | URL
  artifactsDir?: string
}

export interface VaroA2uiChunkGroup {
  name: string
  test: (id: string) => boolean
  priority: number
  minShareCount: number
  includeDependenciesRecursively: false
}

export interface VaroA2uiDefinition {
  plugin: Plugin
  plugins: Plugin[]
  chunkGroup: VaroA2uiChunkGroup
  artifactsDir: string
  manifest: string
  isRuntimeModule: (id: string) => boolean
}

export declare function defineVaroA2ui(options: VaroA2uiOptions): Promise<VaroA2uiDefinition>
export declare const varoA2ui: typeof defineVaroA2ui

export interface VaroA2uiNodeCapabilities {
  readonly writableBindings: readonly string[]
}

export interface VaroA2uiNode extends A2uiNode, VaroA2uiNodeCapabilities {
  readonly children: readonly VaroA2uiNode[]
}

export interface VaroA2uiSurfaceView extends A2uiSurfaceView {
  readonly root: VaroA2uiNode
}
