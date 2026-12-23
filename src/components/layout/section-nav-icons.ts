import {
  Bank,
  Briefcase,
  Buildings,
  ChartBar,
  ChartLine,
  CurrencyDollar,
  Factory,
  Flag,
  GlobeHemisphereWest,
  MapTrifold,
  Tag,
  Users,
  Wallet,
  type Icon,
} from '@phosphor-icons/react'
import type { SectionNavIcon } from '@/components/layout/section-nav'

export const SECTION_NAV_ICONS: Record<SectionNavIcon, Icon> = {
  tag: Tag,
  currency: CurrencyDollar,
  bank: Bank,
  chart: ChartLine,
  globe: GlobeHemisphereWest,
  factory: Factory,
  buildings: Buildings,
  wallet: Wallet,
  flag: Flag,
  briefcase: Briefcase,
  users: Users,
  map: MapTrifold,
  bars: ChartBar,
}
