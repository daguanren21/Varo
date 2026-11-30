import type { A2uiNode } from '@wevu/a2ui'

interface NodeIdentity {
  readonly id: string
  readonly componentId: string
}

export type A2uiSurfaceNode = NodeIdentity & (
  | { readonly type: 'Column', readonly children: readonly A2uiSurfaceNode[], readonly style: string }
  | { readonly type: 'Card', readonly child: A2uiSurfaceNode | null }
  | { readonly type: 'Text', readonly text: string, readonly variant: 'body' | 'caption' }
  | {
    readonly type: 'TextField'
    readonly label: string
    readonly value: string
    readonly placeholder: string
    readonly inputType: 'text' | 'number' | 'password' | 'textarea'
    readonly readonly: boolean
  }
  | { readonly type: 'Button', readonly label: string, readonly variant: 'solid' | 'outline' | 'text', readonly disabled: boolean }
)

/* eslint-disable ts/consistent-type-definitions -- Keep the renderer's type aliases. */
export type A2uiSurfaceView = { id: string, root: A2uiSurfaceNode }
export type A2uiInteraction = { type: 'input', nodeId: string, value: string } | { type: 'action', nodeId: string }
/* eslint-enable ts/consistent-type-definitions */

type NativeNode = A2uiNode & { readonly writableBindings: readonly string[] }

function textOf(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function justifyContent(justify: unknown): string {
  switch (justify) {
    case 'spaceBetween': return 'space-between'
    case 'spaceAround': return 'space-around'
    case 'spaceEvenly': return 'space-evenly'
    case 'end': return 'flex-end'
    case 'center': return 'center'
    default: return 'flex-start'
  }
}

function columnStyle(align: unknown, justify: unknown, weight: unknown): string {
  const cross = align === 'start' ? 'flex-start' : align === 'end' ? 'flex-end' : align === 'center' ? 'center' : 'stretch'
  const grow = typeof weight === 'number' && Number.isFinite(weight) && weight >= 0 ? `flex-grow:${weight};` : ''
  return `align-items:${cross};justify-content:${justifyContent(justify)};${grow}`
}

export function toVaroNode(node: A2uiNode): A2uiSurfaceNode | null {
  const identity = { id: node.id, componentId: node.componentId }
  const { props } = node
  switch (node.type) {
    case 'Column':
      return {
        ...identity,
        type: 'Column',
        children: node.children.map(toVaroNode).filter(child => child !== null),
        style: columnStyle(props.align, props.justify, props.weight),
      }
    case 'Card':
      return { ...identity, type: 'Card', child: node.children[0] ? toVaroNode(node.children[0]) : null }
    case 'Text':
      return { ...identity, type: 'Text', text: textOf(props.text), variant: props.variant === 'caption' ? 'caption' : 'body' }
    case 'TextField': {
      const variant = props.variant
      return {
        ...identity,
        type: 'TextField',
        label: textOf(props.label),
        value: textOf(props.value),
        placeholder: textOf(props.placeholder),
        inputType: variant === 'number' ? 'number' : variant === 'obscured' ? 'password' : variant === 'longText' ? 'textarea' : 'text',
        readonly: !(node as NativeNode).writableBindings?.includes('value'),
      }
    }
    case 'Button': {
      const child = node.children[0]
      const label = child?.type === 'Text' ? textOf(child.props.text) : ''
      return {
        ...identity,
        type: 'Button',
        label,
        variant: props.variant === 'primary' ? 'solid' : props.variant === 'borderless' ? 'text' : 'outline',
        disabled: !label.trim() || !node.actions.includes('action'),
      }
    }
    default:
      return null
  }
}
