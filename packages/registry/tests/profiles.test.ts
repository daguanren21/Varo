import type { RegistryTarget } from '../src'
import { describe, expect, it } from 'vitest'
import { getRegistryProfile, isRegistryTarget, registryProfiles, validateRegistryItem } from '../src'

describe('registry deployment profiles', () => {
  it('resolves canonical compiler and host combinations without mutable overrides', () => {
    const expected = [
      { id: 'h5', renderer: 'h5', compilerPlatform: null, host: 'browser', maturity: 'stable' },
      { id: 'weapp', renderer: 'weapp', compilerPlatform: 'weapp', host: 'miniprogram', maturity: 'stable' },
      { id: 'alipay', renderer: 'weapp', compilerPlatform: 'alipay', host: 'miniprogram', maturity: 'experimental' },
      { id: 'tt', renderer: 'weapp', compilerPlatform: 'tt', host: 'miniprogram', maturity: 'experimental' },
      { id: 'xhs', renderer: 'weapp', compilerPlatform: 'xhs', host: 'miniprogram', maturity: 'experimental' },
      { id: 'donut-android', renderer: 'weapp', compilerPlatform: 'weapp', host: 'donut', os: 'android', maturity: 'experimental' },
      { id: 'donut-ios', renderer: 'weapp', compilerPlatform: 'weapp', host: 'donut', os: 'ios', maturity: 'experimental' },
      { id: 'donut-ohos', renderer: 'weapp', compilerPlatform: 'weapp', host: 'donut', os: 'ohos', maturity: 'experimental' },
      { id: 'weapp-react', renderer: 'weapp', compilerPlatform: 'weapp', host: 'miniprogram', variant: 'react', maturity: 'experimental' },
    ]
    expect(Object.values(registryProfiles)).toEqual(expected)
    for (const entry of expected) {
      expect(isRegistryTarget(entry.id)).toBe(true)
      const profile = getRegistryProfile(entry.id as RegistryTarget)
      expect(Reflect.set(profile, 'compilerPlatform', 'invalid')).toBe(false)
      expect(Reflect.set(registryProfiles, entry.id, { renderer: 'invalid' })).toBe(false)
      expect(getRegistryProfile(entry.id as RegistryTarget)).toEqual(entry)
    }
    expect(Reflect.set(registryProfiles, 'native', { renderer: 'weapp' })).toBe(false)
    expect(isRegistryTarget('native')).toBe(false)
  })

  it.each(['native', 'weapp-vite', 'ALIPAY', 'toString', 'constructor', '', null, undefined, 42])('never resolves unknown target %j through a fallback', (value) => {
    expect(isRegistryTarget(value)).toBe(false)
    expect(() => getRegistryProfile(value as RegistryTarget)).toThrow(/Unsupported registry target/)
  })
})

