// Generated from registry/components/form/react.tsx; edit the Registry source.
import type { FieldRule, FormErrors, FormRules, SubmitPayload as FormSubmitPayload, FormValidationResult, FormValues, StandardSchemaV1, UseFormReturn } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode, Ref } from 'react'
import type { ClassValue } from '../../lib/cn'
import { useForm as createForm, getFormPreset } from '@varo-ui/headless'
import { Text, View } from '@weapp-vite/react'
import { createContext, useCallback, useContext, useImperativeHandle, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { cn } from '../../lib/cn'

export type { FormSubmitPayload }

export interface FormInstance<TValues extends FormValues = FormValues> {
  reset: () => void
  submit: (event?: unknown) => Promise<FormValidationResult<TValues> | undefined>
}

export interface VFormState<TValues extends FormValues = FormValues> extends FormInstance<TValues> {
  disabled: boolean
  errors: FormErrors
  submitting: boolean
  values: TValues
}

export interface VFormProps<TValues extends FormValues = FormValues> {
  children?: ReactNode | ((state: VFormState<TValues>) => ReactNode)
  className?: ClassValue
  disabled?: boolean
  id?: string
  initialValues?: TValues
  onFailed?: (payload: FormSubmitPayload<TValues>) => unknown
  onReset?: (payload: Pick<FormSubmitPayload<TValues>, 'values' | 'errors'>) => void
  onSubmit?: (payload: FormSubmitPayload<TValues>) => unknown
  ref?: Ref<FormInstance<TValues>>
  rules?: FormRules<TValues>
  showError?: boolean
  style?: MiniProgramHostProps['style']
  validateOnChange?: boolean
  validationSchema?: StandardSchemaV1<TValues>
}

export interface VFormItemState<T = unknown> {
  disabled: boolean
  errorMessage: string
  invalid: boolean
  onChange: (next: T) => void
  value: T | undefined
}

export interface VFormItemProps<T = unknown> {
  children: (state: VFormItemState<T>) => ReactNode
  className?: ClassValue
  description?: string
  id?: string
  label?: string
  name: string
  required?: boolean
  rules?: FieldRule
  showError?: boolean
  style?: MiniProgramHostProps['style']
}

type FieldConfig = Pick<VFormItemProps, 'label' | 'required' | 'rules'>

interface FormContextValue {
  change: (name: string, value: unknown) => void
  disabled: boolean
  errors: FormErrors
  getFieldValue: UseFormReturn['getFieldValue']
  register: (name: string, config: () => FieldConfig) => () => void
  showError: boolean
}

const FormContext = createContext<FormContextValue | null>(null)

function withRequired<TValues extends FormValues>(rules?: FieldRule<TValues>): FieldRule<TValues> {
  if (!rules) { return 'required' }
  if (typeof rules === 'string') { return rules.split('|').includes('required') ? rules : `required|${rules}` }
  if (Array.isArray(rules)) { return ['required', ...rules] }
  if (typeof rules === 'function' || rules.validator) { return ['required', rules] }
  return { required: true, ...rules }
}

export function VForm<TValues extends FormValues = FormValues>(props: VFormProps<TValues>) {
  const [{ form, presetRules, presetSchema, presetValidateOnChange }] = useState(() => {
    // React must await validation before rendering the new errors, not trigger it twice.
    const form = createForm<TValues>({ initialValues: props.initialValues, validateOnChange: false })
    const presetRules = form.rules.value
    const presetSchema = form.validationSchema.value
    // Descendant layout effects may submit before the parent's first effect.
    if (props.rules) { form.setRules({ ...presetRules, ...props.rules }) }
    if (props.validationSchema) { form.setValidationSchema(props.validationSchema) }
    return { form, presetRules, presetSchema, presetValidateOnChange: getFormPreset().validateOnChange }
  })
  const [, refresh] = useReducer(version => version + 1, 0)
  const [submitting, setSubmitting] = useState(false)
  const pending = useRef<Set<string> | null>(null)
  const current = useRef<VFormProps<TValues> | null>(props)

  useLayoutEffect(() => { current.current = props }, [props])
  useLayoutEffect(() => () => { current.current = null }, [])
  useLayoutEffect(() => {
    form.setRules(props.rules ? { ...presetRules, ...props.rules } : presetRules)
  }, [form, presetRules, props.rules])
  useLayoutEffect(() => {
    form.setValidationSchema(props.validationSchema ?? presetSchema)
  }, [form, presetSchema, props.validationSchema])

  const register = useCallback((name: string, config: () => FieldConfig) => {
    // Inline rule objects can change on every render. Keep the registration and its errors intact.
    const field = form.registerField(name, {
      get label() { return config().label },
      get rules() {
        const { required, rules } = config()
        const base = rules ?? form.rules.value[name]
        return required ? withRequired<TValues>(base) : base
      },
    })
    return () => {
      const invalid = Boolean(field.errorMessage.value)
      field.unregister()
      pending.current?.add(name)
      if (invalid && current.current) { refresh() }
    }
  }, [form])

  const change = useCallback(async (name: string, value: unknown) => {
    if (!current.current || current.current.disabled || pending.current || Object.is(form.getFieldValue(name), value)) { return }
    form.setFieldValue(name, value)
    refresh()
    const validateAllRules = current.current.validateOnChange ?? presetValidateOnChange
    if (validateAllRules || form.shouldValidateField(name, 'change')) {
      const previous = form.errors.value[name]
      await form.validateField(name, validateAllRules ? 'submit' : 'change')
      if (current.current && previous !== form.errors.value[name]) { refresh() }
    }
  }, [form, presetValidateOnChange])

  const reset = useCallback(() => {
    if (!current.current || current.current.disabled || pending.current) { return }
    form.reset(current.current.initialValues)
    refresh()
    current.current.onReset?.({ values: form.values.value, errors: form.errors.value })
  }, [form])

  const submit = useCallback(async (event?: unknown) => {
    if (!current.current || current.current.disabled || pending.current) { return }
    // Validation may outlive a field. Never publish a result for a removed registration.
    const removed = new Set<string>()
    pending.current = removed
    setSubmitting(true)
    function finish(action: 'onSubmit' | 'onFailed', payload: FormSubmitPayload<TValues>) {
      if (!current.current || current.current.disabled || removed.size) { return }
      refresh()
      return current.current[action]?.(payload)
    }
    try {
      const result = await form.handleSubmit(
        payload => finish('onSubmit', payload),
        payload => finish('onFailed', payload),
      )(event)
      if (current.current && !removed.size) { return result }
    }
    finally {
      pending.current = null
      if (current.current) {
        for (const name of removed) { form.setFieldError(name) }
        setSubmitting(false)
      }
    }
  }, [form])

  useImperativeHandle(props.ref, () => ({ submit, reset }), [submit, reset])
  const disabled = props.disabled ?? false
  const errors = form.errors.value
  const context = { change, disabled: disabled || submitting, errors, getFieldValue: form.getFieldValue, register, showError: props.showError ?? true }
  const classes = cn('varo-form', `varo-disabled-${disabled}`, props.className)
  return (
    <FormContext value={context}>
      <View id={props.id} className={classes} style={props.style}>
        {typeof props.children === 'function'
          ? props.children({ disabled, errors, reset, submit, submitting, values: form.values.value })
          : props.children}
      </View>
    </FormContext>
  )
}

export function VFormItem<T = unknown>(props: VFormItemProps<T>) {
  const context = useContext(FormContext)
  if (!context) { throw new Error('VFormItem must be used inside VForm') }
  const { name } = props
  const { change, disabled, errors, getFieldValue, register } = context
  const config = useRef(props)
  useLayoutEffect(() => { config.current = props }, [props])
  const registration = useMemo(() => ({ active: true }), [name, register])
  useLayoutEffect(() => {
    registration.active = true
    const unregister = register(name, () => config.current)
    return () => {
      registration.active = false
      unregister()
    }
  }, [name, register, registration])

  const errorMessage = errors[name] ?? ''
  const invalid = errorMessage.length > 0
  const value = getFieldValue<T | undefined>(name)
  // A form edit updates context for every field. Only evaluate a stable field
  // renderer when one of the inputs it actually receives changes.
  const content = useMemo(() => props.children({
    value,
    disabled,
    invalid,
    errorMessage,
    onChange: (next) => { if (registration.active) { return change(name, next) } },
  }), [props.children, name, value, change, disabled, invalid, errorMessage, registration])
  const classes = cn('varo-form-item', `varo-invalid-${invalid}`, `varo-required-${props.required ?? false}`, props.className)
  return (
    <View id={props.id} className={classes} style={props.style}>
      {props.label && <Text className="varo-form-item__label">{props.label}</Text>}
      {content}
      {props.description && <Text className="varo-form-item__description">{props.description}</Text>}
      {invalid && (props.showError ?? context.showError) && <Text className="varo-form-item__error">{errorMessage}</Text>}
    </View>
  )
}
