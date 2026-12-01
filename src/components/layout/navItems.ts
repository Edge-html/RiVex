import {
  BarChart3,
  Info,
  LayoutDashboard,
  Map,
  MapPin,
  SlidersHorizontal,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  description: string;
  end?: boolean;
}

export const WORKSPACE_NAV: NavItem[] = [
  {
    to: "/",
    label: "Home / Dashboard",
    shortLabel: "Dashboard",
    icon: LayoutDashboard,
    description: "Study-wide overview and quick actions",
    end: true,
  },
  {
    to: "/map",
    label: "Interactive River Map",
    shortLabel: "River Map",
    icon: Map,
    description: "Explore stations and graph connections",
  },
  {
    to: "/stations",
    label: "Monitoring Stations",
    shortLabel: "Stations",
    icon: MapPin,
    description: "Station records, coordinates, and results",
  },
  {
    to: "/trends",
    label: "Historical Trends",
    shortLabel: "Trends",
    icon: TrendingUp,
    description: "Compare water quality from 2021 to 2025",
  },
  {
    to: "/priorities",
    label: "Correction Priorities",
    shortLabel: "Priorities",
    icon: Target,
    description: "Rank stations by normalized violation",
  },
  {
    to: "/simulator",
    label: "Correction Planning Simulator",
    shortLabel: "Simulator",
    icon: SlidersHorizontal,
    description: "Explore minimax correction scenarios",
  },
];

export const RESEARCH_NAV: NavItem[] = [
  {
    to: "/about",
    label: "About RiVex",
    shortLabel: "About",
    icon: Info,
    description: "Research context, workflow, and data notes",
  },
];

export const ALL_NAV = [...WORKSPACE_NAV, ...RESEARCH_NAV];

export const PAGE_ICON = BarChart3;
