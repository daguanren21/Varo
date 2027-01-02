// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VHighlightProps } from '../src'
import { describe, expect, it } from 'vitest'
import { VHighlight } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function checkHosts(node: SerializedHostNode, depth = 0) {
  expect(depth).toBeLessThanOrEqual(2)
  expect(['text', '#text']).toContain(node.nn)
  node.cn?.forEach(child => checkHosts(child, depth + 1))
}

function expectMatches(root: SerializedHostNode, source: string, matches: string[]) {
  const marks = root.cn?.filter(node => node.cl?.split(' ').includes('varo-highlight__mark')) ?? []
  expect(text(root)).toBe(source)
  expect(marks.map(text)).toEqual(matches)
  return marks
}

describe('WeChat React highlight', () => {
  it('keeps markup, entities and mixed whitespace as plain text and matches regex syntax literally', () => {
    const source = '  出行\t<b>C++</b> &amp; [1].*?\na|b \\d+ 42。  '
    const keywords = ['C++', '[1]', '.*?', 'a|b', '\\d+'] as const
    const page = mount(<VHighlight text={source} keywords={keywords} />)
    const [root] = page.nodes()
    checkHosts(root)
    expectMatches(root, source, ['C++', '[1]', '.*?', 'a|b', '\\d+'])
  })

  it('takes the longest match at the earliest position, then resumes at its end regardless of keyword order', () => {
    const source = 'aBcdeABCbc'
    const keywords = ['a', 'ab', 'abc', 'bcde', 'bc', 'abc', 'ABC']
    const page = mount(<VHighlight text={source} keywords={keywords} />)
    expectMatches(page.nodes()[0], source, ['aBc', 'ABC', 'bc'])
    page.root.render(<VHighlight text={source} keywords={[...keywords].reverse()} />)
    expectMatches(page.nodes()[0], source, ['aBc', 'ABC', 'bc'])
  })

  it('ignores empty and blank keywords without trimming significant spaces', () => {
    const source = 'Tea: Tea \t tea \nTEA'
    const page = mount(<VHighlight text={source} keywords={['', ' ', '\t', '\n', ' Tea ']} />)
    expectMatches(page.nodes()[0], source, [' Tea ', ' tea '])
    page.root.render(<VHighlight text={source} keywords=" " />)
    expectMatches(page.nodes()[0], source, [])
  })

  it('uses Unicode simple case folding without expanding the source or shifting later matches', () => {
    const source = 'İIıi ςΣσ ßss K 𐐀𐐨'
    const keywords = ['i', 'σ', 'ss', 'k', '𐐨'] as const
    const page = mount(<VHighlight text={source} keywords={keywords} />)
    expectMatches(page.nodes()[0], source, ['I', 'i', 'ς', 'Σ', 'σ', 'ss', 'K', '𐐀', '𐐨'])
    page.root.render(<VHighlight text={source} keywords={keywords} caseSensitive />)
    expectMatches(page.nodes()[0], source, ['i', 'σ', 'ss', '𐐨'])
  })

  it.each([false, true])('never starts or ends a match inside a surrogate pair (caseSensitive: %s)', (caseSensitive) => {
    const source = 'a𐐀b𐐨!'
    const keywords = ['a\uD801', '\uDC00b', '\uD801', '\uDC28', '!']
    const page = mount(<VHighlight text={source} keywords={keywords} caseSensitive={caseSensitive} />)
    expectMatches(page.nodes()[0], source, ['!'])
  })

  it('updates the text and keyword independently and removes stale marks when either is cleared', () => {
    const page = mount(<VHighlight text="雨伞和背包" keywords="雨伞" />)
    expectMatches(page.nodes()[0], '雨伞和背包', ['雨伞'])
    page.root.render(<VHighlight text="雨伞和背包" keywords="背包" />)
    expectMatches(page.nodes()[0], '雨伞和背包', ['背包'])
    page.root.render(<VHighlight text="" keywords="背包" />)
    expectMatches(page.nodes()[0], '', [])
    page.root.render(<VHighlight text="背包背包" keywords="背包" />)
    expectMatches(page.nodes()[0], '背包背包', ['背包', '背包'])
    page.root.render(<VHighlight text="背包背包" />)
    expectMatches(page.nodes()[0], '背包背包', [])
  })

  it('applies separate caller classes and styles to the native text root and every marked text', () => {
    const props: VHighlightProps = {
      text: 'Tea / TEA',
      keywords: 'tea',
      id: 'label',
      className: ['product', { featured: true }],
      style: 'color:blue',
      highlightClassName: ['match', { selected: true }],
      highlightStyle: { color: 'red' },
    }
    const page = mount(<VHighlight {...props} />)
    const [root] = page.nodes()
    expect(root.nn).toBe('text')
    expect(root.p?.id).toBe('label')
    expect(root.cl?.split(' ')).toEqual(expect.arrayContaining(['varo-highlight', 'product', 'featured']))
    expect(root.cl).not.toContain('match')
    expect(root.st).toContain('color:blue')
    const marks = expectMatches(root, props.text, ['Tea', 'TEA'])
    for (const mark of marks) {
      expect(mark.nn).toBe('text')
      expect(mark.cl?.split(' ')).toEqual(expect.arrayContaining(['match', 'selected']))
      expect(mark.cl).not.toContain('product')
      expect(mark.st).toContain('color:red')
    }
  })
})
