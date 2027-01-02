export type RegistryRenderer = 'h5' | 'weapp'

export const registryProfiles = Object.freeze({
  'h5': Object.freeze({
    id: 'h5',
    renderer: 'h5',
    compilerPlatform: null,
    host: 'browser',
    maturity: 'stable',
  } as const),
  'weapp': Object.freeze({
    id: 'weapp',
    renderer: 'weapp',
    compilerPlatform: 'weapp',
    host: 'miniprogram',
    maturity: 'stable',
  } as const),
  'alipay': Object.freeze({
    id: 'alipay',
    renderer: 'weapp',
    compilerPlatform: 'alipay',
    host: 'miniprogram',
    maturity: 'experimental',
  } as const),
  'tt': Object.freeze({
    id: 'tt',
    renderer: 'weapp',
    compilerPlatform: 'tt',
    host: 'miniprogram',
    maturity: 'experimental',
  } as const),
  'xhs': Object.freeze({
    id: 'xhs',
    renderer: 'weapp',
    compilerPlatform: 'xhs',
    host: 'miniprogram',
    maturity: 'experimental',
  } as const),
  'donut-android': Object.freeze({
    id: 'donut-android',
    renderer: 'weapp',
    compilerPlatform: 'weapp',
    host: 'donut',
    os: 'android',
    maturity: 'experimental',
  } as const),
  'donut-ios': Object.freeze({
    id: 'donut-ios',
    renderer: 'weapp',
    compilerPlatform: 'weapp',
    host: 'donut',
    os: 'ios',
    maturity: 'experimental',
  } as const),
  'donut-ohos': Object.freeze({
    id: 'donut-ohos',
    renderer: 'weapp',
    compilerPlatform: 'weapp',
    host: 'donut',
    os: 'ohos',
    maturity: 'experimental',
  } as const),
  'weapp-react': Object.freeze({
    id: 'weapp-react',
    renderer: 'weapp',
    compilerPlatform: 'weapp',
    host: 'miniprogram',
    variant: 'react',
    maturity: 'experimental',
  } as const),
})

export type RegistryTarget = keyof typeof registryProfiles

export function isRegistryTarget(value: unknown): value is RegistryTarget {
  return typeof value === 'string' && Object.hasOwn(registryProfiles, value)
}

export function getRegistryProfile<T extends RegistryTarget>(target: T): typeof registryProfiles[T] {
  if (!isRegistryTarget(target)) {
    throw new Error(`Unsupported registry target: ${formatValue(target)}`)
  }
  return registryProfiles[target]
}
export type RegistryItemType = 'component' | 'block' | 'hook' | 'util' | 'theme' | 'template'

export interface RegistryFile {
  target: RegistryRenderer
  from: string
  to: string
}

export interface RegistrySourcePlan {
  dependencies?: string[]
  devDependencies?: string[]
  files: RegistryFile[]
  registryDependencies: string[]
}

export interface RegistryItem extends RegistrySourcePlan {
  description: string
  docs: string
  exportName?: string
  name: string
  platforms?: RegistryTarget[]
  targetDependencies?: Partial<Record<RegistryRenderer, string[]>>
  targetDevDependencies?: Partial<Record<RegistryRenderer, string[]>>
  targetRegistryDependencies?: Partial<Record<RegistryRenderer, string[]>>
  targets: RegistryRenderer[]
  title: string
  type: RegistryItemType
  /** Each variant replaces the entire file and dependency plan, including renderer-specific dependencies. */
  variants?: {
    react?: RegistrySourcePlan
  }
}

/** A complete variant admits its own sources, not the default renderer's implementation. */
export function getRegistrySourcePlan(item: RegistryItem, target: RegistryTarget): RegistrySourcePlan | undefined {
  const profile = getRegistryProfile(target)
  if (target !== profile.renderer && !item.platforms?.includes(target)) { return }
  if ('variant' in profile) { return item.variants?.[profile.variant] }
  return item.targets.includes(profile.renderer) ? item : undefined
}

