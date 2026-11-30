import type { ModuleKey, PermissionAction, UserRole } from '@/types/erp'

type ModulePerms = Partial<Record<ModuleKey, PermissionAction[]>>

const ALL_ACTIONS: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'submit',
  'approve',
  'reject',
  'export',
  'configure',
]

const VIEW_EXPORT: PermissionAction[] = ['view', 'export']
const STANDARD_MAKER: PermissionAction[] = ['view', 'create', 'edit', 'submit', 'export']
const FULL_MANAGER: PermissionAction[] = ['view', 'create', 'edit', 'submit', 'approve', 'reject', 'export']

export const ROLE_PERMISSIONS: Record<UserRole, ModulePerms> = {
  'System Administrator': {
    dashboard: ALL_ACTIONS,
    finance: ALL_ACTIONS,
    hr: ALL_ACTIONS,
    payroll: ALL_ACTIONS,
    performance: ALL_ACTIONS,
    procurement: ALL_ACTIONS,
    treasury: ALL_ACTIONS,
    risk: ALL_ACTIONS,
    audit: ALL_ACTIONS,
    workflow: ALL_ACTIONS,
    documents: ALL_ACTIONS,
    assets: ALL_ACTIONS,
    logistics: ALL_ACTIONS,
    reports: ALL_ACTIONS,
    integrations: ALL_ACTIONS,
    administration: ALL_ACTIONS,
  },
  Executive: {
    dashboard: VIEW_EXPORT,
    finance: ['view', 'approve', 'reject', 'export'],
    hr: VIEW_EXPORT,
    payroll: ['view', 'approve', 'reject', 'export'],
    performance: ['view', 'approve', 'export'],
    procurement: ['view', 'approve', 'reject', 'export'],
    treasury: ['view', 'approve', 'reject', 'export'],
    risk: VIEW_EXPORT,
    audit: VIEW_EXPORT,
    workflow: ['view', 'approve', 'reject'],
    documents: VIEW_EXPORT,
    assets: VIEW_EXPORT,
    logistics: VIEW_EXPORT,
    reports: VIEW_EXPORT,
    integrations: ['view'],
  },
  'Finance Manager': {
    dashboard: VIEW_EXPORT,
    finance: [...FULL_MANAGER, 'configure'],
    treasury: ['view', 'approve', 'reject', 'export'],
    payroll: ['view', 'approve', 'export'],
    procurement: ['view', 'approve', 'export'],
    assets: ['view', 'approve', 'export'],
    workflow: ['view', 'approve', 'reject'],
    documents: STANDARD_MAKER,
    reports: VIEW_EXPORT,
    integrations: ['view', 'edit'],
  },
  'Finance Officer': {
    dashboard: ['view'],
    finance: STANDARD_MAKER,
    treasury: ['view', 'create', 'submit'],
    procurement: ['view'],
    assets: ['view', 'create', 'edit'],
    workflow: ['view', 'create', 'submit'],
    documents: STANDARD_MAKER,
    reports: VIEW_EXPORT,
  },
  'HR Manager': {
    dashboard: VIEW_EXPORT,
    hr: [...FULL_MANAGER, 'configure'],
    payroll: ['view', 'create', 'edit', 'submit', 'export'],
    performance: [...FULL_MANAGER, 'configure'],
    workflow: ['view', 'approve', 'reject'],
    documents: FULL_MANAGER,
    reports: VIEW_EXPORT,
  },
  'HR Officer': {
    dashboard: ['view'],
    hr: STANDARD_MAKER,
    payroll: ['view', 'create', 'edit', 'submit'],
    performance: STANDARD_MAKER,
    workflow: ['view', 'submit'],
    documents: STANDARD_MAKER,
    reports: VIEW_EXPORT,
  },
  'Payroll Approver': {
    dashboard: ['view'],
    hr: ['view'],
    payroll: ['view', 'approve', 'reject', 'export'],
    finance: ['view'],
    treasury: ['view'],
    workflow: ['view', 'approve', 'reject'],
    reports: VIEW_EXPORT,
  },
  'Procurement Manager': {
    dashboard: VIEW_EXPORT,
    procurement: [...FULL_MANAGER, 'configure'],
    finance: ['view'],
    assets: ['view', 'create', 'edit'],
    logistics: FULL_MANAGER,
    workflow: ['view', 'approve', 'reject'],
    documents: FULL_MANAGER,
    reports: VIEW_EXPORT,
    integrations: ['view', 'edit'],
  },
  'Procurement Officer': {
    dashboard: ['view'],
    procurement: STANDARD_MAKER,
    logistics: STANDARD_MAKER,
    assets: ['view', 'create'],
    workflow: ['view', 'submit'],
    documents: STANDARD_MAKER,
    reports: VIEW_EXPORT,
    integrations: ['view'],
  },
  'Treasury Officer': {
    dashboard: VIEW_EXPORT,
    treasury: [...FULL_MANAGER, 'configure'],
    finance: ['view', 'create', 'edit', 'export'],
    payroll: ['view'],
    workflow: ['view', 'approve', 'reject'],
    documents: STANDARD_MAKER,
    reports: VIEW_EXPORT,
    integrations: ['view', 'edit'],
  },
  'Risk Manager': {
    dashboard: VIEW_EXPORT,
    risk: [...FULL_MANAGER, 'configure'],
    audit: ['view', 'create', 'edit', 'submit', 'export'],
    finance: ['view'],
    procurement: ['view'],
    workflow: ['view', 'approve', 'reject'],
    documents: FULL_MANAGER,
    reports: VIEW_EXPORT,
  },
  Auditor: {
    dashboard: VIEW_EXPORT,
    finance: VIEW_EXPORT,
    hr: ['view'],
    payroll: VIEW_EXPORT,
    procurement: VIEW_EXPORT,
    treasury: VIEW_EXPORT,
    risk: VIEW_EXPORT,
    audit: [...FULL_MANAGER, 'configure'],
    workflow: ['view'],
    documents: VIEW_EXPORT,
    assets: VIEW_EXPORT,
    reports: VIEW_EXPORT,
    integrations: ['view'],
    administration: ['view'],
  },
  'Department Manager': {
    dashboard: VIEW_EXPORT,
    hr: ['view', 'approve', 'reject'],
    performance: FULL_MANAGER,
    procurement: ['view', 'create', 'submit', 'approve', 'reject'],
    finance: ['view'],
    assets: ['view', 'create', 'submit'],
    logistics: ['view', 'create', 'submit'],
    workflow: ['view', 'approve', 'reject'],
    documents: STANDARD_MAKER,
    reports: VIEW_EXPORT,
  },
  Employee: {
    dashboard: ['view'],
    hr: ['view', 'create', 'submit'],
    performance: ['view', 'edit', 'submit'],
    procurement: ['view', 'create', 'submit'],
    workflow: ['view'],
    documents: ['view', 'create'],
    assets: ['view'],
  },
}

export function hasPermission(
  role: UserRole | undefined,
  module: ModuleKey,
  action: PermissionAction = 'view'
): boolean {
  if (!role) return false
  const roleMap = ROLE_PERMISSIONS[role]
  if (!roleMap) return false
  const allowed = roleMap[module]
  if (!allowed) return false
  return allowed.includes(action)
}

export function getAccessibleModules(role: UserRole | undefined): ModuleKey[] {
  if (!role) return []
  const roleMap = ROLE_PERMISSIONS[role]
  return (Object.keys(roleMap) as ModuleKey[]).filter((m) =>
    (roleMap[m] || []).includes('view')
  )
}

export const ALL_ROLES: UserRole[] = Object.keys(ROLE_PERMISSIONS) as UserRole[]
