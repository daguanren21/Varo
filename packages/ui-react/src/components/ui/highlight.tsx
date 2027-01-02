// Generated from registry/components/highlight/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Text } from '@weapp-vite/react'
import { useMemo } from 'react'
import { cn } from '../../lib/cn'

export interface VHighlightProps {
  text: string
  keywords?: string | readonly string[]
  caseSensitive?: boolean
  className?: ClassValue
  highlightClassName?: ClassValue
  id?: string
  style?: MiniProgramHostProps['style']
  highlightStyle?: MiniProgramHostProps['style']
}

function literal(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function patternFor(keywords: string | readonly string[], length: number) {
  if (typeof keywords === 'string') { return keywords.length <= length && keywords.trim() ? literal(keywords) : '' }
  const terms = new Set<string>()
  for (const term of keywords) {
    if (term.length <= length && term.trim()) { terms.add(term) }
  }
  // Alternatives compete only at the same start. Sort the originals, not their escaped patterns.
  return [...terms].sort((a, b) => b.length - a.length).map(literal).join('|')
}

export function VHighlight({ text, keywords, caseSensitive, id, className, style, highlightClassName, highlightStyle }: VHighlightProps) {
  const content = useMemo(() => {
    if (!text || !keywords) { return text }
    const pattern = patternFor(keywords, text.length)
    if (!pattern) { return text }
    // Match the original string: changing case first can shift UTF-16 offsets.
    const matcher = new RegExp(pattern, caseSensitive ? 'gu' : 'giu')
    let match = matcher.exec(text)
    if (!match) { return text }
    const mark = cn('varo-highlight__mark', highlightClassName)
    const parts: ReactNode[] = []
    let cursor = 0
    while (match) {
      if (match.index > cursor) { parts.push(text.slice(cursor, match.index)) }
      parts.push(<Text key={match.index} className={mark} style={highlightStyle}>{match[0]}</Text>)
      cursor = matcher.lastIndex
      match = matcher.exec(text)
    }
    if (cursor < text.length) { parts.push(text.slice(cursor)) }
    return parts
  }, [text, keywords, caseSensitive, highlightClassName, highlightStyle])
  return <Text id={id} className={cn('varo-highlight', className)} style={style}>{content}</Text>
}
