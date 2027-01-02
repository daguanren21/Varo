// Generated from registry/components/cart-item/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VButton } from './button'
import { VCheckbox } from './checkbox'
import { VImage } from './image'
import { VInputNumber } from './input-number'
import { VPrice } from './price'
import { formatPrice } from './price-format'

export interface VCartItemProps {
  busy?: boolean
  cents: number
  className?: ClassValue
  description?: string
  disabled?: boolean
  id?: string
  onQuantityChange?: (quantity: number) => void
  onRemove?: () => void
  onSelect?: (selected: boolean) => void
  onView?: () => void
  productId: string
  quantity: number
  selected: boolean
  src?: string
  stock: number
  style?: MiniProgramHostProps['style']
  title: string
}

export function VCartItem(props: VCartItemProps) {
  const { productId, title, description, src, cents, stock, quantity, selected, onSelect, onView, onRemove, onQuantityChange } = props
  if (typeof productId !== 'string' || !productId.trim()) { throw new TypeError('VCartItem requires a non-empty productId') }
  if (!Number.isSafeInteger(cents) || cents < 0) { throw new RangeError('VCartItem cents must be a non-negative safe integer') }
  if (!Number.isSafeInteger(stock) || stock < 0) { throw new RangeError('VCartItem stock must be a non-negative safe integer') }
  if (!Number.isSafeInteger(quantity) || quantity < 1) { throw new RangeError('VCartItem quantity must be a positive safe integer') }
  const total = cents * quantity
  if (!Number.isSafeInteger(total)) { throw new RangeError('VCartItem total must be a safe integer in cents') }

  const max = cents ? Math.min(stock, Math.floor(Number.MAX_SAFE_INTEGER / cents)) : stock
  const unit = formatPrice({ cents })
  const locked = Boolean(props.disabled || props.busy)
  const available = quantity <= stock
  const selectDisabled = locked || !onSelect || (!available && !selected)
  const editDisabled = locked || !onQuantityChange
  const summary = (
    <>
      {src && <VImage src={src} alt="" width={56} height={56} radius={8} fit="cover" lazyLoad errorText="暂无图片" />}
      <View className="varo-cart-item__info">
        <Text className="varo-cart-item__title">{title}</Text>
        {description && <Text className="varo-cart-item__description">{description}</Text>}
        <Text className="varo-cart-item__unit">{`单价 ¥${unit.integer}${unit.decimal}`}</Text>
        {!available && <Text className="varo-cart-item__status">{`${stock ? '库存不足' : '已售罄'} · 数量 ${quantity} 件`}</Text>}
      </View>
    </>
  )

  // Retire queued host events at permission and stock boundaries, not on each accepted keystroke.
  return (
    <View
      key={productId}
      id={props.id}
      className={cn('varo-cart-item', props.className)}
      style={props.style}
      onTap={event => event.stopPropagation()}
    >
      <VCheckbox
        key={`select:${available}:${selected}:${selectDisabled}`}
        className="varo-cart-item__select"
        label={`${selected ? '取消选择' : '选择'}：${title}`}
        checked={selected}
        disabled={selectDisabled}
        onChange={onSelect}
      />
      {onView
        ? (
            <Button
              key={`view:${locked}`}
              className="varo-cart-item__summary varo-cart-item__view"
              disabled={locked}
              onTap={() => { if (!locked) { onView() } }}
            >
              {summary}
            </Button>
          )
        : (
            <View className="varo-cart-item__summary">{summary}</View>
          )}
      {onRemove && (
        <VButton
          key={`remove:${locked}`}
          className="varo-cart-item__remove"
          size="sm"
          variant="text"
          tone="danger"
          disabled={locked}
          onClick={() => onRemove()}
        >
          移除
        </VButton>
      )}
      <View className="varo-cart-item__actions">
        {available
          ? (
              <VInputNumber
                className="varo-cart-item__quantity"
                min={1}
                max={max}
                precision={0}
                value={quantity}
                disabled={editDisabled}
                onChange={onQuantityChange}
              />
            )
          : stock > 0 && (
            <VButton
              key={`correct:${stock}:${editDisabled}`}
              className="varo-cart-item__correct"
              size="sm"
              variant="outline"
              disabled={editDisabled}
              onClick={() => onQuantityChange?.(stock)}
            >
              {`改为 ${stock} 件`}
            </VButton>
          )}
        <VPrice className="varo-cart-item__total" cents={total} />
      </View>
    </View>
  )
}
