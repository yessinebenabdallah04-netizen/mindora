import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

type IoniconsProps = ComponentProps<typeof Ionicons>;

export type IconName = IoniconsProps['name'];

type IconProps = {
  name: IconName;
  size?: number;
  color: NonNullable<IoniconsProps['color']>;
};

export function Icon({ name, size = 20, color }: IconProps) {
  return <Ionicons name={name} size={size} color={color} />;
}
