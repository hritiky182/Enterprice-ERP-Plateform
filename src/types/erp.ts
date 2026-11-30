export type UserRole =
  | 'System Administrator'
  | 'Executive'
  | 'Finance Manager'
  | 'Finance Officer'
  | 'HR Manager'
  | 'HR Officer'
  | 'Payroll Approver'
  | 'Procurement Manager'
  | 'Procurement Officer'
  | 'Treasury Officer'
  | 'Risk Manager'
  | 'Auditor'
  | 'Department Manager'
  | 'Employee'

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'export'
  | 'configure'

export type ModuleKey =
  | 'dashboard'
  | 'finance'
  | 'hr'
  | 'payroll'
  | 'performance'
  | 'procurement'
  | 'treasury'
  | 'risk'
  | 'audit'
  | 'workflow'
  | 'documents'
  | 'assets'
  | 'logistics'
  | 'reports'
  | 'integrations'
  | 'administration'

export interface DemoUser {
  id: string
  username: string
  fullName: string
  email: string
  role: UserRole
  department: string
  employeeId?: string
  active: boolean
  lastLogin: string
}

export type AccountCategory = 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense'

export interface Account {
  id: string
  code: string
  name: string
  category: AccountCategory
  balance: number
  active: boolean
}

export interface JournalLine {
  id: string
  accountCode: string
  accountName: string
  description: string
  debit: number
  credit: number
}

export type JournalStatus = 'Draft' | 'Submitted' | 'Under Review' | 'Approved' | 'Posted' | 'Reversed'

export interface ApprovalStepRecord {
  actor: string
  role: string
  action: string
  comment: string
  timestamp: string
}

export interface JournalEntry {
  id: string
  reference: string
  date: string
  description: string
  department: string
  status: JournalStatus
  lines: JournalLine[]
  totalDebit: number
  totalCredit: number
  createdBy: string
  approvedBy?: string
  postedAt?: string
  sourceModule?: string
  sourceRef?: string
  attachments: string[]
  approvalHistory: ApprovalStepRecord[]
}

export interface FinanceTransaction {
  id: string
  reference: string
  date: string
  type: 'Revenue' | 'Expense' | 'Payment' | 'Receipt' | 'Payroll' | 'Asset'
  accountCode: string
  department: string
  counterparty: string
  amount: number
  status: 'Posted' | 'Pending' | 'Reconciled' | 'Exception'
  moduleRef?: string
}

export type InvoiceStatus =
  | 'Draft'
  | 'Submitted'
  | 'Reviewed'
  | 'Approved'
  | 'Payment Pending'
  | 'Paid'
  | 'Overdue'

export interface SupplierInvoice {
  id: string
  invoiceNumber: string
  supplierId: string
  supplierName: string
  poId?: string
  poNumber?: string
  department: string
  issueDate: string
  dueDate: string
  amount: number
  taxAmount: number
  totalAmount: number
  paidAmount: number
  status: InvoiceStatus
  description: string
  validatedBy?: string
  approvedBy?: string
  glJournalId?: string
}

export interface CustomerInvoice {
  id: string
  invoiceNumber: string
  customerCode: string
  customerName: string
  department: string
  issueDate: string
  dueDate: string
  amount: number
  paidAmount: number
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue'
  description: string
}

export interface Budget {
  id: string
  fiscalYear: string
  department: string
  costCentre: string
  category: string
  allocatedAmount: number
  revisedAmount: number
  actualAmount: number
  status: 'Draft' | 'Submitted' | 'Approved'
  monthlyBreakdown: { month: string; planned: number; actual: number }[]
}

export interface BankAccount {
  id: string
  bankName: string
  accountName: string
  accountNumber: string
  currency: string
  balance: number
  status: 'Active' | 'Inactive'
  lastReconciledDate: string
}

export interface BankStatementLine {
  id: string
  bankAccountId: string
  date: string
  reference: string
  description: string
  amount: number
  type: 'Credit' | 'Debit'
  status: 'Matched' | 'Unmatched' | 'Exception'
  matchedTransactionRef?: string
}

export type EmployeeLifecycleStatus =
  | 'Onboarding'
  | 'Active'
  | 'Employment Changes'
  | 'Separation'

export interface Employee {
  id: string
  employeeNumber: string
  firstName: string
  lastName: string
  fullName: string
  email: string
  phone: string
  department: string
  costCentre: string
  jobTitle: string
  location: string
  employmentType: 'Full-Time' | 'Contract' | 'Part-Time'
  status: EmployeeLifecycleStatus
  joiningDate: string
  managerName: string
  basicSalary: number
  allowances: number
  benefitsTotal: number
  bankAccountName: string
  bankAccountNumber: string
  leaveBalances: {
    annual: number
    sick: number
    personal: number
  }
  history: { date: string; change: string; actor: string }[]
  documents: string[]
}