export const baseKitPhase1 = [
  'avatar',
  'badge',
  'button',
  'card',
  'checkbox',
  'empty',
  'icon',
  'image',
  'input',
  'input-number',
  'loading',
  'progress',
  'select',
  'switch',
  'tag',
] as const

export const componentCatalogV01 = [
  'action-sheet',
  'avatar',
  'badge',
  'breadcrumb',
  'button',
  'calendar',
  'card',
  'cascader',
  'cell',
  'checkbox',
  'collapse',
  'date-field',
  'date-picker',
  'dialog',
  'divider',
  'drawer',
  'empty',
  'elevator',
  'file-type',
  'fixed-nav',
  'form',
  'grid',
  'icon',
  'image',
  'indicator',
  'input',
  'input-number',
  'input-otp',
  'layout',
  'list',
  'loading',
  'menu',
  'navbar',
  'notice-bar',
  'number-keyboard',
  'overlay',
  'pagination',
  'picker',
  'popover',
  'popup',
  'progress',
  'pull-refresh',
  'radio',
  'range',
  'rate',
  'safe-area',
  'searchbar',
  'select',
  'short-password',
  'side-navbar',
  'signature',
  'skeleton',
  'space',
  'steps',
  'sticky',
  'switch',
  'swipe-cell',
  'tabbar',
  'tabs',
  'tag',
  'textarea',
  'time-field',
  'toast',
  'uploader',
  'watermark',
] as const

export const weappComponentCatalogV01 = [
  'action-sheet',
  'avatar',
  'badge',
  'breadcrumb',
  'button',
  'card',
  'cell',
  'checkbox',
  'collapse',
  'date-field',
  'dialog',
  'divider',
  'drawer',
  'empty',
  'file-type',
  'fixed-nav',
  'form',
  'grid',
  'icon',
  'image',
  'indicator',
  'input',
  'input-number',
  'input-otp',
  'layout',
  'list',
  'loading',
  'menu',
  'navbar',
  'notice-bar',
  'overlay',
  'pagination',
  'picker',
  'popover',
  'popup',
  'progress',
  'pull-refresh',
  'radio',
  'rate',
  'safe-area',
  'searchbar',
  'select',
  'signature',
  'skeleton',
  'space',
  'steps',
  'sticky',
  'swipe-cell',
  'switch',
  'tabbar',
  'tabs',
  'tag',
  'textarea',
  'time-field',
  'toast',
  'watermark',
] as const

const allowedRenderers: readonly RegistryRenderer[] = ['h5', 'weapp']
const sourcePlanFields = ['files', 'registryDependencies', 'dependencies', 'devDependencies']
const allowedTypes: readonly RegistryItemType[] = ['component', 'block', 'hook', 'util', 'theme', 'template']

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function formatValue(value: unknown): string {
  if (
    value === undefined
    || value === null
    || typeof value === 'string'
    || typeof value === 'number'
    || typeof value === 'boolean'
    || typeof value === 'bigint'
  ) {
    return String(value)
  }

  return typeof value
}

function isSafeRegistryPath(value: string, root: 'registry' | 'src'): boolean {
  if (!value.startsWith(`${root}/`) || value.includes('\\') || value.includes('\0')) {
    return false
  }

  return value
    .slice(root.length + 1)
    .split('/')
    .every(segment => segment !== '' && segment !== '.' && segment !== '..')
}

function hasWindowsInvalidPathCharacter(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0)
    if (code <= 0x1F || '<>:"|?*'.includes(character)) {
      return true
    }
  }
  return false
}

const windowsReservedPathNamePattern = /^(?:aux|com[1-9¹²³]|con|conin\$|conout\$|lpt[1-9¹²³]|nul|prn)$/i

function hasPortablePathSegments(value: string): boolean {
  return value.split('/').every((segment) => {
    if (
      segment.endsWith('.')
      || segment.endsWith(' ')
      || hasWindowsInvalidPathCharacter(segment)
    ) {
      return false
    }

    const extensionIndex = segment.indexOf('.')
    const basename = extensionIndex === -1 ? segment : segment.slice(0, extensionIndex)
    return !windowsReservedPathNamePattern.test(basename)
  })
}

