import React, { useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  FileSpreadsheet,
  FolderArchive,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlugZap,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Truck,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { BrandLogo } from '@/components/common/BrandLogo'
import { ALL_ROLES } from '@/services/permissions/rbac'
import type { ModuleKey } from '@/types/erp'
import { cn, formatDate } from '@/lib/utils'
import { Button, Input, Modal } from '@/components/ui/primitives'

interface NavItem {
  label: string
  to: string
  module: ModuleKey
  icon: React.ComponentType<{ className?: string }>
  badge?: number
}

interface NavGroup {
  title: string
  items: NavItem[]
}

export function AppShell() {
  const {
    db,
    currentUser,
    can,
    switchRole,
    logout,
    toasts,
    dismissToast,
    markNotificationRead,
    markAllNotificationsRead,
  } = useErp()
  const navigate = useNavigate()
  const location = useLocation()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [roleMenuOpen, setRoleMenuOpen] = useState(false)
  const [quickMenuOpen, setQuickMenuOpen] = useState(false)

  const pendingTaskCount = useMemo(
    () => db.workflowTasks.filter((t) => t.status === 'Pending').length,
    [db.workflowTasks]
  )
  const unreadNotifs = useMemo(
    () => db.notifications.filter((n) => !n.read).length,
    [db.notifications]
  )

  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        title: 'Overview',
        items: [
          { label: 'Executive Dashboard', to: '/dashboard', module: 'dashboard', icon: LayoutDashboard },
          { label: 'My Tasks & Approvals', to: '/workflow', module: 'workflow', icon: CheckSquare, badge: pendingTaskCount },
        ],
      },
      {
        title: 'Phase 1 — Core Enterprise',
        items: [
          { label: 'Financial Management', to: '/finance', module: 'finance', icon: Landmark },
          { label: 'Human Resources', to: '/hr', module: 'hr', icon: Users },
          { label: 'Employee Self-Service', to: '/ess', module: 'hr', icon: UserCheck },
          { label: 'Payroll Management', to: '/payroll', module: 'payroll', icon: Coins },
          { label: 'Performance & KPIs', to: '/performance', module: 'performance', icon: Award },
        ],
      },
      {
        title: 'Phase 2 — Operations & Assurance',
        items: [
          { label: 'Procurement & Supply', to: '/procurement', module: 'procurement', icon: Package },
          { label: 'Treasury Management', to: '/treasury', module: 'treasury', icon: Wallet },
          { label: 'Risk, Compliance & Audit', to: '/risk-audit', module: 'risk', icon: ShieldAlert },
          { label: 'Document Repository', to: '/documents', module: 'documents', icon: FolderArchive },
          { label: 'Assets & Maintenance', to: '/assets', module: 'assets', icon: Building2 },
          { label: 'Fleet & Logistics', to: '/logistics', module: 'logistics', icon: Truck },
        ],
      },
      {
        title: 'Analytics & Platform',
        items: [
          { label: 'Enterprise Reports', to: '/reports', module: 'reports', icon: BarChart3 },
          { label: 'Integrations (Sim)', to: '/integrations', module: 'integrations', icon: PlugZap },
          { label: 'System Administration', to: '/admin', module: 'administration', icon: Settings },
        ],
      },
    ],
    [pendingTaskCount]
  )

  const filteredGroups = useMemo(() => {
    return navGroups
      .map((g) => ({
        ...g,
        items: g.items.filter((it) => {
          if (it.to === '/risk-audit') return can('risk', 'view') || can('audit', 'view')
          return can(it.module, 'view')
        }),
      }))
      .filter((g) => g.items.length > 0)
  }, [navGroups, can])

  const globalResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    const hits: { type: string; title: string; subtitle: string; to: string }[] = []
    db.employees
      .filter((e) => e.fullName.toLowerCase().includes(q) || e.employeeNumber.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((e) =>
        hits.push({ type: 'Employee', title: e.fullName, subtitle: `${e.employeeNumber} • ${e.department}`, to: '/hr' })
      )
    db.purchaseOrders
      .filter((p) => p.poNumber.toLowerCase().includes(q) || p.supplierName.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) =>
        hits.push({ type: 'Purchase Order', title: p.poNumber, subtitle: `${p.supplierName} • ${p.status}`, to: '/procurement' })
      )
    db.supplierInvoices
      .filter((i) => i.invoiceNumber.toLowerCase().includes(q) || i.supplierName.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((i) =>
        hits.push({ type: 'Supplier Invoice', title: i.invoiceNumber, subtitle: `${i.supplierName} • ${i.status}`, to: '/finance' })
      )
    db.journalEntries
      .filter((j) => j.reference.toLowerCase().includes(q) || j.description.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((j) =>
        hits.push({ type: 'Journal Entry', title: j.reference, subtitle: `${j.description} • ${j.status}`, to: '/finance' })
      )
    db.assets
      .filter((a) => a.assetNumber.toLowerCase().includes(q) || a.name.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((a) =>
        hits.push({ type: 'Asset', title: `${a.assetNumber} — ${a.name}`, subtitle: `${a.location} • ${a.status}`, to: '/assets' })
      )
    return hits.slice(0, 12)
  }, [db, searchQuery])

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#0f172a] text-slate-200 select-none">
      <div className="flex h-14 items-center justify-between border-b border-slate-800 px-3.5">
        <BrandLogo compact={collapsed} dark />
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {filteredGroups.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = location.pathname === item.to
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'flex items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors',
                      active
                        ? 'bg-[#0f4c81] text-white shadow-xs'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0 opacity-90" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!collapsed && item.badge !== undefined && item.badge > 0 && (
                      <span className="ml-2 rounded-full bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-teal-300 tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-800 p-3">
        {!collapsed ? (
          <div className="rounded-md bg-slate-800/70 px-3 py-2 text-[11px] text-slate-300">
            <div className="flex items-center justify-between font-medium text-white">
              <span className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-teal-400" />
                Demo Environment
              </span>
              <span className="text-[10px] text-teal-400">Local</span>
            </div>
            <div className="mt-0.5 text-[10px] text-slate-400">
              All integrations & payments are simulated.
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <Activity className="h-4 w-4 text-teal-400" />
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-slate-800 transition-all duration-200 sticky top-0 h-screen',
          collapsed ? 'w-[68px]' : 'w-[256px]'
        )}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-[264px] h-full">{SidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 w-44 sm:w-72 text-left cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="truncate">Search employees, POs, invoices, assets...</span>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden xl:inline-block text-xs text-slate-500 tabular-nums border-r border-slate-200 pr-3">
              {formatDate('2026-11-30', 'EEE, dd MMM yyyy')} • {db.config.fiscalYear}
            </span>

            {/* Quick Actions */}
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setQuickMenuOpen((v) => !v)}
                className="hidden sm:inline-flex"
              >
                <Plus className="h-3.5 w-3.5" />
                Quick Action
              </Button>
              {quickMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setQuickMenuOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-56 rounded-md border border-slate-200 bg-white py-1 shadow-lg z-50 text-xs">
                    <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Navigate to Create
                    </div>
                    {[
                      { label: 'New Journal Entry', to: '/finance', show: can('finance', 'create') },
                      { label: 'New Purchase Requisition', to: '/procurement', show: can('procurement', 'create') },
                      { label: 'Apply for Leave', to: '/ess', show: can('hr', 'view') },
                      { label: 'Review My Approvals', to: '/workflow', show: can('workflow', 'view') },
                      { label: 'Generate Enterprise Report', to: '/reports', show: can('reports', 'view') },
                    ]
                      .filter((i) => i.show)
                      .map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            setQuickMenuOpen(false)
                            navigate(item.to)
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-[#0f4c81]" />
                          {item.label}
                        </button>
                      ))}
                  </div>
                </>
              )}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-md p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-80 sm:w-96 rounded-lg border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                      <span className="text-xs font-semibold text-slate-900">
                        Notifications ({unreadNotifs} unread)
                      </span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-medium text-[#0f4c81] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {db.notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id)
                            setNotifOpen(false)
                            if (n.link) navigate(n.link)
                          }}
                          className={cn(
                            'w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer',
                            !n.read && 'bg-blue-50/40'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">{n.title}</span>
                            <span className="text-[10px] text-slate-400">{n.module}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{n.message}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
              title="Demo Guide & Workflows"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            {/* Role & Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:bg-slate-50 cursor-pointer"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f4c81] text-[11px] font-semibold text-white">
                  {currentUser?.fullName
                    .split(' ')
                    .map((s) => s[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="hidden md:block leading-tight">
                  <div className="text-xs font-semibold text-slate-900">{currentUser?.fullName}</div>
                  <div className="text-[10px] font-medium text-[#0f4c81]">{currentUser?.role}</div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {roleMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setRoleMenuOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-64 rounded-lg border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                    <div className="border-b border-slate-100 px-3.5 py-2.5 bg-slate-50">
                      <div className="text-xs font-semibold text-slate-900">{currentUser?.fullName}</div>
                      <div className="text-[11px] text-slate-500">{currentUser?.email}</div>
                      <div className="mt-1 inline-flex rounded bg-[#0f4c81]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#0f4c81]">
                        {currentUser?.role}
                      </div>
                    </div>
                    <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Switch Demo Role
                    </div>
                    <div className="max-h-56 overflow-y-auto px-1.5 pb-1.5">
                      {ALL_ROLES.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            switchRole(r)
                            setRoleMenuOpen(false)
                          }}
                          className={cn(
                            'flex w-full items-center justify-between rounded px-2 py-1.5 text-xs cursor-pointer',
                            currentUser?.role === r
                              ? 'bg-[#0f4c81]/10 font-semibold text-[#0f4c81]'
                              : 'text-slate-700 hover:bg-slate-100'
                          )}
                        >
                          <span>{r}</span>
                          {currentUser?.role === r && <CheckCircle2 className="h-3.5 w-3.5" />}
                        </button>
                      ))}
                    </div>
                    <div className="border-t border-slate-100 p-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setRoleMenuOpen(false)
                          logout()
                        }}
                        className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out to Login Screen
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Global Search Modal */}
      <Modal
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Global Enterprise Search"
        description="Search across employees, purchase orders, invoices, journal entries, and assets."
        maxWidth="max-w-lg"
      >
        <Input
          autoFocus
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Type employee name, PO-2026, INV-AP, JE-2026, NX-AST..."
        />
        <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-slate-100">
          {!searchQuery.trim() ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Start typing to filter records from local demonstration storage.
            </p>
          ) : globalResults.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">No matching enterprise records found.</p>
          ) : (
            globalResults.map((hit, i) => (
              <button
                key={`${hit.title}-${i}`}
                type="button"
                onClick={() => {
                  setSearchOpen(false)
                  setSearchQuery('')
                  navigate(hit.to)
                }}
                className="flex w-full items-center justify-between py-2.5 px-2 text-left hover:bg-slate-50 rounded cursor-pointer"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">{hit.title}</div>
                  <div className="text-xs text-slate-500">{hit.subtitle}</div>
                </div>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  {hit.type}
                </span>
              </button>
            ))
          )}
        </div>
      </Modal>

      {/* Help Modal */}
      <Modal
        open={helpOpen}
        onOpenChange={setHelpOpen}
        title="Nexora Enterprise — Connected Workflow Guide"
        description="Frontend-only interactive ERP demonstration using persistent browser localStorage."
        maxWidth="max-w-2xl"
      >
        <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
          <div className="rounded-md border border-teal-200 bg-teal-50/70 p-3 text-teal-900">
            <strong>Simulation Notice:</strong> All banking gateways, payment releases, procurement portals,
            payroll transmissions, and document storage actions are locally simulated with synthetic data.
          </div>
          <ul className="space-y-2 list-disc pl-4">
            <li>
              <strong>Purchase to Payment:</strong> Create Requisition → Approve → Convert to PO → Receive Goods
              (updates Inventory) → Register Supplier Invoice → Approve (posts to GL) → Prepare & Release Treasury Payment Batch.
            </li>
            <li>
              <strong>Employee to Payroll:</strong> Add Employee → Review Leave → Calculate Payroll Run → Switch to{' '}
              <em>Payroll Approver</em> role to approve (Segregation of Duties enforced) → Complete & Auto-post GL + Payment Batch.
            </li>
            <li>
              <strong>Performance to Training & Payroll:</strong> Create Goal → Submit Appraisal → Approve Appraisal
              to auto-create Training Program & approve incentive bonus for next payroll.
            </li>
            <li>
              <strong>Asset Lifecycle:</strong> Acquire Asset (posts to GL) → Schedule/Complete Maintenance → Run
              Monthly Depreciation Simulation.
            </li>
          </ul>
        </div>
      </Modal>

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto flex items-start justify-between gap-3 rounded-lg border bg-white p-3.5 shadow-lg',
              t.variant === 'error'
                ? 'border-rose-200'
                : t.variant === 'warning'
                  ? 'border-amber-200'
                  : 'border-slate-200'
            )}
          >
            <div>
              <div
                className={cn(
                  'text-xs font-semibold',
                  t.variant === 'error'
                    ? 'text-rose-700'
                    : t.variant === 'warning'
                      ? 'text-amber-800'
                      : 'text-slate-900'
                )}
              >
                {t.title}
              </div>
              {t.description && <div className="mt-0.5 text-xs text-slate-600">{t.description}</div>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