export interface LeaveRequest {
  id: string
  employeeId: string
  employeeName: string
  department: string
  leaveType: 'Annual' | 'Sick' | 'Personal' | 'Parental' | 'Study'
  startDate: string
  endDate: string
  days: number
  reason: string
  status: 'Applied' | 'Manager Review' | 'Approved' | 'Rejected'
  reviewedBy?: string
  reviewNotes?: string
  createdAt: string
}

export interface BenefitPlan {
  id: string
  name: string
  category: 'Health' | 'Retirement' | 'Wellness' | 'Transport' | 'Housing'
  eligibility: string
  employerContribution: number
  employeeContribution: number
  payrollTreatment: 'Taxable' | 'Non-Taxable'
  active: boolean
  enrolledCount: number
}

export interface PayrollRule {
  id: string
  code: string
  name: string
  type: 'Statutory Deduction' | 'Voluntary Deduction' | 'Allowance'
  ratePercent: number
  fixedAmount: number
  active: boolean
  description: string
}

export interface PayrollLine {
  employeeId: string
  employeeNumber: string
  employeeName: string
  department: string
  basicSalary: number
  allowances: number
  benefits: number
  performanceBonus: number
  grossSalary: number
  statutoryDeduction: number
  otherDeductions: number
  totalDeductions: number
  netSalary: number
  hasException: boolean
  exceptionReason?: string
}

export type PayrollStatus =
  | 'Draft'
  | 'Calculation'
  | 'Validation'
  | 'Approval'
  | 'Payment Preparation'
  | 'Completed'

export interface PayrollRun {
  id: string
  periodLabel: string
  periodStart: string
  periodEnd: string
  status: PayrollStatus
  preparedBy: string
  reviewedBy?: string
  approvedBy?: string
  releasedBy?: string
  totalGross: number
  totalDeductions: number
  totalNet: number
  employeeCount: number
  exceptionsCount: number
  glJournalId?: string
  paymentBatchId?: string
  lines: PayrollLine[]
  createdAt: string
}

export interface PerformanceCycle {
  id: string
  title: string
  year: string
  startDate: string
  endDate: string
  status: 'Planning' | 'Active' | 'Review' | 'Closed'
}

export type PerformanceWorkflowStatus =
  | 'Goal Setting'
  | 'Employee Review'
  | 'Manager Review'
  | 'Final Evaluation'
  | 'Approved'

export interface PerformanceGoal {
  id: string
  cycleId: string
  employeeId: string
  employeeName: string
  department: string
  title: string
  kpiMetric: string
  targetValue: string
  currentValue: string
  progressPercent: number
  weight: number
  status: PerformanceWorkflowStatus
  selfComments?: string
  managerComments?: string
  rating?: number
}

export interface Appraisal {
  id: string
  cycleId: string
  employeeId: string
  employeeName: string
  department: string
  jobTitle: string
  reviewerName: string
  overallScore: number
  ratingLabel: 'Outstanding' | 'Exceeds Expectations' | 'Meets Expectations' | 'Needs Improvement'
  status: PerformanceWorkflowStatus
  recommendedTraining?: string
  incentiveRecommended: boolean
  incentiveAmount: number
  incentiveApprovedForPayroll: boolean
  completedAt?: string
}

export interface TrainingProgram {
  id: string
  employeeId: string
  employeeName: string
  department: string
  title: string
  provider: string
  category: string
  status: 'Recommended' | 'Enrolled' | 'In Progress' | 'Completed'
  targetDate: string
  linkedAppraisalId?: string
}

export interface Supplier {
  id: string
  code: string
  name: string
  category: string
  contactPerson: string
  email: string
  phone: string
  location: string
  status: 'Pending' | 'Active' | 'Suspended' | 'Inactive'
  rating: number
  totalSpend: number
  bankName: string
  bankAccount: string
}

export interface RequisitionItem {
  name: string
  quantity: number
  unitPrice: number
}

export interface Requisition {
  id: string
  reqNumber: string
  title: string
  department: string
  requestedBy: string
  requestDate: string
  requiredDate: string
  items: RequisitionItem[]
  estimatedTotal: number
  justification: string
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Approved' | 'Rejected' | 'Converted'
  approvedBy?: string
}

export interface PurchaseOrderItem {
  itemId?: string
  name: string
  quantity: number
  receivedQty: number
  unitPrice: number
}

export type PurchaseOrderStatus =
  | 'Draft'
  | 'Submitted'
  | 'Approved'
  | 'Issued'
  | 'Partially Received'
  | 'Completed'
  | 'Cancelled'