function validateObject(value: unknown, label: string, errors: string[]) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    errors.push(`${label} must be an object`)
    return
  }
  return value as Record<string, unknown>
}

function validateDependencyArray(
  value: unknown,
  field: 'dependencies' | 'devDependencies' | 'registryDependencies',
  errors: string[],
  required: boolean,
) {
  if (value === undefined && !required) { return }

  if (!Array.isArray(value) || value.some(dependency => !isNonEmptyString(dependency))) {
    errors.push(`${field} must be an array of package names`)
  }
}

export function validateRegistryItem(input: unknown): string[] {
  const errors: string[] = []
  const registryItem = validateObject(input, 'registry item', errors)
  if (!registryItem) { return errors }

  for (const field of ['name', 'title', 'description'] as const) {
    if (!isNonEmptyString(registryItem[field])) {
      errors.push(`${field} must be a non-empty string`)
    }
  }

  if (!allowedTypes.includes(registryItem.type as RegistryItemType)) {
    errors.push(`unsupported type: ${formatValue(registryItem.type)}`)
  }

  if (typeof registryItem.docs !== 'string' || !registryItem.docs.startsWith('/')) {
    errors.push('docs must be an absolute docs route')
  }

  if (registryItem.exportName !== undefined && !isNonEmptyString(registryItem.exportName)) {
    errors.push('exportName must be a non-empty string')
  }

  const targets = registryItem.targets
  const platforms = registryItem.platforms
  // Never advertise a Wevu target to admit an independent React source plan.
  const variantOnly = (registryItem.type === 'util' || registryItem.type === 'component' || registryItem.type === 'hook')
    && Array.isArray(targets) && targets.length === 0
    && Array.isArray(platforms) && platforms.includes(registryProfiles['weapp-react'].id)
  if (!Array.isArray(targets)) {
    errors.push('targets must be an array')
  }
  else {
    if (!targets.length && !variantOnly) { errors.push('targets must not be empty') }

    targets.forEach((target) => {
      if (!allowedRenderers.includes(target as RegistryRenderer)) {
        errors.push(`unsupported target: ${formatValue(target)}`)
      }
    })
  }

  if (platforms !== undefined) {
    if (!Array.isArray(platforms)) {
      errors.push('platforms must be an array')
    }
    else {
      for (const platform of platforms) {
        if (!isRegistryTarget(platform)) {
          errors.push(`unsupported platform: ${formatValue(platform)}`)
        }
        else if (Array.isArray(targets)) {
          const profile = getRegistryProfile(platform)
          if (!('variant' in profile) && !targets.includes(profile.renderer)) {
            errors.push(`platform renderer is not declared by item: ${platform}`)
          }
        }
      }
    }
  }

  validateSourcePlan(registryItem, Array.isArray(targets) ? targets : undefined, errors, variantOnly)
  const entry = variantOnly && (registryItem.type === 'component' || registryItem.type === 'hook') ? registryItem.type : undefined
  if (entry && !isNonEmptyString(registryItem.exportName)) {
    errors.push(`React-only ${entry}s require exportName`)
  }
  validateVariants(registryItem.variants, platforms, errors, entry)

  for (const field of ['targetDependencies', 'targetDevDependencies', 'targetRegistryDependencies'] as const) {
    if (registryItem[field] === undefined) { continue }
    const targetDependencies = validateObject(registryItem[field], field, errors)
    if (!targetDependencies) { continue }

    Object.entries(targetDependencies).forEach(([target, dependencies]) => {
      if (!allowedRenderers.includes(target as RegistryRenderer)) {
        errors.push(`unsupported ${field} target: ${target}`)
      }
      if (!Array.isArray(dependencies) || dependencies.some(dependency => !isNonEmptyString(dependency))) {
        errors.push(`${field}.${target} must be an array of package names`)
      }
    })
  }

  return errors
}