describe('React source variants', () => {
  const file = { target: 'weapp', from: 'registry/components/entry/react.tsx', to: 'src/entry.tsx' }
  const react = { files: [file], registryDependencies: [] }
  const item = {
    name: 'entry',
    title: 'Entry',
    description: 'Entry component',
    type: 'component',
    docs: '/components/entry',
    targets: ['weapp', 'h5'],
    files: [
      { target: 'weapp', from: 'registry/components/entry/native.vue', to: 'src/entry.vue' },
      { target: 'h5', from: 'registry/components/entry/browser.ts', to: 'src/entry.ts' },
    ],
    registryDependencies: [],
    platforms: ['weapp-react'],
    variants: { react },
  }

  it('requires the selected source plan to own the renderer, not an unrelated default implementation', () => {
    const h5Only = { ...item, targets: ['h5'], files: item.files.filter(entry => entry.target === 'h5') }
    expect(validateRegistryItem(h5Only)).toEqual([])
    expect(validateRegistryItem({ ...h5Only, platforms: ['weapp-react', 'alipay'] })).toContain(
      'platform renderer is not declared by item: alipay',
    )
    expect(validateRegistryItem({ ...h5Only, variants: undefined })).toContain('platform weapp-react requires variants.react')
    expect(validateRegistryItem({ ...h5Only, variants: { react: { ...react, files: h5Only.files } } }))
      .toContainEqual(expect.stringContaining('file target must be weapp'))
  })

  it('admits a variant-only utility without creating a default Wevu plan', () => {
    const helper = { ...item, type: 'util', targets: [], files: [] }
    expect(validateRegistryItem(helper)).toEqual([])
    expect(validateRegistryItem({ ...helper, platforms: [] })).toContain('targets must not be empty')
    expect(validateRegistryItem({ ...helper, variants: {} })).toContain('platform weapp-react requires variants.react')
    expect(validateRegistryItem({ ...helper, variants: { react: { ...react, files: [] } } })).toContain('variants.react: files must not be empty')
    expect(validateRegistryItem({ ...helper, files: [file] })).toContain('file target is not declared by item: weapp')
    expect(validateRegistryItem({ ...helper, type: 'block' })).toContain('targets must not be empty')
  })

  it('admits named TSX components only on their exact React profile without default files', () => {
    const component = { ...item, exportName: 'VEntry', targets: [], files: [] }
    expect(validateRegistryItem(component)).toEqual([])
    expect(validateRegistryItem({ ...component, exportName: undefined })).toContain('React-only components require exportName')
    expect(validateRegistryItem({ ...component, variants: undefined })).toContain('platform weapp-react requires variants.react')
    expect(validateRegistryItem({ ...component, platforms: [] })).toContain('targets must not be empty')
    expect(validateRegistryItem({ ...component, platforms: ['weapp-react', 'alipay'] })).toContain('platform renderer is not declared by item: alipay')
    expect(validateRegistryItem({ ...component, files: [file] })).toContain('file target is not declared by item: weapp')
    expect(validateRegistryItem({
      ...component,
      variants: { react: { ...react, files: [{ ...file, to: 'src/entry.css' }] } },
    })).toContain('React-only components require a TSX entry in variants.react.files')
  })

  it('admits named React hooks without a native renderer or a CSS-only entry', () => {
    const hook = {
      ...item,
      type: 'hook',
      exportName: 'useEntry',
      targets: [],
      files: [],
      variants: { react: { ...react, files: [{ target: 'weapp', from: 'registry/hooks/entry/react.ts', to: 'src/hooks/use-entry.ts' }] } },
    }
    expect(validateRegistryItem(hook)).toEqual([])
    expect(validateRegistryItem({ ...hook, exportName: undefined })).toContain('React-only hooks require exportName')
    expect(validateRegistryItem({ ...hook, platforms: ['weapp-react', 'tt'] })).toContain('platform renderer is not declared by item: tt')
    expect(validateRegistryItem({ ...hook, variants: { react: { ...react, files: [{ ...file, to: 'src/entry.css' }] } } }))
      .toContain('React-only hooks require a TS entry in variants.react.files')
  })

  it('requires explicit admission in both directions', () => {
    expect(validateRegistryItem({ ...item, platforms: ['alipay'] })).toContain('variants.react requires platform weapp-react')
    expect(validateRegistryItem({ ...item, variants: {} })).toContain('platform weapp-react requires variants.react')
  })

  it.each([
    { variants: null, error: 'variants must be an object' },
    { variants: { react, native: react }, error: 'unsupported variant: native' },
    { variants: { react: [] }, error: 'variants.react must be an object' },
    { variants: { react: { ...react, targetDependencies: {} } }, error: 'unsupported variants.react field: targetDependencies' },
    { variants: { react: { files: [file] } }, error: 'registryDependencies must be an array' },
    { variants: { react: { ...react, dependencies: [''] } }, error: 'dependencies must be an array' },
    { variants: { react: { ...react, devDependencies: 'vite' } }, error: 'devDependencies must be an array' },
    { variants: { react: { ...react, files: [] } }, error: 'files must not be empty' },
    { variants: { react: { ...react, files: [{ ...file, target: 'h5' }] } }, error: 'file target must be weapp: h5' },
    { variants: { react: { ...react, files: [{ ...file, from: 'registry/../outside.tsx' }] } }, error: 'file.from must stay within registry/' },
    { variants: { react: { ...react, files: [{ ...file, to: 'src/aux.tsx' }] } }, error: 'file.to must use portable path segments' },
  ])('rejects invalid replacement plans: $error', ({ variants, error }) => {
    expect(validateRegistryItem({ ...item, variants })).toContainEqual(expect.stringContaining(error))
  })
})