export interface PurchaseOrder {
  id: string
  poNumber: string
  requisitionId?: string
  supplierId: string
  supplierName: string
  department: string
  orderDate: string
  deliveryDate: string
  items: PurchaseOrderItem[]
  subtotal: number
  tax: number
  totalAmount: number
  status: PurchaseOrderStatus
  approvedBy?: string
}

export interface Contract {
  id: string
  contractNumber: string
  title: string
  supplierId: string
  supplierName: string
  owner: string
  startDate: string
  endDate: string
  renewalDate: string
  value: number
  status: 'Draft' | 'Active' | 'Expiring Soon' | 'Expired' | 'Renewed'
  obligations: string
}

export interface InventoryItem {
  id: string
  sku: string
  name: string
  category: string
  warehouse: string
  unit: string
  quantityOnHand: number
  reorderLevel: number
  unitCost: number
  totalValue: number
  lastUpdated: string
}

export interface InventoryMovement {
  id: string
  itemId: string
  itemName: string
  type: 'Receipt' | 'Issue' | 'Transfer' | 'Adjustment'
  quantity: number
  reference: string
  date: string
  performedBy: string
  notes: string
}

export type PaymentBatchStatus =
  | 'Prepared'
  | 'Submitted'
  | 'Checked'
  | 'Approved'
  | 'Released'
  | 'Reconciled'

export interface PaymentBatchItem {
  id: string
  payeeName: string
  reference: string
  invoiceId?: string
  payrollRunId?: string
  amount: number
  status: string
}

export interface PaymentBatch {
  id: string
  batchNumber: string
  title: string
  paymentDate: string
  bankAccountId: string
  bankAccountName: string
  totalAmount: number
  itemCount: number
  status: PaymentBatchStatus
  preparedBy: string
  checkedBy?: string
  approvedBy?: string
  releasedBy?: string
  duplicateWarning?: boolean
  items: PaymentBatchItem[]
  glJournalId?: string
}

export interface RiskItem {
  id: string
  riskCode: string
  title: string
  category: 'Operational' | 'Financial' | 'Compliance' | 'Strategic' | 'Cyber' | 'Supply Chain'
  description: string
  likelihood: 1 | 2 | 3 | 4 | 5
  impact: 1 | 2 | 3 | 4 | 5
  score: number
  owner: string
  department: string
  mitigationPlan: string
  dueDate: string
  status: 'Open' | 'Mitigating' | 'Monitoring' | 'Closed'
}

export interface ComplianceObligation {
  id: string
  code: string
  title: string
  category: string
  owner: string
  department: string
  dueDate: string
  status: 'Compliant' | 'Due Soon' | 'Non-Compliant' | 'Under Review'
  evidenceNotes: string
  lastReviewed: string
}

export interface AuditEngagement {
  id: string
  code: string
  title: string
  scope: string
  leadAuditor: string
  startDate: string
  endDate: string
  status: 'Planned' | 'Fieldwork' | 'Reporting' | 'Closed'
}

export type AuditFindingStatus =
  | 'Open'
  | 'Assigned'
  | 'Action in Progress'
  | 'Submitted for Review'
  | 'Closed'

export interface AuditFinding {
  id: string
  findingNumber: string
  engagementId: string
  title: string
  severity: 'Critical' | 'High' | 'Medium' | 'Low'
  department: string
  owner: string
  description: string
  correctiveAction: string
  dueDate: string
  status: AuditFindingStatus
  evidenceNotes?: string
  reviewedBy?: string
}

export interface IncidentRecord {
  id: string
  incidentNumber: string
  title: string
  category: 'Operational' | 'Security' | 'Safety' | 'Financial' | 'Vendor'
  priority: 'Critical' | 'High' | 'Medium' | 'Low'
  department: string
  owner: string
  reportedDate: string
  status: 'Open' | 'Investigating' | 'Escalated' | 'Resolved' | 'Closed'
  resolutionNotes?: string
}

export interface WorkflowTask {
  id: string
  title: string
  module: string
  recordType: string
  recordId: string
  recordRef: string
  stage: string
  assignedRole: UserRole
  assignedTo: string
  requestedBy: string
  dueDate: string
  slaHours: number
  isOverdue: boolean
  status: 'Pending' | 'Approved' | 'Rejected' | 'Returned'
  amount?: number
  comments: ApprovalStepRecord[]
  createdAt: string
}

export interface DocumentRecord {
  id: string
  docNumber: string
  title: string
  folder: string
  category: string
  tags: string[]
  linkedModule: string
  linkedRecordId?: string
  linkedRecordRef?: string
  uploadedBy: string
  uploadedAt: string
  version: string
  fileSizeLabel: string
  mimeLabel: string
  status: 'Draft' | 'Active' | 'Archived'
  permissions: string[]
  versions: { version: string; uploadedBy: string; date: string; notes: string }[]
  activityLog: { user: string; action: string; date: string }[]
}