function validateVariants(input: unknown, platforms: unknown, errors: string[], entry: 'component' | 'hook' | undefined) {
  const { id, variant, renderer } = registryProfiles['weapp-react']
  const admitted = Array.isArray(platforms) && platforms.includes(id)
  const variants = input === undefined ? undefined : validateObject(input, 'variants', errors)
  if (variants) {
    for (const key of Object.keys(variants)) {
      if (key !== variant) { errors.push(`unsupported variant: ${key}`) }
    }
  }
  if (!variants || !Object.hasOwn(variants, variant)) {
    if (admitted) { errors.push(`platform ${id} requires variants.${variant}`) }
    return
  }
  if (!admitted) { errors.push(`variants.${variant} requires platform ${id}`) }

  const plan = validateObject(variants[variant], `variants.${variant}`, errors)
  if (!plan) { return }

  for (const field of Object.keys(plan)) {
    if (!sourcePlanFields.includes(field)) {
      errors.push(`unsupported variants.${variant} field: ${field}`)
    }
  }
  const variantErrors: string[] = []
  validateSourcePlan(plan, renderer, variantErrors)
  for (const error of variantErrors) { errors.push(`variants.${variant}: ${error}`) }
  if (entry && !variantErrors.length && Array.isArray(plan.files)) {
    const extension = entry === 'component' ? '.tsx' : '.ts'
    if (!plan.files.some(file => file.from.endsWith(extension) && file.to.endsWith(extension))) {
      errors.push(`React-only ${entry}s require a ${extension.slice(1).toUpperCase()} entry in variants.react.files`)
    }
  }
}

function validateSourcePlan(plan: Record<string, unknown>, targets: unknown[] | RegistryRenderer | undefined, errors: string[], variantOnly = false) {
  validateDependencyArray(plan.dependencies, 'dependencies', errors, false)
  validateDependencyArray(plan.devDependencies, 'devDependencies', errors, false)
  validateDependencyArray(plan.registryDependencies, 'registryDependencies', errors, true)

  const files = plan.files
  if (!Array.isArray(files)) {
    errors.push('files must be an array')
  }
  else {
    if (!files.length && !variantOnly) { errors.push('files must not be empty') }

    files.forEach((file, index) => {
      const registryFile = validateObject(file, `files[${index}]`, errors)
      if (!registryFile) { return }
      if (typeof targets === 'string') {
        if (registryFile.target !== targets) {
          errors.push(`file target must be ${targets}: ${formatValue(registryFile.target)}`)
        }
        for (const key of Object.keys(registryFile)) {
          if (key !== 'target' && key !== 'from' && key !== 'to') {
            errors.push(`unsupported files[${index}] field: ${key}`)
          }
        }
      }
      else if (!allowedRenderers.includes(registryFile.target as RegistryRenderer)) {
        errors.push(`unsupported file target: ${formatValue(registryFile.target)}`)
      }
      if (Array.isArray(targets) && !targets.includes(registryFile.target)) {
        errors.push(`file target is not declared by item: ${formatValue(registryFile.target)}`)
      }

      if (typeof registryFile.from !== 'string' || !registryFile.from.startsWith('registry/')) {
        errors.push(`file.from must start with registry/: ${formatValue(registryFile.from)}`)
      }
      else if (!isSafeRegistryPath(registryFile.from, 'registry')) {
        errors.push(`file.from must stay within registry/: ${registryFile.from}`)
      }
      else if (!hasPortablePathSegments(registryFile.from)) {
        errors.push(`file.from must use portable path segments: ${registryFile.from}`)
      }
      if (typeof registryFile.to !== 'string' || !registryFile.to.startsWith('src/')) {
        errors.push(`file.to must start with src/: ${formatValue(registryFile.to)}`)
      }
      else if (!isSafeRegistryPath(registryFile.to, 'src')) {
        errors.push(`file.to must stay within src/: ${registryFile.to}`)
      }
      else if (!hasPortablePathSegments(registryFile.to)) {
        errors.push(`file.to must use portable path segments: ${registryFile.to}`)
      }
    })

    if (Array.isArray(targets)) {
      targets.forEach((target) => {
        if (!files.some(file => file?.target === target)) {
          errors.push(`target has no files: ${formatValue(target)}`)
        }
      })
    }
  }
}
