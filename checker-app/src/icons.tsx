import type { ComponentProps } from 'react'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'

export type IconName = ComponentProps<typeof MaterialIcons>['name']

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: string }) {
  return <MaterialIcons name={name} size={size} color={color} />
}
