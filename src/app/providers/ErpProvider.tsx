import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type {
  AppNotification,
  Appraisal,
  AssetRecord,
  AuditFinding,
  AuditLogEntry,
  Contract,
  DemoUser,
  DocumentRecord,
  Employee,
  ErpDatabase,
  IncidentRecord,
  InventoryItem,
  JournalEntry,
  LeaveRequest,
  LogisticsShipment,
  MaintenanceRecord,
  ModuleKey,
  OrgConfig,
  PaymentBatch,
  PayrollRule,
  PayrollRun,
  PerformanceCycle,
  PerformanceGoal,
  PermissionAction,
  PurchaseOrder,
  Requisition,
  RiskItem,
  Supplier,
  SupplierInvoice,
  UserRole,
  VehicleRecord,
  WorkflowTask,
} from '@/types/erp'
import {
  loadDatabase,
  loadSession,
  resetDatabase,
  saveDatabase,
  saveSession,
} from '@/services/storage/erpStorage'
import { hasPermission } from '@/services/permissions/rbac'
import { generateId } from '@/lib/utils'

export interface ToastMessage {
  id: string
  title: string
  description?: string
  variant: 'success' | 'error' | 'info' | 'warning'
}

interface ErpContextValue {
  db: ErpDatabase
  currentUser: DemoUser | null
  toasts: ToastMessage[]
  dismissToast: (id: string) => void
  notifyToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void
  can: (module: ModuleKey, action?: PermissionAction) => boolean
  loginAsUser: (userId: string) => void
  switchRole: (role: UserRole) => void
  logout: () => void
  resetAllDemoData: () => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void

  // Finance
  createJournalEntry: (
    payload: Omit<
      JournalEntry,
      'id' | 'reference' | 'status' | 'createdBy' | 'approvalHistory' | 'attachments'
    >
  ) => boolean
  advanceJournalStatus: (id: string, nextStatus: JournalEntry['status'], comment?: string) => boolean
  reverseJournalEntry: (id: string) => boolean
  registerSupplierInvoice: (payload: {
    supplierId: string
    poId?: string
    department: string
    dueDate: string
    amount: number
    taxAmount: number
    description: string
  }) => void
  advanceSupplierInvoice: (id: string, nextStatus: SupplierInvoice['status']) => void
  autoMatchBankStatements: () => void
  manualMatchBankLine: (lineId: string, txRef: string) => void

  // HR & Payroll
  createEmployee: (
    payload: Omit<Employee, 'id' | 'employeeNumber' | 'fullName' | 'history' | 'documents'>
  ) => void
  updateEmployee: (id: string, patch: Partial<Employee>) => void
  submitLeaveRequest: (payload: {
    employeeId: string
    leaveType: LeaveRequest['leaveType']
    startDate: string
    endDate: string
    days: number
    reason: string
  }) => void
  reviewLeaveRequest: (id: string, decision: 'Approved' | 'Rejected', notes?: string) => void
  updatePayrollRule: (id: string, ratePercent: number, fixedAmount: number, active: boolean) => void
  createPayrollRun: (periodLabel: string, periodStart: string, periodEnd: string) => void
  advancePayrollRun: (id: string, nextStatus: PayrollRun['status']) => boolean

  // Performance
  createPerformanceCycle: (title: string, year: string, startDate: string, endDate: string) => void
  createPerformanceGoal: (payload: {
    cycleId: string
    employeeId: string
    title: string
    kpiMetric: string
    targetValue: string
    weight: number
  }) => void
  updateGoalProgress: (id: string, progressPercent: number, currentValue: string, selfComments?: string) => void
  createAppraisal: (payload: {
    cycleId: string
    employeeId: string
    overallScore: number
    recommendedTraining: string
    incentiveRecommended: boolean
    incentiveAmount: number
  }) => void
  approveAppraisal: (id: string) => void

  // Procurement & Supply Chain
  createSupplier: (payload: Omit<Supplier, 'id' | 'code' | 'totalSpend'>) => void
  updateSupplierStatus: (id: string, status: Supplier['status']) => void
  createRequisition: (payload: {
    title: string
    department: string
    requiredDate: string
    items: { name: string; quantity: number; unitPrice: number }[]
    justification: string
  }) => void
  updateRequisitionStatus: (id: string, status: Requisition['status']) => void
  convertRequisitionToPO: (reqId: string, supplierId: string) => void
  createPurchaseOrder: (payload: {
    supplierId: string
    department: string
    deliveryDate: string
    items: { itemId?: string; name: string; quantity: number; unitPrice: number }[]
  }) => void
  advancePurchaseOrder: (id: string, nextStatus: PurchaseOrder['status']) => void
  receivePurchaseOrderGoods: (poId: string, receivedUnits: number) => void
  createContract: (payload: Omit<Contract, 'id' | 'contractNumber'>) => void
  adjustInventoryStock: (itemId: string, delta: number, type: 'Receipt' | 'Issue' | 'Adjustment', notes: string) => void

  // Treasury
  createPaymentBatchFromInvoices: (title: string, bankAccountId: string, invoiceIds: string[]) => boolean
  advancePaymentBatch: (id: string, nextStatus: PaymentBatch['status']) => boolean

  // Risk, Compliance & Audit
  createRiskItem: (payload: Omit<RiskItem, 'id' | 'riskCode' | 'score'>) => void
  updateRiskStatus: (id: string, status: RiskItem['status']) => void
  createAuditFinding: (payload: Omit<AuditFinding, 'id' | 'findingNumber' | 'status'>) => void
  advanceAuditFinding: (id: string, nextStatus: AuditFinding['status'], evidenceNotes?: string) => void
  createIncident: (payload: Omit<IncidentRecord, 'id' | 'incidentNumber' | 'status'>) => void
  updateIncidentStatus: (id: string, status: IncidentRecord['status'], resolutionNotes?: string) => void

  // Workflow Engine
  actOnWorkflowTask: (
    taskId: string,
    action: 'Approved' | 'Rejected' | 'Returned',
    comment: string
  ) => void

  // Documents
  uploadDocumentSimulation: (payload: {
    title: string
    folder: string
    category: string
    linkedModule: string
    linkedRecordRef?: string
    tags: string[]
    mimeLabel: string
  }) => void
  addDocumentVersion: (docId: string, notes: string) => void

  // Assets & Logistics
  createAsset: (payload: {
    name: string
    category: string
    serialNumber: string
    acquisitionValue: number
    location: string
    department: string
    assignedEmployeeId?: string
  }) => void
  updateAssetStatus: (id: string, status: AssetRecord['status'], note: string) => void
  runDepreciationSimulation: () => void
  createMaintenanceTicket: (payload: {
    assetId: string
    type: MaintenanceRecord['type']
    description: string
    technician: string
    scheduledDate: string
    cost: number
  }) => void
  completeMaintenanceTicket: (id: string) => void
  createVehicle: (payload: Omit<VehicleRecord, 'id'>) => void
  createShipment: (payload: Omit<LogisticsShipment, 'id' | 'shipmentNumber' | 'status'>) => void
  updateShipmentStatus: (id: string, status: LogisticsShipment['status']) => void

  // Integrations & Admin
  retryIntegration: (id: string) => void
  triggerIntegrationSync: (id: string) => void
  createUser: (payload: Omit<DemoUser, 'id' | 'lastLogin'>) => void
  updateUserRoleAndStatus: (id: string, role: UserRole, active: boolean) => void
  updateOrgConfig: (patch: Partial<OrgConfig>) => void
  simulateBackupNow: () => void
}

const ErpContext = createContext<ErpContextValue | null>(null)