export interface AssetRecord {
  id: string
  assetNumber: string
  name: string
  category: string
  serialNumber: string
  acquisitionDate: string
  acquisitionValue: number
  currentValue: number
  depreciationRate: number
  location: string
  department: string
  assignedEmployeeId?: string
  assignedEmployeeName?: string
  status: 'Active' | 'Under Maintenance' | 'Transferred' | 'Pending Disposal' | 'Disposed'
  history: { date: string; event: string; actor: string }[]
}

export interface MaintenanceRecord {
  id: string
  ticketNumber: string
  assetId: string
  assetName: string
  type: 'Preventive' | 'Corrective' | 'Inspection'
  description: string
  technician: string
  scheduledDate: string
  completedDate?: string
  cost: number
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Overdue'
}

export interface VehicleRecord {
  id: string
  plateNumber: string
  model: string
  category: string
  assignedDriver: string
  department: string
  status: 'Available' | 'In Transit' | 'Maintenance'
  mileage: number
  nextServiceDate: string
  fuelSpendYtd: number
}

export interface LogisticsShipment {
  id: string
  shipmentNumber: string
  origin: string
  destination: string
  carrier: string
  responsiblePerson: string
  dispatchDate: string
  etaDate: string
  status: 'Requested' | 'Dispatched' | 'In Transit' | 'Delivered'
  itemsSummary: string
  weightKg: number
}

export interface IntegrationLog {
  id: string
  timestamp: string
  direction: 'Inbound' | 'Outbound'
  reference: string
  status: 'Success' | 'Failed' | 'Duplicate Blocked'
  message: string
}

export interface IntegrationEndpoint {
  id: string
  name: string
  category: string
  description: string
  status: 'Connected' | 'Degraded' | 'Simulated Offline'
  lastSync: string
  messagesProcessed: number
  failedMessages: number
  retryCount: number
  lastError?: string
  logs: IntegrationLog[]
}

export interface AuditLogEntry {
  id: string
  timestamp: string
  user: string
  role: string
  action: string
  module: string
  recordRef: string
  previousValue: string
  newValue: string
}

export interface AppNotification {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  module: string
  link?: string
  read: boolean
  timestamp: string
}

export interface OrgConfig {
  companyName: string
  tagline: string
  currencyCode: string
  currencySymbol: string
  fiscalYear: string
  departments: string[]
  costCentres: string[]
  locations: string[]
  jobTitles: string[]
  leaveTypes: string[]
  assetCategories: string[]
  documentCategories: string[]
  rtoHours: number
  rpoMinutes: number
  lastBackupAt: string
  storageUsedMb: number
}

export interface MonthlyFinancialPoint {
  month: string
  revenue: number
  expenses: number
  budget: number
  cashInflow: number
  cashOutflow: number
}

export interface ErpDatabase {
  version: number
  config: OrgConfig
  users: DemoUser[]
  accounts: Account[]
  journalEntries: JournalEntry[]
  transactions: FinanceTransaction[]
  supplierInvoices: SupplierInvoice[]
  customerInvoices: CustomerInvoice[]
  budgets: Budget[]
  bankAccounts: BankAccount[]
  bankStatementLines: BankStatementLine[]
  employees: Employee[]
  leaveRequests: LeaveRequest[]
  benefitPlans: BenefitPlan[]
  payrollRules: PayrollRule[]
  payrollRuns: PayrollRun[]
  performanceCycles: PerformanceCycle[]
  performanceGoals: PerformanceGoal[]
  appraisals: Appraisal[]
  trainingPrograms: TrainingProgram[]
  suppliers: Supplier[]
  requisitions: Requisition[]
  purchaseOrders: PurchaseOrder[]
  contracts: Contract[]
  inventoryItems: InventoryItem[]
  inventoryMovements: InventoryMovement[]
  paymentBatches: PaymentBatch[]
  risks: RiskItem[]
  complianceObligations: ComplianceObligation[]
  auditEngagements: AuditEngagement[]
  auditFindings: AuditFinding[]
  incidents: IncidentRecord[]
  workflowTasks: WorkflowTask[]
  documents: DocumentRecord[]
  assets: AssetRecord[]
  maintenanceRecords: MaintenanceRecord[]
  vehicles: VehicleRecord[]
  shipments: LogisticsShipment[]
  integrations: IntegrationEndpoint[]
  auditTrail: AuditLogEntry[]
  notifications: AppNotification[]
  monthlyFinancials: MonthlyFinancialPoint[]
}
