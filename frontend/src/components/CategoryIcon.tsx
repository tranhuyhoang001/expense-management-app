import {
  Utensils, Car, ShoppingBag, Home, Gamepad2, HeartPulse, GraduationCap, Receipt,
  Tag, Wallet, Gift, TrendingUp, CircleDollarSign, Plane, Coffee, Smartphone,
  Dumbbell, PawPrint, Baby, Shirt, ShoppingCart, PiggyBank, type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const ICON_MAP: Record<string, LucideIcon> = {
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  'shopping-cart': ShoppingCart,
  'piggy-bank': PiggyBank,
  home: Home,
  'gamepad-2': Gamepad2,
  'heart-pulse': HeartPulse,
  'graduation-cap': GraduationCap,
  receipt: Receipt,
  tag: Tag,
  wallet: Wallet,
  gift: Gift,
  'trending-up': TrendingUp,
  'circle-dollar-sign': CircleDollarSign,
  plane: Plane,
  coffee: Coffee,
  smartphone: Smartphone,
  dumbbell: Dumbbell,
  'paw-print': PawPrint,
  baby: Baby,
  shirt: Shirt,
}

export const ICON_OPTIONS = Object.keys(ICON_MAP)

interface CategoryIconProps {
  icon?: string | null
  color?: string | null
  className?: string
  size?: number
}

/** Renders a colored, rounded badge with the category's icon. */
export function CategoryIcon({ icon, color, className, size = 18 }: CategoryIconProps) {
  const Icon = ICON_MAP[icon ?? 'tag'] ?? Tag
  const c = color ?? '#64748b'
  return (
    <span
      className={cn('flex items-center justify-center rounded-lg', className)}
      style={{ backgroundColor: `${c}1f`, color: c, width: size + 16, height: size + 16 }}
    >
      <Icon style={{ width: size, height: size }} />
    </span>
  )
}
