export interface AgentSlashCommand {
  id: string
  label: string
  description?: string
  template?: string
  disabled?: boolean
}

export interface SlashOption extends AgentSlashCommand {
  key: string
  ariaLabel: string
}

export interface SlashEditor {
  option: SlashOption
  fields: { name: string, value: string }[]
}

export function slashOptions(commands: readonly AgentSlashCommand[], query: string): SlashOption[] {
  const keyword = query.trimStart().slice(1).trim().toLowerCase()
  const seen = new Set<string>()
  const options: SlashOption[] = []
  for (const command of commands) {
    const { id, label, description } = command
    if (!id.trim() || id.includes('/') || seen.has(id)) {
      throw new Error('AgentSlashCommands requires unique, nonempty IDs without slashes')
    }
    seen.add(id)
    if (keyword && !id.toLowerCase().includes(keyword) && !label.toLowerCase().includes(keyword) && !description?.toLowerCase().includes(keyword)) { continue }
    const disabled = Boolean(command.disabled)
    const key = JSON.stringify([query, id, command.template, disabled])
    options.push({ ...command, key, disabled, ariaLabel: `/${id} ${label}${description ? `，${description}` : ''}` })
  }
  return options
}

// A delayed activation must still refer to the same draft and template, not just a list position.
export function currentSlashOption(options: readonly SlashOption[], option: SlashOption) {
  return options.find(row => !row.disabled && row.key === option.key)
}

const slot = /\{([^{}\r\n]+)\}/g

export function slashEditor(option: SlashOption): SlashEditor {
  const names = new Set<string>()
  const template = option.template ?? ''
  for (let match = slot.exec(template); match; match = slot.exec(template)) { names.add(match[1]) }
  return { option, fields: Array.from(names, name => ({ name, value: '' })) }
}

export function slashDraft(editor: SlashEditor): string | undefined {
  const template = editor.option.template ?? ''
  if (!editor.fields.length) { return template }
  const values = new Map<string, string>()
  for (const field of editor.fields) {
    const value = field.value.trim()
    if (!value) { return undefined }
    values.set(field.name, value)
  }
  // One pass keeps braces and replacement metacharacters typed by the user literal.
  return template.replace(slot, (_, name: string) => values.get(name)!)
}
