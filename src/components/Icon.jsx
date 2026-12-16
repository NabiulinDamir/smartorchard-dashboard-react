import {
  Sprout, LayoutDashboard, Trees, ListTree, ScanEye, ChartSpline, QrCode, Map as MapIcon,
  Droplets, ChartNoAxesCombined, Smartphone, ArrowUpRight, ChevronRight, ChevronLeft, ChevronUp, ChevronDown,
  Menu, Search, Plus, Check, TriangleAlert, X, CircleDashed, LocateFixed, TreeDeciduous,
  ChartPie, ClipboardCheck, Download, ListChecks, Printer, ImagePlus, Info, Trash2,
  Receipt, CircleDollarSign, ChartColumn, CalendarRange, ClipboardList,
} from 'lucide-react';

const icons = { sprout: Sprout, 'layout-dashboard': LayoutDashboard, trees: Trees, 'list-tree': ListTree, 'scan-eye': ScanEye,
  'chart-spline': ChartSpline, 'qr-code': QrCode, map: MapIcon, droplets: Droplets, 'chart-no-axes-combined': ChartNoAxesCombined,
  smartphone: Smartphone, 'arrow-up-right': ArrowUpRight, 'chevron-right': ChevronRight, 'chevron-left': ChevronLeft,
  'chevron-up': ChevronUp, 'chevron-down': ChevronDown, menu: Menu, search: Search, plus: Plus, check: Check,
  'triangle-alert': TriangleAlert, x: X, 'circle-dashed': CircleDashed, 'locate-fixed': LocateFixed, 'tree-deciduous': TreeDeciduous,
  'chart-pie': ChartPie, 'clipboard-check': ClipboardCheck, download: Download, 'list-checks': ListChecks, printer: Printer,
  'image-plus': ImagePlus, info: Info, 'trash-2': Trash2, receipt: Receipt, 'circle-dollar-sign': CircleDollarSign,
  'chart-column': ChartColumn, 'calendar-range': CalendarRange, 'clipboard-list': ClipboardList };
export default function Icon({ name, ...props }) { const Component = icons[name] || Sprout; return <Component aria-hidden="true" {...props} />; }
