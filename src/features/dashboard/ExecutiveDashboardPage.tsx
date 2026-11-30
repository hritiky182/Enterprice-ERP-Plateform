import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckSquare,
  CreditCard,
  DollarSign,
  FileWarning,
  Package,
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Card, CardContent, CardHeader, CardTitle, Select } from '@/components/ui/primitives'
import { formatCompactCurrency, formatCurrency, formatDate } from '@/lib/utils'

const CHART_COLORS = ['#0f4c81', '#0d9488', '#3b82f6', '#6366f1', '#f59e0b', '#64748b']

export function ExecutiveDashboardPage() {
  const { db, currentUser } = useErp()
  const navigate = useNavigate()
  const [monthsRange, setMonthsRange] = useState<'6' | '12'>('12')
  const [deptFilter, setDeptFilter] = useState<string>('ALL')

  const sym = db.config.currencySymbol

  const kpis = useMemo(() => {
    const activeEmployees = db.employees.filter(
      (e) => e.status !== 'Separation' && (deptFilter === 'ALL' || e.department === deptFilter)
    ).length
    const activeSuppliers = db.suppliers.filter((s) => s.status === 'Active').length
    const totalAssets = db.assets.filter(
      (a) => a.status !== 'Disposed' && (deptFilter === 'ALL' || a.department === deptFilter)
    ).length
    const latestMonth = db.monthlyFinancials[db.monthlyFinancials.length - 1]
    const totalCash = db.bankAccounts.reduce((s, b) => s + b.balance, 0)
    const relevantBudgets = db.budgets.filter((b) => deptFilter === 'ALL' || b.department === deptFilter)
    const totalAlloc = relevantBudgets.reduce((s, b) => s + b.allocatedAmount, 0) || 1
    const totalActual = relevantBudgets.reduce((s, b) => s + b.actualAmount, 0)
    const budgetUtil = Math.round((totalActual / totalAlloc) * 100)
    const pendingApprovals = db.workflowTasks.filter((t) => t.status === 'Pending').length
    const openFindings = db.auditFindings.filter((f) => f.status !== 'Closed').length
    const openPOs = db.purchaseOrders.filter((p) =>
      ['Submitted', 'Approved', 'Issued', 'Partially Received'].includes(p.status)
    ).length

    return {
      activeEmployees,
      activeSuppliers,
      totalAssets,
      monthlyRevenue: latestMonth?.revenue || 0,
      monthlyExpenses: latestMonth?.expenses || 0,
      totalCash,
      budgetUtil,
      pendingApprovals,
      openFindings,
      openPOs,
    }
  }, [db, deptFilter])

  const financialSeries = useMemo(() => {
    const slice = monthsRange === '6' ? db.monthlyFinancials.slice(-6) : db.monthlyFinancials
    return slice
  }, [db.monthlyFinancials, monthsRange])

  const deptSpendData = useMemo(() => {
    return db.budgets.slice(0, 7).map((b) => ({
      name: b.department.split(' ')[0],
      Allocated: Math.round(b.allocatedAmount / 1000),
      Actual: Math.round(b.actualAmount / 1000),
    }))
  }, [db.budgets])

  const headcountData = useMemo(() => {
    const counts: Record<string, number> = {}
    db.employees
      .filter((e) => e.status !== 'Separation')
      .forEach((e) => {
        const short = e.department.split(' ')[0]
        counts[short] = (counts[short] || 0) + 1
      })
    return Object.entries(counts)
      .slice(0, 7)
      .map(([name, count]) => ({ name, Employees: count }))
  }, [db.employees])

  const procurementSpendData = useMemo(() => {
    const byCat: Record<string, number> = {}
    db.suppliers.forEach((s) => {
      byCat[s.category] = (byCat[s.category] || 0) + s.totalSpend
    })
    return Object.entries(byCat).map(([name, value]) => ({
      name: name.split(' & ')[0],
      value,
    }))
  }, [db.suppliers])

  const assetDistData = useMemo(() => {
    const byCat: Record<string, number> = {}
    db.assets.forEach((a) => {
      byCat[a.category] = (byCat[a.category] || 0) + 1
    })
    return Object.entries(byCat).map(([name, value]) => ({ name, value }))
  }, [db.assets])

  const workflowSummaryData = useMemo(() => {
    const map: Record<string, number> = {}
    db.workflowTasks.forEach((t) => {
      map[t.status] = (map[t.status] || 0) + 1
    })
    return Object.entries(map).map(([status, count]) => ({ status, count }))
  }, [db.workflowTasks])

  const roleFocusNote = useMemo(() => {
    switch (currentUser?.role) {
      case 'Finance Manager':
      case 'Finance Officer':
        return 'Finance Focus: Review pending GL journals, AP invoices, and budget variance.'
      case 'HR Manager':
      case 'HR Officer':
      case 'Payroll Approver':
        return 'People & Payroll Focus: Monitor headcount, pending leave approvals, and November payroll sign-off.'
      case 'Procurement Manager':
      case 'Procurement Officer':
        return 'Supply Chain Focus: Track open purchase orders, low-stock items, and expiring supplier contracts.'
      case 'Treasury Officer':
        return 'Treasury Focus: Monitor bank liquidity, payment batch approvals, and statement matching.'
      case 'Auditor':
      case 'Risk Manager':
        return 'Assurance Focus: Track high-score enterprise risks, open audit findings, and compliance due dates.'
      default:
        return 'Enterprise Overview: Live operational KPIs derived from persistent demonstration data.'
    }
  }, [currentUser?.role])

  const kpiCards = [
    { label: 'Total Employees', value: kpis.activeEmployees.toLocaleString(), icon: Users, to: '/hr', sub: 'Active workforce' },
    { label: 'Active Suppliers', value: kpis.activeSuppliers.toLocaleString(), icon: Package, to: '/procurement', sub: 'Approved vendors' },
    { label: 'Total Assets', value: kpis.totalAssets.toLocaleString(), icon: Building2, to: '/assets', sub: 'Capitalized register' },
    { label: 'Monthly Revenue', value: formatCompactCurrency(kpis.monthlyRevenue, sym), icon: TrendingUp, to: '/finance', sub: 'Latest period' },
    { label: 'Monthly Expenses', value: formatCompactCurrency(kpis.monthlyExpenses, sym), icon: CreditCard, to: '/finance', sub: 'Latest period' },
    { label: 'Available Cash', value: formatCompactCurrency(kpis.totalCash, sym), icon: Wallet, to: '/treasury', sub: `${db.bankAccounts.length} bank accounts` },
    { label: 'Budget Utilisation', value: `${kpis.budgetUtil}%`, icon: DollarSign, to: '/finance', sub: 'FY2026 actual / plan' },
    { label: 'Pending Approvals', value: kpis.pendingApprovals.toLocaleString(), icon: CheckSquare, to: '/workflow', sub: 'Workflow queue' },
    { label: 'Open Audit Findings', value: kpis.openFindings.toLocaleString(), icon: ShieldAlert, to: '/risk-audit', sub: 'Assurance tracking' },
    { label: 'Outstanding POs', value: kpis.openPOs.toLocaleString(), icon: CalendarClock, to: '/procurement', sub: 'Open commitments' },
  ]

  const expiringContracts = db.contracts.filter((c) => c.status === 'Expiring Soon').slice(0, 5)
  const latestPayroll = db.payrollRuns[0]
  const lowStockItems = db.inventoryItems.filter((i) => i.quantityOnHand <= i.reorderLevel)

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Executive Dashboard — ${currentUser?.role}`}
        description={roleFocusNote}
        breadcrumbs={[{ label: 'Nexora Enterprise' }, { label: 'Executive Dashboard' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-48 h-8 text-xs"
            >
              <option value="ALL">All Departments</option>
              {db.config.departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
            <Select
              value={monthsRange}
              onChange={(e) => setMonthsRange(e.target.value as '6' | '12')}
              className="w-36 h-8 text-xs"
            >
              <option value="12">Last 12 Months</option>
              <option value="6">Last 6 Months</option>
            </Select>
          </div>
        }
      />

      {/* 10 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpiCards.map((k) => {
          const Icon = k.icon
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => navigate(k.to)}
              className="group text-left rounded-lg border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-[#0f4c81]/50 hover:shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium truncate">{k.label}</span>
                <Icon className="h-4 w-4 text-[#0f4c81] opacity-80 group-hover:opacity-100 shrink-0" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl font-bold text-slate-900 tabular-nums">{k.value}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#0f4c81]" />
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{k.sub}</div>
            </button>
          )
        })}
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Monthly Income vs Expenses ({sym})</CardTitle>
            <button onClick={() => navigate('/finance')} className="text-xs text-[#0f4c81] hover:underline cursor-pointer">
              Open Finance →
            </button>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financialSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
                <Tooltip formatter={(val: number) => formatCurrency(val, sym)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" name="Revenue" fill="#0f4c81" radius={[3, 3, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#0d9488" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Cash Flow Trend ({sym})</CardTitle>
            <button onClick={() => navigate('/treasury')} className="text-xs text-[#0f4c81] hover:underline cursor-pointer">
              Open Treasury →
            </button>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={financialSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
                <Tooltip formatter={(val: number) => formatCurrency(val, sym)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="cashInflow" name="Cash Inflow" stroke="#0f4c81" fill="#0f4c81" fillOpacity={0.14} />
                <Area type="monotone" dataKey="cashOutflow" name="Cash Outflow" stroke="#0d9488" fill="#0d9488" fillOpacity={0.14} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Charts Grid (Budget vs Actual, Dept Expenditure, Headcount, Procurement, Assets, Workflow) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Department Budget vs Actual ({sym}K)</CardTitle>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptSpendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Allocated" fill="#94a3b8" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Actual" fill="#0f4c81" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Employee Headcount by Department</CardTitle>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={headcountData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="Employees" fill="#0d9488" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Procurement Spend by Category</CardTitle>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={procurementSpendData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={72} label={{ fontSize: 10 }}>
                  {procurementSpendData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => formatCurrency(val, sym)} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Asset Distribution by Category</CardTitle>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={assetDistData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={72}>
                  {assetDistData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Workflow Summary</CardTitle>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workflowSummaryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Tasks" fill="#3b82f6" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expense vs Budget Threshold</CardTitle>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={financialSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
                <Tooltip formatter={(val: number) => formatCurrency(val, sym)} />
                <Area type="monotone" dataKey="budget" name="Monthly Budget" stroke="#64748b" fill="#cbd5e1" fillOpacity={0.25} />
                <Area type="monotone" dataKey="expenses" name="Actual Expenses" stroke="#0f4c81" fill="#0f4c81" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Operational Widgets Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pending My Approvals */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Pending Approvals Queue</CardTitle>
            <button onClick={() => navigate('/workflow')} className="text-xs text-[#0f4c81] hover:underline cursor-pointer">
              View All ({kpis.pendingApprovals})
            </button>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {db.workflowTasks
              .filter((t) => t.status === 'Pending')
              .slice(0, 5)
              .map((t) => (
                <div
                  key={t.id}
                  onClick={() => navigate('/workflow')}
                  className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 cursor-pointer"
                >
                  <div className="min-w-0 pr-3">
                    <div className="text-xs font-medium text-slate-900 truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {t.requestedBy} • Due {formatDate(t.dueDate)}
                    </div>
                  </div>
                  <StatusBadge status={t.isOverdue ? 'Overdue' : 'Pending'} />
                </div>
              ))}
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Financial Transactions</CardTitle>
            <button onClick={() => navigate('/finance')} className="text-xs text-[#0f4c81] hover:underline cursor-pointer">
              Ledger →
            </button>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {db.transactions.slice(0, 5).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between px-5 py-3">
                <div className="min-w-0 pr-3">
                  <div className="text-xs font-medium text-slate-900 truncate">{tx.counterparty}</div>
                  <div className="text-[11px] text-slate-500">
                    {tx.reference} • {tx.type}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(tx.amount, sym)}
                  </div>
                  <StatusBadge status={tx.status} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Critical Alerts & Expirations */}
        <Card>
          <CardHeader>
            <CardTitle>Critical Alerts &amp; Operational Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div
              onClick={() => navigate('/payroll')}
              className="flex items-start gap-2.5 rounded-md border border-slate-200 bg-slate-50 p-3 cursor-pointer hover:border-[#0f4c81]/40"
            >
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-900">
                  Payroll Status: {latestPayroll?.periodLabel} ({latestPayroll?.status})
                </div>
                <div className="text-slate-600 mt-0.5">
                  Net Disbursement: {formatCurrency(latestPayroll?.totalNet || 0, sym)} •{' '}
                  {latestPayroll?.exceptionsCount || 0} exceptions flagged
                </div>
              </div>
            </div>

            <div
              onClick={() => navigate('/procurement')}
              className="flex items-start gap-2.5 rounded-md border border-slate-200 bg-slate-50 p-3 cursor-pointer hover:border-[#0f4c81]/40"
            >
              <FileWarning className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-900">
                  {lowStockItems.length} Inventory SKUs Below Reorder Level
                </div>
                <div className="text-slate-600 mt-0.5">
                  {expiringContracts.length} supplier contracts expiring soon
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Recent Audit Activity
              </div>
              <div className="space-y-1.5">
                {db.auditTrail.slice(0, 3).map((a) => (
                  <div key={a.id} className="flex items-center justify-between text-[11px] text-slate-600">
                    <span className="truncate pr-2">
                      <strong>{a.user}</strong>: {a.action}
                    </span>
                    <span className="text-slate-400 shrink-0">{a.recordRef}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
