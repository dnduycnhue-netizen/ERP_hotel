import {
  ArrowRightLeft,
  BarChart3,
  BedDouble,
  BookOpen,
  Boxes,
  Building2,
  ClipboardList,
  Gauge,
  Hotel,
  Lock,
  PackageCheck,
  Scale,
  Settings,
  Shield,
  Shirt,
  ShoppingCart,
  Trash2,
  Users,
  UtensilsCrossed,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { GuideIconName } from "../types";

const ICONS: Record<GuideIconName, LucideIcon> = {
  "shopping-cart": ShoppingCart,
  "package-check": PackageCheck,
  boxes: Boxes,
  wallet: Wallet,
  utensils: UtensilsCrossed,
  bed: BedDouble,
  shirt: Shirt,
  wrench: Wrench,
  gauge: Gauge,
  chart: BarChart3,
  settings: Settings,
  building: Building2,
  users: Users,
  shield: Shield,
  clipboard: ClipboardList,
  scale: Scale,
  hotel: Hotel,
  trash: Trash2,
  "arrow-right-left": ArrowRightLeft,
  lock: Lock,
  book: BookOpen,
};

export function GuideIcon({
  name,
  className,
}: {
  name: GuideIconName;
  className?: string;
}) {
  const Icon = ICONS[name];
  return <Icon aria-hidden className={className} />;
}