export function ErpProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<ErpDatabase>(() => loadDatabase())
  const [currentUser, setCurrentUser] = useState<DemoUser | null>(() => {
    const sess = loadSession()
    if (!sess) return null
    const initialDb = loadDatabase()
    return initialDb.users.find((u) => u.id === sess.userId && u.active) || null
  })
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => {
    saveDatabase(db)
  }, [db])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const notifyToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      const id = generateId('TST')
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 4200)
    },
    []
  )

  const appendAudit = (
    draft: ErpDatabase,
    action: string,
    module: string,
    recordRef: string,
    previousValue: string,
    newValue: string
  ): ErpDatabase => {
    const entry: AuditLogEntry = {
      id: generateId('AUDL'),
      timestamp: new Date().toISOString(),
      user: currentUser?.fullName || 'System',
      role: currentUser?.role || 'System',
      action,
      module,
      recordRef,
      previousValue,
      newValue,
    }
    return {
      ...draft,
      auditTrail: [entry, ...draft.auditTrail].slice(0, 300),
    }
  }

  const pushNotification = (
    draft: ErpDatabase,
    title: string,
    message: string,
    type: AppNotification['type'],
    module: string,
    link?: string
  ): ErpDatabase => {
    const n: AppNotification = {
      id: generateId('NTF'),
      title,
      message,
      type,
      module,
      link,
      read: false,
      timestamp: new Date().toISOString(),
    }
    return {
      ...draft,
      notifications: [n, ...draft.notifications].slice(0, 50),
    }
  }

  const mutate = useCallback(
    (updater: (prev: ErpDatabase) => ErpDatabase) => {
      setDb((prev) => updater(prev))
    },
    []
  )

  const can = useCallback(
    (module: ModuleKey, action: PermissionAction = 'view') => {
      return hasPermission(currentUser?.role, module, action)
    },
    [currentUser]
  )

  // Auth Actions
  const loginAsUser = useCallback(
    (userId: string) => {
      const target = db.users.find((u) => u.id === userId)
      if (!target || !target.active) {
        notifyToast('Account Inactive', 'This demo account is currently deactivated.', 'error')
        return
      }
      const now = new Date().toISOString()
      setCurrentUser({ ...target, lastLogin: now })
      saveSession({ userId: target.id, loginAt: now })
      mutate((prev) => {
        const updated = {
          ...prev,
          users: prev.users.map((u) => (u.id === target.id ? { ...u, lastLogin: now } : u)),
        }
        return appendAudit(
          {
            ...updated,
          },
          'Demo Login (Simulated)',
          'Authentication',
          target.username,
          'Signed Out',
          `Signed in as ${target.role}`
        )
      })
      notifyToast(`Signed in as ${target.fullName}`, `Active role: ${target.role}`, 'info')
    },
    [db.users, mutate, notifyToast]
  )

  const switchRole = useCallback(
    (role: UserRole) => {
      const target = db.users.find((u) => u.role === role && u.active)
      if (target) {
        loginAsUser(target.id)
      }
    },
    [db.users, loginAsUser]
  )

  const logout = useCallback(() => {
    if (currentUser) {
      mutate((prev) =>
        appendAudit(prev, 'Demo Logout', 'Authentication', currentUser.username, currentUser.role, 'Signed Out')
      )
    }
    setCurrentUser(null)
    saveSession(null)
  }, [currentUser, mutate])

  const resetAllDemoData = useCallback(() => {
    const fresh = resetDatabase()
    setDb(fresh)
    if (currentUser) {
      const matched = fresh.users.find((u) => u.role === currentUser.role) || fresh.users[0]
      setCurrentUser(matched)
      saveSession({ userId: matched.id, loginAt: new Date().toISOString() })
    }
    notifyToast('Demo Data Reset', 'All records restored to initial fictional baseline.', 'info')
  }, [currentUser, notifyToast])

  const markNotificationRead = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }))
    },
    [mutate]
  )

  const markAllNotificationsRead = useCallback(() => {
    mutate((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }))
  }, [mutate])

  // --- FINANCE ---
  const createJournalEntry: ErpContextValue['createJournalEntry'] = useCallback(
    (payload) => {
      if (Math.abs(payload.totalDebit - payload.totalCredit) > 0.01 || payload.totalDebit <= 0) {
        notifyToast('Unbalanced Journal', 'Total Debits must equal Total Credits and exceed 0.', 'error')
        return false
      }
      const id = generateId('JRN')
      const reference = `JE-2026-${String(db.journalEntries.length + 1).padStart(4, '0')}`
      const actor = currentUser?.fullName || 'Finance Officer'
      const entry: JournalEntry = {
        ...payload,
        id,
        reference,
        status: 'Draft',
        createdBy: actor,
        attachments: [],
        approvalHistory: [
          {
            actor,
            role: currentUser?.role || 'Finance Officer',
            action: 'Created',
            comment: 'Journal entry created in General Ledger',
            timestamp: new Date().toISOString(),
          },
        ],
      }
      mutate((prev) =>
        appendAudit(
          { ...prev, journalEntries: [entry, ...prev.journalEntries] },
          'Created Journal Entry',
          'Finance',
          reference,
          'None',
          `Draft (${payload.totalDebit})`
        )
      )
      notifyToast('Journal Created', `${reference} saved as Draft.`)
      return true
    },
    [currentUser, db.journalEntries.length, mutate, notifyToast]
  )

  const advanceJournalStatus: ErpContextValue['advanceJournalStatus'] = useCallback(
    (id, nextStatus, comment = '') => {
      const target = db.journalEntries.find((j) => j.id === id)
      if (!target) return false
      if (
        nextStatus === 'Posted' &&
        (Math.abs(target.totalDebit - target.totalCredit) > 0.01 || target.totalDebit <= 0)
      ) {
        notifyToast('Posting Blocked', 'Unbalanced journal entries cannot be posted to the General Ledger.', 'error')
        return false
      }

      const actor = currentUser?.fullName || 'Finance Manager'
      const now = new Date().toISOString()

      mutate((prev) => {
        let updatedAccounts = prev.accounts
        let updatedTxs = prev.transactions
        let updatedIntegrations = prev.integrations
        let updatedTasks = prev.workflowTasks

        if (nextStatus === 'Submitted') {
          const task: WorkflowTask = {
            id: generateId('WFT'),
            title: `Approval Required: Journal Entry (${target.reference})`,
            module: 'Finance',
            recordType: 'Journal Entry',
            recordId: target.id,
            recordRef: target.reference,
            stage: 'Finance Review',
            assignedRole: 'Finance Manager',
            assignedTo: 'Elena Mercer',
            requestedBy: actor,
            dueDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
            slaHours: 48,
            isOverdue: false,
            status: 'Pending',
            amount: target.totalDebit,
            comments: [{ actor, role: currentUser?.role || 'Officer', action: 'Submitted', comment: comment || 'Ready for review', timestamp: now }],
            createdAt: now,
          }
          updatedTasks = [task, ...updatedTasks]
        }

        if (nextStatus === 'Posted') {
          // Update Chart of Accounts balances & create GL transaction
          updatedAccounts = prev.accounts.map((acc) => {
            const delta = target.lines
              .filter((l) => l.accountCode === acc.code)
              .reduce((sum, l) => sum + (l.debit - l.credit), 0)
            return delta !== 0 ? { ...acc, balance: acc.balance + delta } : acc
          })
          updatedTxs = [
            {
              id: generateId('TX'),
              reference: `FIN-${target.reference}`,
              date: target.date,
              type: 'Expense',
              accountCode: target.lines[0]?.accountCode || '5100',
              department: target.department,
              counterparty: target.description,
              amount: target.totalDebit,
              status: 'Posted',
              moduleRef: target.reference,
            },
            ...prev.transactions,
          ]
          // Banking Integration Workflow E: queue posting with duplicate protection
          updatedIntegrations = prev.integrations.map((intg) => {
            if (intg.id !== 'INT-BANK') return intg
            const isDup = intg.logs.some((l) => l.reference === target.reference)
            return {
              ...intg,
              lastSync: now,
              messagesProcessed: intg.messagesProcessed + 1,
              logs: [
                {
                  id: generateId('IL'),
                  timestamp: now,
                  direction: 'Outbound' as const,
                  reference: target.reference,
                  status: (isDup ? 'Duplicate Blocked' : 'Success') as 'Duplicate Blocked' | 'Success',
                  message: isDup
                    ? 'Duplicate posting blocked by simulated banking idempotency check.'
                    : `GL posting ${target.reference} queued and acknowledged by Existing Banking Platform (Simulated).`,
                },
                ...intg.logs,
              ].slice(0, 30),
            }
          })
        }

        const nextDb: ErpDatabase = {
          ...prev,
          accounts: updatedAccounts,
          transactions: updatedTxs,
          integrations: updatedIntegrations,
          workflowTasks: updatedTasks,
          journalEntries: prev.journalEntries.map((j) =>
            j.id === id
              ? {
                  ...j,
                  status: nextStatus,
                  approvedBy: nextStatus === 'Approved' || nextStatus === 'Posted' ? actor : j.approvedBy,
                  postedAt: nextStatus === 'Posted' ? now : j.postedAt,
                  approvalHistory: [
                    ...j.approvalHistory,
                    {
                      actor,
                      role: currentUser?.role || 'User',
                      action: nextStatus,
                      comment: comment || `Moved to ${nextStatus}`,
                      timestamp: now,
                    },
                  ],
                }
              : j
          ),
        }
        return appendAudit(nextDb, `Journal ${nextStatus}`, 'Finance', target.reference, target.status, nextStatus)
      })
      notifyToast(`Journal ${target.reference}`, `Status updated to ${nextStatus}.`)
      return true
    },
    [currentUser, db.journalEntries, mutate, notifyToast]
  )

  const reverseJournalEntry = useCallback(
    (id: string) => {
      const target = db.journalEntries.find((j) => j.id === id)
      if (!target || target.status !== 'Posted') return false
      const revRef = `REV-${target.reference}`
      const actor = currentUser?.fullName || 'Finance Manager'
      const now = new Date().toISOString()
      const revEntry: JournalEntry = {
        ...target,
        id: generateId('JRN'),
        reference: revRef,
        date: now.slice(0, 10),
        description: `Reversal of ${target.reference}: ${target.description}`,
        status: 'Posted',
        lines: target.lines.map((l) => ({
          ...l,
          id: generateId('JL'),
          debit: l.credit,
          credit: l.debit,
        })),
        createdBy: actor,
        approvedBy: actor,
        postedAt: now,
        sourceModule: 'GL Reversal',
        sourceRef: target.reference,
        approvalHistory: [
          { actor, role: currentUser?.role || 'Manager', action: 'Reversed', comment: `Reversed ${target.reference}`, timestamp: now },
        ],
      }
      mutate((prev) => {
        const nextDb: ErpDatabase = {
          ...prev,
          journalEntries: [
            revEntry,
            ...prev.journalEntries.map((j) => (j.id === id ? { ...j, status: 'Reversed' as const } : j)),
          ],
        }
        return appendAudit(nextDb, 'Reversed Journal Entry', 'Finance', target.reference, 'Posted', `Reversed via ${revRef}`)
      })
      notifyToast('Journal Reversed', `Created offsetting reversal entry ${revRef}.`, 'info')
      return true
    },
    [currentUser, db.journalEntries, mutate, notifyToast]
  )

  const registerSupplierInvoice: ErpContextValue['registerSupplierInvoice'] = useCallback(
    (payload) => {
      const sup = db.suppliers.find((s) => s.id === payload.supplierId)
      const po = payload.poId ? db.purchaseOrders.find((p) => p.id === payload.poId) : undefined
      const invNum = `INV-AP-${String(5100 + db.supplierInvoices.length + 1)}`
      const inv: SupplierInvoice = {
        id: generateId('SINV'),
        invoiceNumber: invNum,
        supplierId: payload.supplierId,
        supplierName: sup?.name || 'Unknown Supplier',
        poId: po?.id,
        poNumber: po?.poNumber,
        department: payload.department,
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: payload.dueDate,
        amount: payload.amount,
        taxAmount: payload.taxAmount,
        totalAmount: payload.amount + payload.taxAmount,
        paidAmount: 0,
        status: 'Submitted',
        description: payload.description,
      }
      mutate((prev) =>
        appendAudit(
          { ...prev, supplierInvoices: [inv, ...prev.supplierInvoices] },
          'Registered Supplier Invoice',
          'Accounts Payable',
          invNum,
          'New',
          `Submitted ($${inv.totalAmount})`
        )
      )
      notifyToast('Supplier Invoice Registered', `${invNum} submitted for validation.`)
    },
    [db.purchaseOrders, db.supplierInvoices.length, db.suppliers, mutate, notifyToast]
  )

  const advanceSupplierInvoice: ErpContextValue['advanceSupplierInvoice'] = useCallback(
    (id, nextStatus) => {
      const inv = db.supplierInvoices.find((i) => i.id === id)
      if (!inv) return
      const actor = currentUser?.fullName || 'Finance Manager'
      const now = new Date().toISOString()
      mutate((prev) => {
        let journals = prev.journalEntries
        let txs = prev.transactions
        let glJournalId = inv.glJournalId
        if (nextStatus === 'Approved' && !inv.glJournalId) {
          const jId = generateId('JRN')
          const jRef = `JE-AP-${String(prev.journalEntries.length + 1).padStart(4, '0')}`
          glJournalId = jId
          journals = [
            {
              id: jId,
              reference: jRef,
              date: now.slice(0, 10),
              description: `AP Accrual — ${inv.invoiceNumber} (${inv.supplierName})`,
              department: inv.department,
              status: 'Posted',
              lines: [
                { id: generateId('JL'), accountCode: '5100', accountName: 'Procurement & Supplies Expense', description: inv.description, debit: inv.totalAmount, credit: 0 },
                { id: generateId('JL'), accountCode: '2010', accountName: 'Accounts Payable Control', description: inv.supplierName, debit: 0, credit: inv.totalAmount },
              ],
              totalDebit: inv.totalAmount,
              totalCredit: inv.totalAmount,
              createdBy: actor,
              approvedBy: actor,
              postedAt: now,
              sourceModule: 'Accounts Payable',
              sourceRef: inv.invoiceNumber,
              attachments: [],
              approvalHistory: [{ actor, role: currentUser?.role || 'Manager', action: 'Auto-Posted', comment: 'Generated on AP Invoice Approval', timestamp: now }],
            },
            ...journals,
          ]
          txs = [
            {
              id: generateId('TX'),
              reference: `AP-${inv.invoiceNumber}`,
              date: now.slice(0, 10),
              type: 'Expense',
              accountCode: '2010',
              department: inv.department,
              counterparty: inv.supplierName,
              amount: inv.totalAmount,
              status: 'Posted',
              moduleRef: inv.invoiceNumber,
            },
            ...txs,
          ]
        }
        const nextDb: ErpDatabase = {
          ...prev,
          journalEntries: journals,
          transactions: txs,
          supplierInvoices: prev.supplierInvoices.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: nextStatus,
                  validatedBy: nextStatus === 'Reviewed' ? actor : item.validatedBy,
                  approvedBy: nextStatus === 'Approved' ? actor : item.approvedBy,
                  glJournalId,
                }
              : item
          ),
        }
        return appendAudit(nextDb, `Invoice ${nextStatus}`, 'Accounts Payable', inv.invoiceNumber, inv.status, nextStatus)
      })
      notifyToast(`Invoice ${inv.invoiceNumber}`, `Status updated to ${nextStatus}.`)
    },
    [currentUser, db.supplierInvoices, mutate, notifyToast]
  )

  const autoMatchBankStatements = useCallback(() => {
    let matchedCount = 0
    mutate((prev) => {
      const updated = prev.bankStatementLines.map((line) => {
        if (line.status !== 'Unmatched') return line
        const match = prev.transactions.find((t) => Math.abs(t.amount - line.amount) < 1)
        if (match) {
          matchedCount += 1
          return { ...line, status: 'Matched' as const, matchedTransactionRef: match.reference }
        }
        return line
      })
      return appendAudit(
        { ...prev, bankStatementLines: updated },
        'Auto-Matched Bank Statements',
        'Bank Reconciliation',
        'STMT-AUTO',
        'Unmatched lines',
        `${matchedCount} lines matched`
      )
    })
    notifyToast('Auto-Matching Complete', 'Simulated matching completed against ledger transactions.', 'info')
  }, [mutate, notifyToast])

  const manualMatchBankLine = useCallback(
    (lineId: string, txRef: string) => {
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            bankStatementLines: prev.bankStatementLines.map((l) =>
              l.id === lineId ? { ...l, status: 'Matched', matchedTransactionRef: txRef } : l
            ),
          },
          'Manual Bank Match',
          'Bank Reconciliation',
          lineId,
          'Unmatched',
          `Matched to ${txRef}`
        )
      )
      notifyToast('Line Reconciled', `Matched statement line to ${txRef}.`)
    },
    [mutate, notifyToast]
  )

  // --- HR & PAYROLL ---
  const createEmployee: ErpContextValue['createEmployee'] = useCallback(
    (payload) => {
      const num = 1000 + db.employees.length + 1
      const empNumber = `NX-${num}`
      const fullName = `${payload.firstName} ${payload.lastName}`.trim()
      const emp: Employee = {
        ...payload,
        id: generateId('EMP'),
        employeeNumber: empNumber,
        fullName,
        history: [{ date: payload.joiningDate, change: 'Employee record created', actor: currentUser?.fullName || 'HR' }],
        documents: [`Onboarding_Pack_${num}.pdf`],
      }
      mutate((prev) =>
        appendAudit(
          { ...prev, employees: [emp, ...prev.employees] },
          'Created Employee',
          'Human Resources',
          empNumber,
          'None',
          `${fullName} (${payload.department})`
        )
      )
      notifyToast('Employee Added', `${fullName} (${empNumber}) added to directory.`)
    },
    [currentUser, db.employees.length, mutate, notifyToast]
  )

  const updateEmployee: ErpContextValue['updateEmployee'] = useCallback(
    (id, patch) => {
      const emp = db.employees.find((e) => e.id === id)
      if (!emp) return
      const now = new Date().toISOString().slice(0, 10)
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            employees: prev.employees.map((e) => {
              if (e.id !== id) return e
              const merged = { ...e, ...patch }
              merged.fullName = `${merged.firstName} ${merged.lastName}`.trim()
              merged.history = [
                {
                  date: now,
                  change: patch.status === 'Separation' ? 'Recorded employee separation' : 'Updated employment details',
                  actor: currentUser?.fullName || 'HR Officer',
                },
                ...e.history,
              ]
              return merged
            }),
          },
          'Updated Employee Record',
          'Human Resources',
          emp.employeeNumber,
          `${emp.department} / ${emp.status}`,
          `${patch.department || emp.department} / ${patch.status || emp.status}`
        )
      )
      notifyToast('Employee Updated', `${emp.fullName} profile saved.`)
    },
    [currentUser, db.employees, mutate, notifyToast]
  )

  const submitLeaveRequest: ErpContextValue['submitLeaveRequest'] = useCallback(
    (payload) => {
      const emp = db.employees.find((e) => e.id === payload.employeeId)
      if (!emp) return
      const req: LeaveRequest = {
        id: generateId('LVE'),
        employeeId: emp.id,
        employeeName: emp.fullName,
        department: emp.department,
        leaveType: payload.leaveType,
        startDate: payload.startDate,
        endDate: payload.endDate,
        days: payload.days,
        reason: payload.reason,
        status: 'Applied',
        createdAt: new Date().toISOString().slice(0, 10),
      }
      mutate((prev) =>
        appendAudit(
          { ...prev, leaveRequests: [req, ...prev.leaveRequests] },
          'Submitted Leave Request',
          'Human Resources',
          req.id,
          'None',
          `${payload.leaveType} (${payload.days}d)`
        )
      )
      notifyToast('Leave Applied', `${payload.days} day(s) ${payload.leaveType} leave submitted.`)
    },
    [db.employees, mutate, notifyToast]
  )

  const reviewLeaveRequest: ErpContextValue['reviewLeaveRequest'] = useCallback(
    (id, decision, notes = '') => {
      const req = db.leaveRequests.find((l) => l.id === id)
      if (!req) return
      mutate((prev) => {
        let updatedEmps = prev.employees
        if (decision === 'Approved') {
          updatedEmps = prev.employees.map((e) => {
            if (e.id !== req.employeeId) return e
            const bal = { ...e.leaveBalances }
            if (req.leaveType === 'Annual') bal.annual = Math.max(0, bal.annual - req.days)
            if (req.leaveType === 'Sick') bal.sick = Math.max(0, bal.sick - req.days)
            if (req.leaveType === 'Personal') bal.personal = Math.max(0, bal.personal - req.days)
            return { ...e, leaveBalances: bal }
          })
        }
        return appendAudit(
          {
            ...prev,
            employees: updatedEmps,
            leaveRequests: prev.leaveRequests.map((l) =>
              l.id === id ? { ...l, status: decision, reviewedBy: currentUser?.fullName || 'Manager', reviewNotes: notes } : l
            ),
          },
          `Leave ${decision}`,
          'Human Resources',
          req.id,
          req.status,
          decision
        )
      })
      notifyToast(`Leave ${decision}`, `${req.employeeName}'s leave balance has been updated accordingly.`)
    },
    [currentUser, db.leaveRequests, mutate, notifyToast]
  )

  const updatePayrollRule: ErpContextValue['updatePayrollRule'] = useCallback(
    (id, ratePercent, fixedAmount, active) => {
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            payrollRules: prev.payrollRules.map((r) =>
              r.id === id ? { ...r, ratePercent, fixedAmount, active } : r
            ),
          },
          'Updated Payroll Deduction Rule',
          'Payroll',
          id,
          'Previous rule config',
          `Rate: ${ratePercent}%, Fixed: ${fixedAmount}`
        )
      )
      notifyToast('Payroll Rule Updated', 'New deduction parameters will apply to newly calculated payroll runs.')
    },
    [mutate, notifyToast]
  )

  const createPayrollRun: ErpContextValue['createPayrollRun'] = useCallback(
    (periodLabel, periodStart, periodEnd) => {
      const activeStatRate =
        db.payrollRules
          .filter((r) => r.active && r.type === 'Statutory Deduction')
          .reduce((s, r) => s + r.ratePercent, 0) / 100
      const activeVolRate =
        db.payrollRules
          .filter((r) => r.active && r.type === 'Voluntary Deduction')
          .reduce((s, r) => s + r.ratePercent, 0) / 100
      const activeVolFixed = db.payrollRules
        .filter((r) => r.active && r.type === 'Voluntary Deduction')
        .reduce((s, r) => s + r.fixedAmount, 0)

      const eligible = db.employees.filter((e) => e.status !== 'Separation')
      const lines = eligible.map((emp) => {
        const approvedIncentive = db.appraisals
          .filter((a) => a.employeeId === emp.id && a.incentiveApprovedForPayroll)
          .reduce((s, a) => s + a.incentiveAmount, 0)
        const grossSalary = emp.basicSalary + emp.allowances + emp.benefitsTotal + approvedIncentive
        const statutoryDeduction = Math.round(grossSalary * activeStatRate)
        const otherDeductions = Math.round(grossSalary * activeVolRate) + activeVolFixed
        const totalDeductions = statutoryDeduction + otherDeductions
        const netSalary = grossSalary - totalDeductions
        const hasException = emp.status === 'Onboarding' || netSalary <= 0
        return {
          employeeId: emp.id,
          employeeNumber: emp.employeeNumber,
          employeeName: emp.fullName,
          department: emp.department,
          basicSalary: emp.basicSalary,
          allowances: emp.allowances,
          benefits: emp.benefitsTotal,
          performanceBonus: approvedIncentive,
          grossSalary,
          statutoryDeduction,
          otherDeductions,
          totalDeductions,
          netSalary,
          hasException,
          exceptionReason: hasException ? 'New hire bank verification / onboarding check' : undefined,
        }
      })

      const run: PayrollRun = {
        id: generateId('PAY'),
        periodLabel,
        periodStart,
        periodEnd,
        status: 'Calculation',
        preparedBy: currentUser?.fullName || 'HR Officer',
        totalGross: lines.reduce((s, l) => s + l.grossSalary, 0),
        totalDeductions: lines.reduce((s, l) => s + l.totalDeductions, 0),
        totalNet: lines.reduce((s, l) => s + l.netSalary, 0),
        employeeCount: lines.length,
        exceptionsCount: lines.filter((l) => l.hasException).length,
        lines,
        createdAt: new Date().toISOString(),
      }

      mutate((prev) =>
        appendAudit(
          { ...prev, payrollRuns: [run, ...prev.payrollRuns] },
          'Created Payroll Run',
          'Payroll',
          run.id,
          'None',
          `${periodLabel} (${run.employeeCount} employees)`
        )
      )
      notifyToast('Payroll Calculated', `${periodLabel} calculated for ${lines.length} active employees.`)
    },
    [currentUser, db.appraisals, db.employees, db.payrollRules, mutate, notifyToast]
  )

  const advancePayrollRun: ErpContextValue['advancePayrollRun'] = useCallback(
    (id, nextStatus) => {
      const run = db.payrollRuns.find((r) => r.id === id)
      if (!run) return false
      const actor = currentUser?.fullName || 'Approver'
      // Segregation of duties enforcement
      if (nextStatus === 'Payment Preparation' && run.preparedBy === actor && currentUser?.role !== 'System Administrator') {
        notifyToast(
          'Segregation of Duties Control',
          'The preparer cannot approve the same payroll run. Switch to Payroll Approver or Executive role.',
          'error'
        )
        return false
      }
      const now = new Date().toISOString()

      mutate((prev) => {
        let journals = prev.journalEntries
        let batches = prev.paymentBatches
        let txs = prev.transactions
        let glJournalId = run.glJournalId
        let paymentBatchId = run.paymentBatchId

        if (nextStatus === 'Completed') {
          const jId = generateId('JRN')
          const jRef = `JE-PAY-${run.periodLabel.replace(/\s+/g, '-').toUpperCase()}`
          glJournalId = jId
          journals = [
            {
              id: jId,
              reference: jRef,
              date: now.slice(0, 10),
              description: `Payroll Posting — ${run.periodLabel}`,
              department: 'Human Resources',
              status: 'Posted',
              lines: [
                { id: generateId('JL'), accountCode: '5000', accountName: 'Payroll & Benefits Expense', description: 'Gross Payroll', debit: run.totalGross, credit: 0 },
                { id: generateId('JL'), accountCode: '2100', accountName: 'Payroll & Deductions Payable', description: 'Statutory & Voluntary Deductions', debit: 0, credit: run.totalDeductions },
                { id: generateId('JL'), accountCode: '1010', accountName: 'Operating Bank Account', description: 'Net Payroll Disbursement', debit: 0, credit: run.totalNet },
              ],
              totalDebit: run.totalGross,
              totalCredit: run.totalDeductions + run.totalNet,
              createdBy: run.preparedBy,
              approvedBy: actor,
              postedAt: now,
              sourceModule: 'Payroll',
              sourceRef: run.id,
              attachments: [],
              approvalHistory: [{ actor, role: currentUser?.role || 'Approver', action: 'Posted', comment: 'Payroll release posted to GL', timestamp: now }],
            },
            ...journals,
          ]

          const bId = generateId('PMT')
          paymentBatchId = bId
          batches = [
            {
              id: bId,
              batchNumber: `PB-PAY-${String(prev.paymentBatches.length + 1).padStart(3, '0')}`,
              title: `${run.periodLabel} Payroll Disbursement (Simulated)`,
              paymentDate: now.slice(0, 10),
              bankAccountId: 'BNK-003',
              bankAccountName: 'Horizon Trust Bank — Payroll Clearing',
              totalAmount: run.totalNet,
              itemCount: run.employeeCount,
              status: 'Released',
              preparedBy: run.preparedBy,
              approvedBy: actor,
              releasedBy: actor,
              items: run.lines.slice(0, 8).map((l, idx) => ({
                id: `PBI-PAY-${idx}`,
                payeeName: l.employeeName,
                reference: `${run.id}-${l.employeeNumber}`,
                payrollRunId: run.id,
                amount: l.netSalary,
                status: 'Released',
              })),
              glJournalId: jId,
            },
            ...batches,
          ]

          txs = [
            {
              id: generateId('TX'),
              reference: `PAY-${run.id}`,
              date: now.slice(0, 10),
              type: 'Payroll',
              accountCode: '5000',
              department: 'Human Resources',
              counterparty: `Enterprise Payroll (${run.periodLabel})`,
              amount: run.totalGross,
              status: 'Posted',
              moduleRef: jRef,
            },
            ...txs,
          ]
        }

        const nextDb = {
          ...prev,
          journalEntries: journals,
          paymentBatches: batches,
          transactions: txs,
          payrollRuns: prev.payrollRuns.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status: nextStatus,
                  reviewedBy: nextStatus === 'Approval' ? actor : r.reviewedBy,
                  approvedBy: nextStatus === 'Payment Preparation' ? actor : r.approvedBy,
                  releasedBy: nextStatus === 'Completed' ? actor : r.releasedBy,
                  glJournalId,
                  paymentBatchId,
                }
              : r
          ),
        }
        return appendAudit(nextDb, `Payroll ${nextStatus}`, 'Payroll', run.id, run.status, nextStatus)
      })
      notifyToast(`Payroll ${run.periodLabel}`, `Stage advanced to ${nextStatus}.`)
      return true
    },
    [currentUser, db.payrollRuns, mutate, notifyToast]
  )

  // --- PERFORMANCE ---
  const createPerformanceCycle: ErpContextValue['createPerformanceCycle'] = useCallback(
    (title, year, startDate, endDate) => {
      const cyc: PerformanceCycle = { id: generateId('CYC'), title, year, startDate, endDate, status: 'Active' }
      mutate((prev) =>
        appendAudit(
          { ...prev, performanceCycles: [cyc, ...prev.performanceCycles] },
          'Created Performance Cycle',
          'Performance',
          cyc.id,
          'None',
          title
        )
      )
      notifyToast('Performance Cycle Created', title)
    },
    [mutate, notifyToast]
  )

  const createPerformanceGoal: ErpContextValue['createPerformanceGoal'] = useCallback(
    (payload) => {
      const emp = db.employees.find((e) => e.id === payload.employeeId)
      if (!emp) return
      const goal: PerformanceGoal = {
        id: generateId('GOAL'),
        cycleId: payload.cycleId,
        employeeId: emp.id,
        employeeName: emp.fullName,
        department: emp.department,
        title: payload.title,
        kpiMetric: payload.kpiMetric,
        targetValue: payload.targetValue,
        currentValue: '0%',
        progressPercent: 0,
        weight: payload.weight,
        status: 'Goal Setting',
      }
      mutate((prev) =>
        appendAudit(
          { ...prev, performanceGoals: [goal, ...prev.performanceGoals] },
          'Assigned Performance Goal',
          'Performance',
          goal.id,
          'None',
          `${emp.fullName}: ${payload.title}`
        )
      )
      notifyToast('KPI Goal Assigned', `Assigned to ${emp.fullName}.`)
    },
    [db.employees, mutate, notifyToast]
  )

  const updateGoalProgress: ErpContextValue['updateGoalProgress'] = useCallback(
    (id, progressPercent, currentValue, selfComments) => {
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            performanceGoals: prev.performanceGoals.map((g) =>
              g.id === id
                ? {
                    ...g,
                    progressPercent,
                    currentValue,
                    selfComments: selfComments ?? g.selfComments,
                    status: progressPercent >= 100 ? 'Manager Review' : 'Employee Review',
                  }
                : g
            ),
          },
          'Updated Goal Progress',
          'Performance',
          id,
          'Previous progress',
          `${progressPercent}%`
        )
      )
      notifyToast('Progress Saved', `Goal progress updated to ${progressPercent}%.`)
    },
    [mutate, notifyToast]
  )

  const createAppraisal: ErpContextValue['createAppraisal'] = useCallback(
    (payload) => {
      const emp = db.employees.find((e) => e.id === payload.employeeId)
      if (!emp) return
      const ratingLabel: Appraisal['ratingLabel'] =
        payload.overallScore >= 4.5
          ? 'Outstanding'
          : payload.overallScore >= 3.8
            ? 'Exceeds Expectations'
            : payload.overallScore >= 3.0
              ? 'Meets Expectations'
              : 'Needs Improvement'
      const apr: Appraisal = {
        id: generateId('APR'),
        cycleId: payload.cycleId,
        employeeId: emp.id,
        employeeName: emp.fullName,
        department: emp.department,
        jobTitle: emp.jobTitle,
        reviewerName: currentUser?.fullName || 'Department Manager',
        overallScore: payload.overallScore,
        ratingLabel,
        status: 'Final Evaluation',
        recommendedTraining: payload.recommendedTraining,
        incentiveRecommended: payload.incentiveRecommended,
        incentiveAmount: payload.incentiveRecommended ? payload.incentiveAmount : 0,
        incentiveApprovedForPayroll: false,
      }
      mutate((prev) =>
        appendAudit(
          { ...prev, appraisals: [apr, ...prev.appraisals] },
          'Submitted Appraisal',
          'Performance',
          apr.id,
          'In Review',
          `${emp.fullName}: ${payload.overallScore}/5`
        )
      )
      notifyToast('Appraisal Submitted', `Final evaluation queued for approval for ${emp.fullName}.`)
    },
    [currentUser, db.employees, mutate, notifyToast]
  )

  const approveAppraisal: ErpContextValue['approveAppraisal'] = useCallback(
    (id) => {
      const apr = db.appraisals.find((a) => a.id === id)
      if (!apr) return
      const now = new Date().toISOString().slice(0, 10)
      mutate((prev) => {
        const trainings = apr.recommendedTraining
          ? [
              {
                id: generateId('TRN'),
                employeeId: apr.employeeId,
                employeeName: apr.employeeName,
                department: apr.department,
                title: apr.recommendedTraining,
                provider: 'Nexora Learning Academy',
                category: 'Performance Development',
                status: 'Recommended' as const,
                targetDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
                linkedAppraisalId: apr.id,
              },
              ...prev.trainingPrograms,
            ]
          : prev.trainingPrograms
        return appendAudit(
          {
            ...prev,
            trainingPrograms: trainings,
            appraisals: prev.appraisals.map((a) =>
              a.id === id
                ? {
                    ...a,
                    status: 'Approved',
                    incentiveApprovedForPayroll: a.incentiveRecommended,
                    completedAt: now,
                  }
                : a
            ),
          },
          'Approved Appraisal & Linked Training/Incentive',
          'Performance',
          apr.id,
          apr.status,
          'Approved'
        )
      })
      notifyToast('Appraisal Approved', 'Training recommendation created and approved incentives linked to Payroll.')
    },
    [db.appraisals, mutate, notifyToast]
  )

  // --- PROCUREMENT & SUPPLY CHAIN ---
  const createSupplier: ErpContextValue['createSupplier'] = useCallback(
    (payload) => {
      const sup: Supplier = {
        ...payload,
        id: generateId('SUP'),
        code: `VND-${100 + db.suppliers.length + 1}`,
        totalSpend: 0,
      }
      mutate((prev) =>
        appendAudit(
          { ...prev, suppliers: [sup, ...prev.suppliers] },
          'Onboarded Supplier',
          'Procurement',
          sup.code,
          'None',
          sup.name
        )
      )
      notifyToast('Supplier Created', `${sup.name} (${sup.code}) registered.`)
    },
    [db.suppliers.length, mutate, notifyToast]
  )

  const updateSupplierStatus: ErpContextValue['updateSupplierStatus'] = useCallback(
    (id, status) => {
      const sup = db.suppliers.find((s) => s.id === id)
      if (!sup) return
      mutate((prev) =>
        appendAudit(
          { ...prev, suppliers: prev.suppliers.map((s) => (s.id === id ? { ...s, status } : s)) },
          'Updated Supplier Status',
          'Procurement',
          sup.code,
          sup.status,
          status
        )
      )
      notifyToast('Supplier Updated', `${sup.name} is now ${status}.`)
    },
    [db.suppliers, mutate, notifyToast]
  )

  const createRequisition: ErpContextValue['createRequisition'] = useCallback(
    (payload) => {
      const est = payload.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0)
      const reqNum = `PR-2026-${String(db.requisitions.length + 1).padStart(4, '0')}`
      const req: Requisition = {
        id: generateId('REQ'),
        reqNumber: reqNum,
        title: payload.title,
        department: payload.department,
        requestedBy: currentUser?.fullName || 'Employee',
        requestDate: new Date().toISOString().slice(0, 10),
        requiredDate: payload.requiredDate,
        items: payload.items,
        estimatedTotal: est,
        justification: payload.justification,
        status: 'Submitted',
      }
      const now = new Date().toISOString()
      const task: WorkflowTask = {
        id: generateId('WFT'),
        title: `Approval Required: Purchase Requisition (${reqNum})`,
        module: 'Procurement',
        recordType: 'Purchase Requisition',
        recordId: req.id,
        recordRef: reqNum,
        stage: 'Manager Approval',
        assignedRole: 'Procurement Manager',
        assignedTo: 'Devon Cross',
        requestedBy: req.requestedBy,
        dueDate: payload.requiredDate,
        slaHours: 48,
        isOverdue: false,
        status: 'Pending',
        amount: est,
        comments: [{ actor: req.requestedBy, role: currentUser?.role || 'Requester', action: 'Submitted', comment: payload.justification, timestamp: now }],
        createdAt: now,
      }
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            requisitions: [req, ...prev.requisitions],
            workflowTasks: [task, ...prev.workflowTasks],
          },
          'Submitted Purchase Requisition',
          'Procurement',
          reqNum,
          'None',
          `Submitted ($${est})`
        )
      )
      notifyToast('Requisition Submitted', `${reqNum} sent to approval queue.`)
    },
    [currentUser, db.requisitions.length, mutate, notifyToast]
  )

  const updateRequisitionStatus: ErpContextValue['updateRequisitionStatus'] = useCallback(
    (id, status) => {
      const req = db.requisitions.find((r) => r.id === id)
      if (!req) return
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            requisitions: prev.requisitions.map((r) =>
              r.id === id ? { ...r, status, approvedBy: status === 'Approved' ? currentUser?.fullName : r.approvedBy } : r
            ),
          },
          `Requisition ${status}`,
          'Procurement',
          req.reqNumber,
          req.status,
          status
        )
      )
      notifyToast(`Requisition ${req.reqNumber}`, `Status set to ${status}.`)
    },
    [currentUser, db.requisitions, mutate, notifyToast]
  )

  const convertRequisitionToPO: ErpContextValue['convertRequisitionToPO'] = useCallback(
    (reqId, supplierId) => {
      const req = db.requisitions.find((r) => r.id === reqId)
      const sup = db.suppliers.find((s) => s.id === supplierId)
      if (!req || !sup) return
      const poNum = `PO-2026-${String(db.purchaseOrders.length + 1).padStart(4, '0')}`
      const subtotal = req.estimatedTotal
      const tax = Math.round(subtotal * 0.08)
      const po: PurchaseOrder = {
        id: generateId('PO'),
        poNumber: poNum,
        requisitionId: req.id,
        supplierId: sup.id,
        supplierName: sup.name,
        department: req.department,
        orderDate: new Date().toISOString().slice(0, 10),
        deliveryDate: req.requiredDate,
        items: req.items.map((it) => {
          const invMatch = db.inventoryItems.find((inv) => inv.name.toLowerCase() === it.name.toLowerCase())
          return {
            itemId: invMatch?.id,
            name: it.name,
            quantity: it.quantity,
            receivedQty: 0,
            unitPrice: it.unitPrice,
          }
        }),
        subtotal,
        tax,
        totalAmount: subtotal + tax,
        status: 'Approved',
        approvedBy: currentUser?.fullName || 'Procurement Manager',
      }
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            purchaseOrders: [po, ...prev.purchaseOrders],
            requisitions: prev.requisitions.map((r) => (r.id === reqId ? { ...r, status: 'Converted' } : r)),
          },
          'Converted Requisition to PO',
          'Procurement',
          poNum,
          req.reqNumber,
          `PO Created for ${sup.name}`
        )
      )
      notifyToast('Purchase Order Created', `${poNum} generated from ${req.reqNumber}.`)
    },
    [currentUser, db.inventoryItems, db.purchaseOrders.length, db.requisitions, db.suppliers, mutate, notifyToast]
  )

  const createPurchaseOrder: ErpContextValue['createPurchaseOrder'] = useCallback(
    (payload) => {
      const sup = db.suppliers.find((s) => s.id === payload.supplierId)
      if (!sup) return
      const poNum = `PO-2026-${String(db.purchaseOrders.length + 1).padStart(4, '0')}`
      const subtotal = payload.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0)
      const tax = Math.round(subtotal * 0.08)
      const po: PurchaseOrder = {
        id: generateId('PO'),
        poNumber: poNum,
        supplierId: sup.id,
        supplierName: sup.name,
        department: payload.department,
        orderDate: new Date().toISOString().slice(0, 10),
        deliveryDate: payload.deliveryDate,
        items: payload.items.map((it) => ({ ...it, receivedQty: 0 })),
        subtotal,
        tax,
        totalAmount: subtotal + tax,
        status: 'Submitted',
      }
      mutate((prev) =>
        appendAudit(
          { ...prev, purchaseOrders: [po, ...prev.purchaseOrders] },
          'Created Purchase Order',
          'Procurement',
          poNum,
          'None',
          `Submitted ($${po.totalAmount})`
        )
      )
      notifyToast('Purchase Order Submitted', `${poNum} created for ${sup.name}.`)
    },
    [db.purchaseOrders.length, db.suppliers, mutate, notifyToast]
  )

  const advancePurchaseOrder: ErpContextValue['advancePurchaseOrder'] = useCallback(
    (id, nextStatus) => {
      const po = db.purchaseOrders.find((p) => p.id === id)
      if (!po) return
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            purchaseOrders: prev.purchaseOrders.map((p) =>
              p.id === id ? { ...p, status: nextStatus, approvedBy: nextStatus === 'Approved' ? currentUser?.fullName : p.approvedBy } : p
            ),
          },
          `PO ${nextStatus}`,
          'Procurement',
          po.poNumber,
          po.status,
          nextStatus
        )
      )
      notifyToast(`PO ${po.poNumber}`, `Status updated to ${nextStatus}.`)
    },
    [currentUser, db.purchaseOrders, mutate, notifyToast]
  )

  const receivePurchaseOrderGoods: ErpContextValue['receivePurchaseOrderGoods'] = useCallback(
    (poId, receivedUnits) => {
      const po = db.purchaseOrders.find((p) => p.id === poId)
      if (!po || receivedUnits <= 0) return
      const now = new Date().toISOString().slice(0, 10)
      mutate((prev) => {
        const firstItem = po.items[0]
        const newReceived = Math.min(firstItem.quantity, firstItem.receivedQty + receivedUnits)
        const allComplete = newReceived >= firstItem.quantity
        const nextStatus: PurchaseOrder['status'] = allComplete ? 'Completed' : 'Partially Received'

        let invItems = prev.inventoryItems
        let movs = prev.inventoryMovements
        const matchedInv =
          invItems.find((i) => i.id === firstItem.itemId) ||
          invItems.find((i) => i.name.toLowerCase() === firstItem.name.toLowerCase())

        if (matchedInv) {
          invItems = invItems.map((inv) =>
            inv.id === matchedInv.id
              ? {
                  ...inv,
                  quantityOnHand: inv.quantityOnHand + receivedUnits,
                  totalValue: (inv.quantityOnHand + receivedUnits) * inv.unitCost,
                  lastUpdated: now,
                }
              : inv
          )
          movs = [
            {
              id: generateId('MOV'),
              itemId: matchedInv.id,
              itemName: matchedInv.name,
              type: 'Receipt',
              quantity: receivedUnits,
              reference: po.poNumber,
              date: now,
              performedBy: currentUser?.fullName || 'Warehouse Clerk',
              notes: `Goods received against ${po.poNumber}`,
            },
            ...movs,
          ]
        }

        const nextDb: ErpDatabase = {
          ...prev,
          inventoryItems: invItems,
          inventoryMovements: movs,
          purchaseOrders: prev.purchaseOrders.map((p) =>
            p.id === poId
              ? {
                  ...p,
                  status: nextStatus,
                  items: p.items.map((it, idx) => (idx === 0 ? { ...it, receivedQty: newReceived } : it)),
                }
              : p
          ),
        }
        return appendAudit(nextDb, 'Received PO Goods & Updated Inventory', 'Procurement', po.poNumber, po.status, `${nextStatus} (+${receivedUnits})`)
      })
      notifyToast('Goods Received', `${po.poNumber} updated and inventory stock incremented by ${receivedUnits}.`)
    },
    [currentUser, db.purchaseOrders, mutate, notifyToast]
  )

  const createContract: ErpContextValue['createContract'] = useCallback(
    (payload) => {
      const c: Contract = {
        ...payload,
        id: generateId('CON'),
        contractNumber: `CTR-2026-${String(db.contracts.length + 1).padStart(3, '0')}`,
      }
      mutate((prev) =>
        appendAudit({ ...prev, contracts: [c, ...prev.contracts] }, 'Created Contract', 'Procurement', c.contractNumber, 'None', c.title)
      )
      notifyToast('Contract Registered', `${c.contractNumber} added to register.`)
    },
    [db.contracts.length, mutate, notifyToast]
  )

  const adjustInventoryStock: ErpContextValue['adjustInventoryStock'] = useCallback(
    (itemId, delta, type, notes) => {
      const item = db.inventoryItems.find((i) => i.id === itemId)
      if (!item) return
      const nextQty = Math.max(0, item.quantityOnHand + delta)
      const now = new Date().toISOString().slice(0, 10)
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            inventoryItems: prev.inventoryItems.map((i) =>
              i.id === itemId ? { ...i, quantityOnHand: nextQty, totalValue: nextQty * i.unitCost, lastUpdated: now } : i
            ),
            inventoryMovements: [
              {
                id: generateId('MOV'),
                itemId: item.id,
                itemName: item.name,
                type,
                quantity: Math.abs(delta),
                reference: `ADJ-${now}`,
                date: now,
                performedBy: currentUser?.fullName || 'Storekeeper',
                notes,
              },
              ...prev.inventoryMovements,
            ],
          },
          `Inventory ${type}`,
          'Inventory',
          item.sku,
          String(item.quantityOnHand),
          String(nextQty)
        )
      )
      notifyToast('Inventory Updated', `${item.name}: stock is now ${nextQty} ${item.unit}(s).`)
    },
    [currentUser, db.inventoryItems, mutate, notifyToast]
  )

  // --- TREASURY ---
  const createPaymentBatchFromInvoices: ErpContextValue['createPaymentBatchFromInvoices'] = useCallback(
    (title, bankAccountId, invoiceIds) => {
      const selected = db.supplierInvoices.filter((i) => invoiceIds.includes(i.id))
      const bank = db.bankAccounts.find((b) => b.id === bankAccountId)
      if (!selected.length || !bank) return false

      const dupWarning = db.paymentBatches.some((b) =>
        b.items.some((it) => it.invoiceId && invoiceIds.includes(it.invoiceId))
      )

      const totalAmount = selected.reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0)
      const batch: PaymentBatch = {
        id: generateId('PMT'),
        batchNumber: `PB-2026-${String(db.paymentBatches.length + 1).padStart(3, '0')}`,
        title,
        paymentDate: new Date().toISOString().slice(0, 10),
        bankAccountId: bank.id,
        bankAccountName: `${bank.bankName} — ${bank.accountName}`,
        totalAmount,
        itemCount: selected.length,
        status: 'Prepared',
        preparedBy: currentUser?.fullName || 'Treasury Officer',
        duplicateWarning: dupWarning,
        items: selected.map((inv) => ({
          id: generateId('PBI'),
          payeeName: inv.supplierName,
          reference: inv.invoiceNumber,
          invoiceId: inv.id,
          amount: inv.totalAmount - inv.paidAmount,
          status: 'Prepared',
        })),
      }
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            paymentBatches: [batch, ...prev.paymentBatches],
            supplierInvoices: prev.supplierInvoices.map((inv) =>
              invoiceIds.includes(inv.id) ? { ...inv, status: 'Payment Pending' } : inv
            ),
          },
          'Prepared Payment Batch',
          'Treasury',
          batch.batchNumber,
          'None',
          `${selected.length} invoices ($${totalAmount})`
        )
      )
      notifyToast(
        dupWarning ? 'Payment Batch Created (Duplicate Warning)' : 'Payment Batch Prepared',
        `${batch.batchNumber} queued for checker review.`,
        dupWarning ? 'warning' : 'success'
      )
      return true
    },
    [currentUser, db.bankAccounts, db.paymentBatches, db.supplierInvoices, mutate, notifyToast]
  )

  const advancePaymentBatch: ErpContextValue['advancePaymentBatch'] = useCallback(
    (id, nextStatus) => {
      const batch = db.paymentBatches.find((b) => b.id === id)
      if (!batch) return false
      const actor = currentUser?.fullName || 'Officer'
      if (
        (nextStatus === 'Checked' || nextStatus === 'Approved') &&
        batch.preparedBy === actor &&
        currentUser?.role !== 'System Administrator'
      ) {
        notifyToast(
          'Maker-Checker Control',
          'Maker cannot check or approve their own payment batch. Switch to Finance Manager or Executive role.',
          'error'
        )
        return false
      }
      const now = new Date().toISOString()

      mutate((prev) => {
        let invoices = prev.supplierInvoices
        let banks = prev.bankAccounts
        let journals = prev.journalEntries
        let txs = prev.transactions
        let integrations = prev.integrations
        let glId = batch.glJournalId

        if (nextStatus === 'Released') {
          const invIds = batch.items.map((it) => it.invoiceId).filter(Boolean) as string[]
          invoices = invoices.map((inv) =>
            invIds.includes(inv.id) ? { ...inv, status: 'Paid', paidAmount: inv.totalAmount } : inv
          )
          banks = banks.map((b) =>
            b.id === batch.bankAccountId ? { ...b, balance: b.balance - batch.totalAmount } : b
          )

          const jId = generateId('JRN')
          const jRef = `JE-PMT-${batch.batchNumber}`
          glId = jId
          journals = [
            {
              id: jId,
              reference: jRef,
              date: now.slice(0, 10),
              description: `Treasury Payment Release — ${batch.title}`,
              department: 'Treasury & Capital',
              status: 'Posted',
              lines: [
                { id: generateId('JL'), accountCode: '2010', accountName: 'Accounts Payable Control', description: 'Settle Approved Payables', debit: batch.totalAmount, credit: 0 },
                { id: generateId('JL'), accountCode: '1010', accountName: 'Operating Bank Account', description: batch.bankAccountName, debit: 0, credit: batch.totalAmount },
              ],
              totalDebit: batch.totalAmount,
              totalCredit: batch.totalAmount,
              createdBy: batch.preparedBy,
              approvedBy: actor,
              postedAt: now,
              sourceModule: 'Treasury',
              sourceRef: batch.batchNumber,
              attachments: [],
              approvalHistory: [{ actor, role: currentUser?.role || 'Treasury', action: 'Released', comment: 'Simulated payment transmission & GL posting', timestamp: now }],
            },
            ...journals,
          ]

          txs = [
            {
              id: generateId('TX'),
              reference: `PMT-${batch.batchNumber}`,
              date: now.slice(0, 10),
              type: 'Payment',
              accountCode: '1010',
              department: 'Treasury & Capital',
              counterparty: `${batch.itemCount} Payee(s)`,
              amount: batch.totalAmount,
              status: 'Posted',
              moduleRef: batch.batchNumber,
            },
            ...txs,
          ]

          integrations = integrations.map((intg) =>
            intg.id === 'INT-PAY'
              ? {
                  ...intg,
                  lastSync: now,
                  messagesProcessed: intg.messagesProcessed + 1,
                  logs: [
                    {
                      id: generateId('IL'),
                      timestamp: now,
                      direction: 'Outbound' as const,
                      reference: batch.batchNumber,
                      status: 'Success' as const,
                      message: `Simulated payment file transmitted ($${batch.totalAmount.toLocaleString()}).`,
                    },
                    ...intg.logs,
                  ].slice(0, 25),
                }
              : intg
          )
        }

        const nextDb: ErpDatabase = {
          ...prev,
          supplierInvoices: invoices,
          bankAccounts: banks,
          journalEntries: journals,
          transactions: txs,
          integrations,
          paymentBatches: prev.paymentBatches.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status: nextStatus,
                  checkedBy: nextStatus === 'Checked' ? actor : b.checkedBy,
                  approvedBy: nextStatus === 'Approved' ? actor : b.approvedBy,
                  releasedBy: nextStatus === 'Released' ? actor : b.releasedBy,
                  glJournalId: glId,
                  items: b.items.map((it) => ({ ...it, status: nextStatus })),
                }
              : b
          ),
        }
        return appendAudit(nextDb, `Payment Batch ${nextStatus}`, 'Treasury', batch.batchNumber, batch.status, nextStatus)
      })
      notifyToast(`Payment Batch ${batch.batchNumber}`, `Status updated to ${nextStatus}.`)
      return true
    },
    [currentUser, db.paymentBatches, mutate, notifyToast]
  )

  // --- RISK, COMPLIANCE & AUDIT ---
  const createRiskItem: ErpContextValue['createRiskItem'] = useCallback(
    (payload) => {
      const score = payload.likelihood * payload.impact
      const r: RiskItem = {
        ...payload,
        id: generateId('RSK'),
        riskCode: `ER-2026-${String(db.risks.length + 1).padStart(3, '0')}`,
        score,
      }
      mutate((prev) =>
        appendAudit({ ...prev, risks: [r, ...prev.risks] }, 'Logged Risk', 'Risk & Compliance', r.riskCode, 'None', `Score ${score}`)
      )
      notifyToast('Risk Registered', `${r.riskCode} logged with score ${score}.`)
    },
    [db.risks.length, mutate, notifyToast]
  )

  const updateRiskStatus: ErpContextValue['updateRiskStatus'] = useCallback(
    (id, status) => {
      const r = db.risks.find((x) => x.id === id)
      if (!r) return
      mutate((prev) =>
        appendAudit(
          { ...prev, risks: prev.risks.map((x) => (x.id === id ? { ...x, status } : x)) },
          'Updated Risk Status',
          'Risk & Compliance',
          r.riskCode,
          r.status,
          status
        )
      )
      notifyToast(`Risk ${r.riskCode}`, `Status set to ${status}.`)
    },
    [db.risks, mutate, notifyToast]
  )

  const createAuditFinding: ErpContextValue['createAuditFinding'] = useCallback(
    (payload) => {
      const f: AuditFinding = {
        ...payload,
        id: generateId('FND'),
        findingNumber: `AF-2026-${String(db.auditFindings.length + 1).padStart(3, '0')}`,
        status: 'Assigned',
      }
      mutate((prev) =>
        appendAudit(
          { ...prev, auditFindings: [f, ...prev.auditFindings] },
          'Created Audit Finding',
          'Internal Audit',
          f.findingNumber,
          'None',
          `${f.severity} — Assigned to ${f.owner}`
        )
      )
      notifyToast('Audit Finding Issued', `${f.findingNumber} assigned to ${f.owner}.`)
    },
    [db.auditFindings.length, mutate, notifyToast]
  )

  const advanceAuditFinding: ErpContextValue['advanceAuditFinding'] = useCallback(
    (id, nextStatus, evidenceNotes) => {
      const f = db.auditFindings.find((x) => x.id === id)
      if (!f) return
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            auditFindings: prev.auditFindings.map((x) =>
              x.id === id
                ? {
                    ...x,
                    status: nextStatus,
                    evidenceNotes: evidenceNotes ?? x.evidenceNotes,
                    reviewedBy: nextStatus === 'Closed' ? currentUser?.fullName : x.reviewedBy,
                  }
                : x
            ),
          },
          `Audit Finding ${nextStatus}`,
          'Internal Audit',
          f.findingNumber,
          f.status,
          nextStatus
        )
      )
      notifyToast(`Finding ${f.findingNumber}`, `Updated to ${nextStatus}.`)
    },
    [currentUser, db.auditFindings, mutate, notifyToast]
  )

  const createIncident: ErpContextValue['createIncident'] = useCallback(
    (payload) => {
      const inc: IncidentRecord = {
        ...payload,
        id: generateId('INC'),
        incidentNumber: `INC-2026-${String(120 + db.incidents.length + 1)}`,
        status: 'Open',
      }
      mutate((prev) =>
        appendAudit({ ...prev, incidents: [inc, ...prev.incidents] }, 'Reported Incident', 'Risk & Compliance', inc.incidentNumber, 'None', inc.priority)
      )
      notifyToast('Incident Logged', `${inc.incidentNumber} created.`)
    },
    [db.incidents.length, mutate, notifyToast]
  )

  const updateIncidentStatus: ErpContextValue['updateIncidentStatus'] = useCallback(
    (id, status, resolutionNotes) => {
      const inc = db.incidents.find((i) => i.id === id)
      if (!inc) return
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            incidents: prev.incidents.map((i) =>
              i.id === id ? { ...i, status, resolutionNotes: resolutionNotes ?? i.resolutionNotes } : i
            ),
          },
          'Updated Incident',
          'Risk & Compliance',
          inc.incidentNumber,
          inc.status,
          status
        )
      )
      notifyToast(`Incident ${inc.incidentNumber}`, `Status set to ${status}.`)
    },
    [db.incidents, mutate, notifyToast]
  )

  // --- WORKFLOW ENGINE ---
  const actOnWorkflowTask: ErpContextValue['actOnWorkflowTask'] = useCallback(
    (taskId, action, comment) => {
      const task = db.workflowTasks.find((t) => t.id === taskId)
      if (!task) return
      const actor = currentUser?.fullName || 'Approver'
      const now = new Date().toISOString()

      mutate((prev) => {
        let nextDb: ErpDatabase = {
          ...prev,
          workflowTasks: prev.workflowTasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  status: action,
                  stage: action === 'Approved' ? 'Completed' : action,
                  comments: [
                    ...t.comments,
                    { actor, role: currentUser?.role || 'Approver', action, comment: comment || action, timestamp: now },
                  ],
                }
              : t
          ),
        }

        // Cascade update to underlying record
        if (task.recordType === 'Journal Entry') {
          nextDb = {
            ...nextDb,
            journalEntries: nextDb.journalEntries.map((j) =>
              j.id === task.recordId
                ? {
                    ...j,
                    status: action === 'Approved' ? 'Approved' : action === 'Rejected' ? 'Reversed' : 'Draft',
                    approvedBy: action === 'Approved' ? actor : j.approvedBy,
                  }
                : j
            ),
          }
        } else if (task.recordType === 'Purchase Requisition') {
          nextDb = {
            ...nextDb,
            requisitions: nextDb.requisitions.map((r) =>
              r.id === task.recordId
                ? {
                    ...r,
                    status: action === 'Approved' ? 'Approved' : action === 'Rejected' ? 'Rejected' : 'Draft',
                    approvedBy: action === 'Approved' ? actor : r.approvedBy,
                  }
                : r
            ),
          }
        } else if (task.recordType === 'Purchase Order') {
          nextDb = {
            ...nextDb,
            purchaseOrders: nextDb.purchaseOrders.map((p) =>
              p.id === task.recordId
                ? {
                    ...p,
                    status: action === 'Approved' ? 'Approved' : action === 'Rejected' ? 'Cancelled' : 'Draft',
                    approvedBy: action === 'Approved' ? actor : p.approvedBy,
                  }
                : p
            ),
          }
        } else if (task.recordType === 'Supplier Invoice') {
          nextDb = {
            ...nextDb,
            supplierInvoices: nextDb.supplierInvoices.map((inv) =>
              inv.id === task.recordId
                ? { ...inv, status: action === 'Approved' ? 'Approved' : 'Draft', approvedBy: action === 'Approved' ? actor : inv.approvedBy }
                : inv
            ),
          }
        } else if (task.recordType === 'Leave Request') {
          nextDb = {
            ...nextDb,
            leaveRequests: nextDb.leaveRequests.map((l) =>
              l.id === task.recordId ? { ...l, status: action === 'Approved' ? 'Approved' : 'Rejected', reviewedBy: actor } : l
            ),
          }
        }

        return appendAudit(nextDb, `Workflow Task ${action}`, 'Workflow', task.recordRef, task.status, action)
      })
      notifyToast(`Task ${action}`, `${task.recordType} (${task.recordRef}) updated.`)
    },
    [currentUser, db.workflowTasks, mutate, notifyToast]
  )

  // --- DOCUMENTS ---
  const uploadDocumentSimulation: ErpContextValue['uploadDocumentSimulation'] = useCallback(
    (payload) => {
      const now = new Date().toISOString().slice(0, 10)
      const docNum = `DMS-2026-${String(db.documents.length + 1).padStart(4, '0')}`
      const actor = currentUser?.fullName || 'User'
      const doc: DocumentRecord = {
        id: generateId('DOC'),
        docNumber: docNum,
        title: payload.title,
        folder: payload.folder,
        category: payload.category,
        tags: payload.tags,
        linkedModule: payload.linkedModule,
        linkedRecordRef: payload.linkedRecordRef,
        uploadedBy: actor,
        uploadedAt: now,
        version: '1.0',
        fileSizeLabel: '420 KB',
        mimeLabel: payload.mimeLabel,
        status: 'Active',
        permissions: ['View', 'Download', 'Version Control'],
        versions: [{ version: '1.0', uploadedBy: actor, date: now, notes: 'Simulated upload' }],
        activityLog: [{ user: actor, action: 'Created simulated document record', date: now }],
      }
      mutate((prev) =>
        appendAudit({ ...prev, documents: [doc, ...prev.documents] }, 'Uploaded Document (Simulated)', 'Documents', docNum, 'None', payload.title)
      )
      notifyToast('Document Added', `${docNum} registered in simulated document store.`)
    },
    [currentUser, db.documents.length, mutate, notifyToast]
  )

  const addDocumentVersion: ErpContextValue['addDocumentVersion'] = useCallback(
    (docId, notes) => {
      const doc = db.documents.find((d) => d.id === docId)
      if (!doc) return
      const nextVer = (parseFloat(doc.version) + 0.1).toFixed(1)
      const now = new Date().toISOString().slice(0, 10)
      const actor = currentUser?.fullName || 'User'
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            documents: prev.documents.map((d) =>
              d.id === docId
                ? {
                    ...d,
                    version: nextVer,
                    versions: [{ version: nextVer, uploadedBy: actor, date: now, notes }, ...d.versions],
                    activityLog: [{ user: actor, action: `Uploaded v${nextVer}: ${notes}`, date: now }, ...d.activityLog],
                  }
                : d
            ),
          },
          'New Document Version',
          'Documents',
          doc.docNumber,
          `v${doc.version}`,
          `v${nextVer}`
        )
      )
      notifyToast('Version Uploaded', `${doc.docNumber} updated to v${nextVer}.`)
    },
    [currentUser, db.documents, mutate, notifyToast]
  )

  // --- ASSETS & LOGISTICS ---
  const createAsset: ErpContextValue['createAsset'] = useCallback(
    (payload) => {
      const emp = payload.assignedEmployeeId
        ? db.employees.find((e) => e.id === payload.assignedEmployeeId)
        : undefined
      const now = new Date().toISOString().slice(0, 10)
      const astNum = `NX-AST-${2000 + db.assets.length + 1}`
      const actor = currentUser?.fullName || 'Asset Admin'
      const ast: AssetRecord = {
        id: generateId('AST'),
        assetNumber: astNum,
        name: payload.name,
        category: payload.category,
        serialNumber: payload.serialNumber,
        acquisitionDate: now,
        acquisitionValue: payload.acquisitionValue,
        currentValue: payload.acquisitionValue,
        depreciationRate: 15,
        location: payload.location,
        department: payload.department,
        assignedEmployeeId: emp?.id,
        assignedEmployeeName: emp?.fullName,
        status: 'Active',
        history: [{ date: now, event: 'Asset acquired & capitalized to GL', actor }],
      }
      mutate((prev) => {
        const jId = generateId('JRN')
        const jRef = `JE-AST-${String(prev.journalEntries.length + 1).padStart(4, '0')}`
        const nextDb: ErpDatabase = {
          ...prev,
          assets: [ast, ...prev.assets],
          transactions: [
            {
              id: generateId('TX'),
              reference: `AST-${astNum}`,
              date: now,
              type: 'Asset',
              accountCode: '1500',
              department: payload.department,
              counterparty: payload.name,
              amount: payload.acquisitionValue,
              status: 'Posted',
              moduleRef: jRef,
            },
            ...prev.transactions,
          ],
          journalEntries: [
            {
              id: jId,
              reference: jRef,
              date: now,
              description: `Asset Capitalization — ${ast.name} (${astNum})`,
              department: payload.department,
              status: 'Posted',
              lines: [
                { id: generateId('JL'), accountCode: '1500', accountName: 'Property, Plant & Equipment', description: astNum, debit: payload.acquisitionValue, credit: 0 },
                { id: generateId('JL'), accountCode: '2010', accountName: 'Accounts Payable Control', description: 'Asset Acquisition', debit: 0, credit: payload.acquisitionValue },
              ],
              totalDebit: payload.acquisitionValue,
              totalCredit: payload.acquisitionValue,
              createdBy: actor,
              approvedBy: actor,
              postedAt: new Date().toISOString(),
              sourceModule: 'Asset Management',
              sourceRef: astNum,
              attachments: [],
              approvalHistory: [{ actor, role: currentUser?.role || 'Admin', action: 'Posted', comment: 'Capitalized automatically', timestamp: new Date().toISOString() }],
            },
            ...prev.journalEntries,
          ],
        }
        return appendAudit(nextDb, 'Capitalized New Asset', 'Assets', astNum, 'None', `${payload.name} ($${payload.acquisitionValue})`)
      })
      notifyToast('Asset Capitalized', `${astNum} recorded in Asset Register & General Ledger.`)
    },
    [currentUser, db.assets.length, db.employees, mutate, notifyToast]
  )

  const updateAssetStatus: ErpContextValue['updateAssetStatus'] = useCallback(
    (id, status, note) => {
      const ast = db.assets.find((a) => a.id === id)
      if (!ast) return
      const now = new Date().toISOString().slice(0, 10)
      const actor = currentUser?.fullName || 'Asset Manager'
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            assets: prev.assets.map((a) =>
              a.id === id
                ? {
                    ...a,
                    status,
                    currentValue: status === 'Disposed' ? 0 : a.currentValue,
                    history: [{ date: now, event: `${status}: ${note}`, actor }, ...a.history],
                  }
                : a
            ),
          },
          `Asset ${status}`,
          'Assets',
          ast.assetNumber,
          ast.status,
          status
        )
      )
      notifyToast(`Asset ${ast.assetNumber}`, `Status changed to ${status}.`)
    },
    [currentUser, db.assets, mutate, notifyToast]
  )

  const runDepreciationSimulation = useCallback(() => {
    let totalDep = 0
    const now = new Date().toISOString().slice(0, 10)
    const actor = currentUser?.fullName || 'Finance Manager'
    mutate((prev) => {
      const updatedAssets = prev.assets.map((a) => {
        if (a.status === 'Disposed' || a.currentValue <= 0) return a
        const monthlyDep = Math.round((a.acquisitionValue * (a.depreciationRate / 100)) / 12)
        const actualDep = Math.min(a.currentValue, monthlyDep)
        totalDep += actualDep
        return {
          ...a,
          currentValue: a.currentValue - actualDep,
          history: [{ date: now, event: `Monthly depreciation -$${actualDep}`, actor }, ...a.history],
        }
      })
      const jRef = `JE-DEP-${now}`
      const nextDb: ErpDatabase = {
        ...prev,
        assets: updatedAssets,
        journalEntries: [
          {
            id: generateId('JRN'),
            reference: jRef,
            date: now,
            description: 'Simulated Monthly Asset Depreciation Run',
            department: 'Finance & Accounting',
            status: 'Posted',
            lines: [
              { id: generateId('JL'), accountCode: '5400', accountName: 'Depreciation Expense', description: 'Monthly Depreciation', debit: totalDep, credit: 0 },
              { id: generateId('JL'), accountCode: '1550', accountName: 'Accumulated Depreciation', description: 'Accumulated Offset', debit: 0, credit: totalDep },
            ],
            totalDebit: totalDep,
            totalCredit: totalDep,
            createdBy: actor,
            approvedBy: actor,
            postedAt: new Date().toISOString(),
            sourceModule: 'Asset Management',
            sourceRef: 'DEP-SIM',
            attachments: [],
            approvalHistory: [{ actor, role: currentUser?.role || 'Manager', action: 'Posted', comment: 'Automated depreciation simulation', timestamp: new Date().toISOString() }],
          },
          ...prev.journalEntries,
        ],
      }
      return appendAudit(nextDb, 'Ran Depreciation Simulation', 'Assets', jRef, 'Unrun', `Posted $${totalDep}`)
    })
    notifyToast('Depreciation Simulated', 'Asset net book values updated and GL journal posted.', 'info')
  }, [currentUser, mutate, notifyToast])

  const createMaintenanceTicket: ErpContextValue['createMaintenanceTicket'] = useCallback(
    (payload) => {
      const ast = db.assets.find((a) => a.id === payload.assetId)
      if (!ast) return
      const m: MaintenanceRecord = {
        id: generateId('MNT'),
        ticketNumber: `WO-2026-${String(450 + db.maintenanceRecords.length + 1)}`,
        assetId: ast.id,
        assetName: ast.name,
        type: payload.type,
        description: payload.description,
        technician: payload.technician,
        scheduledDate: payload.scheduledDate,
        cost: payload.cost,
        status: 'Scheduled',
      }
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            maintenanceRecords: [m, ...prev.maintenanceRecords],
            assets: prev.assets.map((a) =>
              a.id === ast.id
                ? {
                    ...a,
                    status: 'Under Maintenance',
                    history: [{ date: payload.scheduledDate, event: `Maintenance scheduled (${m.ticketNumber})`, actor: currentUser?.fullName || 'Tech' }, ...a.history],
                  }
                : a
            ),
          },
          'Scheduled Asset Maintenance',
          'Assets',
          m.ticketNumber,
          'None',
          ast.assetNumber
        )
      )
      notifyToast('Maintenance Scheduled', `${m.ticketNumber} created for ${ast.name}.`)
    },
    [currentUser, db.assets, db.maintenanceRecords.length, mutate, notifyToast]
  )

  const completeMaintenanceTicket: ErpContextValue['completeMaintenanceTicket'] = useCallback(
    (id) => {
      const m = db.maintenanceRecords.find((x) => x.id === id)
      if (!m) return
      const now = new Date().toISOString().slice(0, 10)
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            maintenanceRecords: prev.maintenanceRecords.map((x) =>
              x.id === id ? { ...x, status: 'Completed', completedDate: now } : x
            ),
            assets: prev.assets.map((a) =>
              a.id === m.assetId
                ? {
                    ...a,
                    status: 'Active',
                    history: [{ date: now, event: `Maintenance completed (${m.ticketNumber}, $${m.cost})`, actor: m.technician }, ...a.history],
                  }
                : a
            ),
          },
          'Completed Maintenance',
          'Assets',
          m.ticketNumber,
          m.status,
          'Completed'
        )
      )
      notifyToast('Maintenance Completed', `${m.ticketNumber} closed and asset restored to Active.`)
    },
    [db.maintenanceRecords, mutate, notifyToast]
  )

  const createVehicle: ErpContextValue['createVehicle'] = useCallback(
    (payload) => {
      const v: VehicleRecord = { ...payload, id: generateId('VEH') }
      mutate((prev) =>
        appendAudit({ ...prev, vehicles: [v, ...prev.vehicles] }, 'Registered Fleet Vehicle', 'Logistics', v.plateNumber, 'None', v.model)
      )
      notifyToast('Vehicle Added', `${v.plateNumber} added to fleet register.`)
    },
    [mutate, notifyToast]
  )

  const createShipment: ErpContextValue['createShipment'] = useCallback(
    (payload) => {
      const s: LogisticsShipment = {
        ...payload,
        id: generateId('SHP'),
        shipmentNumber: `SHP-2026-${String(620 + db.shipments.length + 1)}`,
        status: 'Dispatched',
      }
      mutate((prev) =>
        appendAudit({ ...prev, shipments: [s, ...prev.shipments] }, 'Dispatched Shipment', 'Logistics', s.shipmentNumber, 'None', `${s.origin} -> ${s.destination}`)
      )
      notifyToast('Shipment Dispatched', `${s.shipmentNumber} is now Dispatched.`)
    },
    [db.shipments.length, mutate, notifyToast]
  )

  const updateShipmentStatus: ErpContextValue['updateShipmentStatus'] = useCallback(
    (id, status) => {
      const s = db.shipments.find((x) => x.id === id)
      if (!s) return
      mutate((prev) =>
        appendAudit(
          { ...prev, shipments: prev.shipments.map((x) => (x.id === id ? { ...x, status } : x)) },
          'Updated Shipment Status',
          'Logistics',
          s.shipmentNumber,
          s.status,
          status
        )
      )
      notifyToast(`Shipment ${s.shipmentNumber}`, `Status updated to ${status}.`)
    },
    [db.shipments, mutate, notifyToast]
  )

  // --- INTEGRATIONS & ADMIN ---
  const retryIntegration: ErpContextValue['retryIntegration'] = useCallback(
    (id) => {
      const now = new Date().toISOString()
      const intg = db.integrations.find((i) => i.id === id)
      if (!intg) return
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            integrations: prev.integrations.map((i) =>
              i.id === id
                ? {
                    ...i,
                    status: 'Connected',
                    failedMessages: 0,
                    retryCount: i.retryCount + 1,
                    lastError: undefined,
                    lastSync: now,
                    messagesProcessed: i.messagesProcessed + i.failedMessages,
                    logs: [
                      {
                        id: generateId('IL'),
                        timestamp: now,
                        direction: 'Outbound' as const,
                        reference: `RETRY-${now.slice(11, 19)}`,
                        status: 'Success' as const,
                        message: `Retried ${i.failedMessages || 1} queued message(s) successfully (Simulated).`,
                      },
                      ...i.logs,
                    ].slice(0, 25),
                  }
                : i
            ),
          },
          'Retried Integration Queue',
          'Integrations',
          intg.name,
          `${intg.failedMessages} failed`,
          'Connected / 0 failed'
        )
      )
      notifyToast('Retry Successful', `${intg.name} failed messages cleared (simulated).`)
    },
    [db.integrations, mutate, notifyToast]
  )

  const triggerIntegrationSync: ErpContextValue['triggerIntegrationSync'] = useCallback(
    (id) => {
      const now = new Date().toISOString()
      const intg = db.integrations.find((i) => i.id === id)
      if (!intg) return
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            integrations: prev.integrations.map((i) =>
              i.id === id
                ? {
                    ...i,
                    lastSync: now,
                    messagesProcessed: i.messagesProcessed + 3,
                    logs: [
                      {
                        id: generateId('IL'),
                        timestamp: now,
                        direction: 'Inbound' as const,
                        reference: `SYNC-${now.slice(11, 19)}`,
                        status: 'Success' as const,
                        message: 'Manual sync completed (3 simulated messages processed).',
                      },
                      ...i.logs,
                    ].slice(0, 25),
                  }
                : i
            ),
          },
          'Triggered Simulated Sync',
          'Integrations',
          intg.name,
          intg.lastSync,
          now
        )
      )
      notifyToast('Sync Completed', `${intg.name} synchronised (simulated).`, 'info')
    },
    [db.integrations, mutate, notifyToast]
  )

  const createUser: ErpContextValue['createUser'] = useCallback(
    (payload) => {
      const u: DemoUser = { ...payload, id: generateId('USR'), lastLogin: 'Never' }
      mutate((prev) =>
        appendAudit({ ...prev, users: [u, ...prev.users] }, 'Created Demo User', 'Administration', u.username, 'None', u.role)
      )
      notifyToast('User Created', `${u.fullName} assigned role ${u.role}.`)
    },
    [mutate, notifyToast]
  )

  const updateUserRoleAndStatus: ErpContextValue['updateUserRoleAndStatus'] = useCallback(
    (id, role, active) => {
      const target = db.users.find((u) => u.id === id)
      if (!target) return
      mutate((prev) =>
        appendAudit(
          {
            ...prev,
            users: prev.users.map((u) => (u.id === id ? { ...u, role, active } : u)),
          },
          'Updated User Role/Status',
          'Administration',
          target.username,
          `${target.role} (${target.active ? 'Active' : 'Inactive'})`,
          `${role} (${active ? 'Active' : 'Inactive'})`
        )
      )
      notifyToast('User Updated', `${target.fullName} updated.`)
    },
    [db.users, mutate, notifyToast]
  )

  const updateOrgConfig: ErpContextValue['updateOrgConfig'] = useCallback(
    (patch) => {
      mutate((prev) =>
        appendAudit(
          { ...prev, config: { ...prev.config, ...patch } },
          'Updated Organisation Configuration',
          'Administration',
          'ORG-CFG',
          'Previous config',
          Object.keys(patch).join(', ')
        )
      )
      notifyToast('Configuration Saved', 'Enterprise settings updated.')
    },
    [mutate, notifyToast]
  )

  const simulateBackupNow = useCallback(() => {
    const now = new Date().toISOString()
    mutate((prev) => {
      let next = { ...prev, config: { ...prev.config, lastBackupAt: now } }
      next = pushNotification(next, 'Simulated Snapshot Completed', 'Local demonstration snapshot recorded.', 'success', 'Administration')
      return appendAudit(next, 'Simulated System Backup', 'Administration', 'SYS-BKP', prev.config.lastBackupAt, now)
    })
    notifyToast('Backup Simulated', 'Snapshot timestamp updated in system health panel.', 'info')
  }, [mutate, notifyToast])

  return (
    <ErpContext.Provider
      value={{
        db,
        currentUser,
        toasts,
        dismissToast,
        notifyToast,
        can,
        loginAsUser,
        switchRole,
        logout,
        resetAllDemoData,
        markNotificationRead,
        markAllNotificationsRead,
        createJournalEntry,
        advanceJournalStatus,
        reverseJournalEntry,
        registerSupplierInvoice,
        advanceSupplierInvoice,
        autoMatchBankStatements,
        manualMatchBankLine,
        createEmployee,
        updateEmployee,
        submitLeaveRequest,
        reviewLeaveRequest,
        updatePayrollRule,
        createPayrollRun,
        advancePayrollRun,
        createPerformanceCycle,
        createPerformanceGoal,
        updateGoalProgress,
        createAppraisal,
        approveAppraisal,
        createSupplier,
        updateSupplierStatus,
        createRequisition,
        updateRequisitionStatus,
        convertRequisitionToPO,
        createPurchaseOrder,
        advancePurchaseOrder,
        receivePurchaseOrderGoods,
        createContract,
        adjustInventoryStock,
        createPaymentBatchFromInvoices,
        advancePaymentBatch,
        createRiskItem,
        updateRiskStatus,
        createAuditFinding,
        advanceAuditFinding,
        createIncident,
        updateIncidentStatus,
        actOnWorkflowTask,
        uploadDocumentSimulation,
        addDocumentVersion,
        createAsset,
        updateAssetStatus,
        runDepreciationSimulation,
        createMaintenanceTicket,
        completeMaintenanceTicket,
        createVehicle,
        createShipment,
        updateShipmentStatus,
        retryIntegration,
        triggerIntegrationSync,
        createUser,
        updateUserRoleAndStatus,
        updateOrgConfig,
        simulateBackupNow,
      }}
    >
      {children}
    </ErpContext.Provider>
  )
}

export function useErp() {
  const ctx = useContext(ErpContext)
  if (!ctx) throw new Error('useErp must be used inside ErpProvider')
  return ctx
}
