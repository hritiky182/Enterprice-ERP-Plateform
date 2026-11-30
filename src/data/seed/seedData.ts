import type {
  Account,
  AppNotification,
  Appraisal,
  AssetRecord,
  AuditEngagement,
  AuditFinding,
  AuditLogEntry,
  BankAccount,
  BankStatementLine,
  BenefitPlan,
  Budget,
  ComplianceObligation,
  Contract,
  CustomerInvoice,
  DemoUser,
  DocumentRecord,
  Employee,
  ErpDatabase,
  FinanceTransaction,
  IncidentRecord,
  IntegrationEndpoint,
  InventoryItem,
  InventoryMovement,
  JournalEntry,
  LeaveRequest,
  LogisticsShipment,
  MaintenanceRecord,
  MonthlyFinancialPoint,
  OrgConfig,
  PaymentBatch,
  PayrollLine,
  PayrollRule,
  PayrollRun,
  PerformanceCycle,
  PerformanceGoal,
  PurchaseOrder,
  Requisition,
  RiskItem,
  Supplier,
  SupplierInvoice,
  TrainingProgram,
  UserRole,
  VehicleRecord,
  WorkflowTask,
} from '@/types/erp'

// Deterministic pseudo-random generator so initial seed data is reproducible & fast
function createRng(seed = 20261130) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const FIRST_NAMES = [
  'Claire', 'Marcus', 'Elena', 'Julian', 'Nadia', 'Liam', 'Sophia', 'Devon',
  'Hannah', 'Owen', 'Maya', 'Victor', 'Rachel', 'Lucas', 'Tessa', 'Ethan',
  'Camille', 'Adrian', 'Iris', 'Nathan', 'Valerie', 'Gavin', 'Serena', 'Caleb',
  'Leah', 'Damian', 'Nora', 'Grant', 'Audrey', 'Trevor', 'Simone', 'Felix',
]

const LAST_NAMES = [
  'Bennett', 'Mercer', 'Vance', 'Keller', 'Sterling', 'Donovan', 'Holloway', 'Cross',
  'Whitman', 'Gallagher', 'Prescott', 'Sinclair', 'Fletcher', 'Dalton', 'Bramwell', 'Harding',
  'Carver', 'Langley', 'Ashford', 'Sutton', 'Rowland', 'Kensington', 'Beckett', 'Thornton',
  'Merritt', 'Caldwell', 'Elliot', 'Hayden', 'Winslow', 'hartman', 'Grayson', 'Redmond',
].map((n) => n.charAt(0).toUpperCase() + n.slice(1))

const DEPARTMENTS = [
  'Finance & Accounting',
  'Human Resources',
  'Information Technology',
  'Procurement & Supply',
  'Operations & Logistics',
  'Treasury & Capital',
  'Risk & Compliance',
  'Facilities & Assets',
  'Commercial Sales',
  'Engineering Services',
]

const COST_CENTRES = [
  'CC-100 Corporate HQ',
  'CC-200 Finance & Treasury',
  'CC-300 People & Culture',
  'CC-400 Supply Chain Ops',
  'CC-500 Digital Platforms',
  'CC-600 Field Operations',
  'CC-700 Assurance & Risk',
  'CC-800 Commercial Growth',
]

const LOCATIONS = [
  'Northbridge HQ',
  'Harborview Hub',
  'Crestwood Campus',
  'Oakridge Depot',
  'Silverton Regional Office',
  'Portvale Logistics Park',
]

const JOB_TITLES = [
  'Senior Analyst',
  'Operations Specialist',
  'Department Lead',
  'Financial Controller',
  'Procurement Coordinator',
  'HR Business Partner',
  'Systems Engineer',
  'Logistics Supervisor',
  'Compliance Specialist',
  'Treasury Analyst',
  'Project Manager',
  'Asset Administrator',
]

const SUPPLIER_PREFIXES = [
  'Northstar', 'Crestline', 'Silveroak', 'Meridian', 'Vanguard', 'Harborlight',
  'Apex', 'Bluewater', 'Ironwood', 'Clearview', 'Summit', 'Bridgestone',
  'Veridian', 'Cobalt', 'Pinnacle', 'Keystone', 'Horizon', 'Beacon',
  'Alderbrook', 'Westfield',
]

const SUPPLIER_SUFFIXES = [
  'Precision Ltd', 'Industrial Supply', 'Systems Corp', 'Logistics Group',
  'Commercial Services', 'Tech Solutions', 'Equipment Partners', 'Materials Inc',
]

const SUPPLIER_CATEGORIES = [
  'IT & Cloud Services',
  'Office & Facilities',
  'Fleet & Logistics',
  'Industrial Equipment',
  'Professional Advisory',
  'Security & Safety',
]

const ISO_DAY = (daysOffset: number) => {
  const base = new Date(2026, 10, 30) // Nov 30, 2026
  base.setDate(base.getDate() + daysOffset)
  return base.toISOString().slice(0, 10)
}

export function createSeedDatabase(): ErpDatabase {
  const rand = createRng(48291)
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)]
  const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min

  const config: OrgConfig = {
    companyName: 'Nexora Enterprise',
    tagline: 'One platform. Connected operations.',
    currencyCode: 'USD',
    currencySymbol: '$',
    fiscalYear: 'FY2026',
    departments: DEPARTMENTS,
    costCentres: COST_CENTRES,
    locations: LOCATIONS,
    jobTitles: JOB_TITLES,
    leaveTypes: ['Annual', 'Sick', 'Personal', 'Parental', 'Study'],
    assetCategories: ['IT Hardware', 'Machinery', 'Vehicles', 'Office Equipment', 'Facilities'],
    documentCategories: ['Policy', 'Contract', 'Invoice', 'Audit Evidence', 'HR Record', 'Technical Spec'],
    rtoHours: 2,
    rpoMinutes: 15,
    lastBackupAt: '2026-11-30T04:00:00Z',
    storageUsedMb: 1420,
  }

  // 1. 500 Fictional Employees
  const employees: Employee[] = []
  const deptManagers: Record<string, string> = {}

  for (let i = 1; i <= 500; i++) {
    const firstName = FIRST_NAMES[(i * 7 + int(0, 5)) % FIRST_NAMES.length]
    const lastName = LAST_NAMES[(i * 11 + int(0, 5)) % LAST_NAMES.length]
    const fullName = `${firstName} ${lastName}`
    const dept = DEPARTMENTS[(i - 1) % DEPARTMENTS.length]
    if (!deptManagers[dept]) {
      deptManagers[dept] = fullName
    }
    const statusPool: Employee['status'][] = [
      'Active', 'Active', 'Active', 'Active', 'Active', 'Active',
      'Onboarding', 'Employment Changes', 'Separation',
    ]
    const status = i <= 15 ? 'Active' : pick(statusPool)
    const basicSalary = int(42, 145) * 100
    const allowances = Math.round(basicSalary * (0.1 + rand() * 0.12))
    const benefitsTotal = int(350, 950)
    const joinYear = int(2019, 2026)
    const joinMonth = String(int(1, 11)).padStart(2, '0')
    const joinDay = String(int(1, 28)).padStart(2, '0')

    employees.push({
      id: `EMP-${String(i).padStart(4, '0')}`,
      employeeNumber: `NX-${1000 + i}`,
      firstName,
      lastName,
      fullName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@nexora-demo.example`,
      phone: `+1-555-${String(200 + (i % 799)).padStart(3, '0')}-${String(1000 + (i * 13) % 8999)}`,
      department: dept,
      costCentre: COST_CENTRES[(i - 1) % COST_CENTRES.length],
      jobTitle: i <= 10 ? `${dept.split(' ')[0]} Director` : pick(JOB_TITLES),
      location: pick(LOCATIONS),
      employmentType: i % 12 === 0 ? 'Contract' : i % 25 === 0 ? 'Part-Time' : 'Full-Time',
      status,
      joiningDate: `${joinYear}-${joinMonth}-${joinDay}`,
      managerName: deptManagers[dept],
      basicSalary,
      allowances,
      benefitsTotal,
      bankAccountName: fullName,
      bankAccountNumber: `****${String(3400 + i).slice(-4)}`,
      leaveBalances: {
        annual: int(8, 22),
        sick: int(4, 10),
        personal: int(2, 5),
      },
      history: [
        {
          date: `${joinYear}-${joinMonth}-${joinDay}`,
          change: 'Onboarded into enterprise directory',
          actor: 'HR Operations',
        },
      ],
      documents: [`Contract_${1000 + i}.pdf`, `ID_Verification_${1000 + i}.pdf`],
    })
  }

  // 2. Demo Users covering all 14 Roles
  const roleSeeds: { role: UserRole; name: string; dept: string; empIdx: number }[] = [
    { role: 'System Administrator', name: 'Claire Bennett', dept: 'Information Technology', empIdx: 0 },
    { role: 'Executive', name: 'Marcus Vance', dept: 'Finance & Accounting', empIdx: 1 },
    { role: 'Finance Manager', name: 'Elena Mercer', dept: 'Finance & Accounting', empIdx: 2 },
    { role: 'Finance Officer', name: 'Julian Keller', dept: 'Finance & Accounting', empIdx: 3 },
    { role: 'HR Manager', name: 'Nadia Sterling', dept: 'Human Resources', empIdx: 4 },
    { role: 'HR Officer', name: 'Liam Donovan', dept: 'Human Resources', empIdx: 5 },
    { role: 'Payroll Approver', name: 'Sophia Holloway', dept: 'Finance & Accounting', empIdx: 6 },
    { role: 'Procurement Manager', name: 'Devon Cross', dept: 'Procurement & Supply', empIdx: 7 },
    { role: 'Procurement Officer', name: 'Hannah Whitman', dept: 'Procurement & Supply', empIdx: 8 },
    { role: 'Treasury Officer', name: 'Owen Gallagher', dept: 'Treasury & Capital', empIdx: 9 },
    { role: 'Risk Manager', name: 'Maya Prescott', dept: 'Risk & Compliance', empIdx: 10 },
    { role: 'Auditor', name: 'Victor Sinclair', dept: 'Risk & Compliance', empIdx: 11 },
    { role: 'Department Manager', name: 'Rachel Fletcher', dept: 'Operations & Logistics', empIdx: 12 },
    { role: 'Employee', name: 'Lucas Dalton', dept: 'Engineering Services', empIdx: 13 },
  ]

  const users: DemoUser[] = roleSeeds.map((r, idx) => {
    const emp = employees[r.empIdx]
    emp.fullName = r.name
    const [fn, ln] = r.name.split(' ')
    emp.firstName = fn
    emp.lastName = ln
    emp.department = r.dept
    emp.email = `${fn.toLowerCase()}.${ln.toLowerCase()}@nexora-demo.example`
    emp.status = 'Active'
    return {
      id: `USR-${String(idx + 1).padStart(3, '0')}`,
      username: `${fn.toLowerCase()}.${ln.toLowerCase()}`,
      fullName: r.name,
      email: emp.email,
      role: r.role,
      department: r.dept,
      employeeId: emp.id,
      active: true,
      lastLogin: '2026-11-30T08:45:00Z',
    }
  })

  // 3. Chart of Accounts
  const accounts: Account[] = [
    { id: 'ACC-1010', code: '1010', name: 'Operating Bank Account', category: 'Asset', balance: 6840000, active: true },
    { id: 'ACC-1020', code: '1020', name: 'Treasury Reserve Account', category: 'Asset', balance: 4250000, active: true },
    { id: 'ACC-1100', code: '1100', name: 'Accounts Receivable Control', category: 'Asset', balance: 1890000, active: true },
    { id: 'ACC-1200', code: '1200', name: 'Inventory & Stores Control', category: 'Asset', balance: 1420000, active: true },
    { id: 'ACC-1500', code: '1500', name: 'Property, Plant & Equipment', category: 'Asset', balance: 8650000, active: true },
    { id: 'ACC-1550', code: '1550', name: 'Accumulated Depreciation', category: 'Asset', balance: -1940000, active: true },
    { id: 'ACC-2010', code: '2010', name: 'Accounts Payable Control', category: 'Liability', balance: 1380000, active: true },
    { id: 'ACC-2100', code: '2100', name: 'Payroll & Deductions Payable', category: 'Liability', balance: 620000, active: true },
    { id: 'ACC-2200', code: '2200', name: 'Accrued Operating Liabilities', category: 'Liability', balance: 485000, active: true },
    { id: 'ACC-3000', code: '3000', name: 'Retained Enterprise Equity', category: 'Equity', balance: 12450000, active: true },
    { id: 'ACC-4000', code: '4000', name: 'Enterprise Service Revenue', category: 'Revenue', balance: 24800000, active: true },
    { id: 'ACC-4100', code: '4100', name: 'Commercial Contract Revenue', category: 'Revenue', balance: 9640000, active: true },
    { id: 'ACC-5000', code: '5000', name: 'Payroll & Benefits Expense', category: 'Expense', balance: 14200000, active: true },
    { id: 'ACC-5100', code: '5100', name: 'Procurement & Supplies Expense', category: 'Expense', balance: 6180000, active: true },
    { id: 'ACC-5200', code: '5200', name: 'Facilities & Maintenance Expense', category: 'Expense', balance: 1920000, active: true },
    { id: 'ACC-5300', code: '5300', name: 'Technology & Licensing Expense', category: 'Expense', balance: 2450000, active: true },
    { id: 'ACC-5400', code: '5400', name: 'Depreciation Expense', category: 'Expense', balance: 740000, active: true },
  ]

  // 4. 40 Fictional Suppliers
  const suppliers: Supplier[] = Array.from({ length: 40 }, (_, i) => {
    const idx = i + 1
    const name = `${SUPPLIER_PREFIXES[i % SUPPLIER_PREFIXES.length]} ${SUPPLIER_SUFFIXES[i % SUPPLIER_SUFFIXES.length]}`
    const status: Supplier['status'] = idx <= 34 ? 'Active' : idx <= 37 ? 'Pending' : 'Suspended'
    return {
      id: `SUP-${String(idx).padStart(3, '0')}`,
      code: `VND-${100 + idx}`,
      name,
      category: pick(SUPPLIER_CATEGORIES),
      contactPerson: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      email: `billing@${name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 14)}.example`,
      phone: `+1-555-${String(300 + idx).padStart(3, '0')}-${String(4100 + idx)}`,
      location: pick(LOCATIONS).replace('HQ', 'Metro').replace('Campus', 'District'),
      status,
      rating: Number((3.6 + rand() * 1.4).toFixed(1)),
      totalSpend: int(45, 680) * 1000,
      bankName: pick(['Meridian Commercial Bank', 'Summit Clearing Bank', 'Horizon Trust Bank']),
      bankAccount: `MCB-${String(880000 + idx * 17)}`,
    }
  })

  // 5. 50 Inventory Items
  const invCategories = ['IT Hardware', 'Office Supplies', 'Maintenance Spares', 'Safety Gear', 'Network Equipment']
  const warehouses = ['Northbridge Central Store', 'Harborview Depot', 'Oakridge Warehouse']
  const itemNouns = [
    'Enterprise Workstation', 'Rackmount Switch 48-Port', 'Thermal Label Roll', 'Hydraulic Valve Assembly',
    'High-Vis Safety Kit', 'UPS Battery Module', 'Fiber Optic Patch Cord', 'Ergonomic Task Chair',
    'Laser Toner Cartridge', 'Industrial Air Filter', 'Barcode Scanner Pro', 'Network Firewall Appliance',
    'Heavy-Duty Pallet Jack', 'Protective Helmet Set', 'Conference Display 65"',
  ]
  const inventoryItems: InventoryItem[] = Array.from({ length: 50 }, (_, i) => {
    const idx = i + 1
    const qty = idx % 8 === 0 ? int(3, 9) : int(18, 180)
    const reorder = int(12, 25)
    const unitCost = int(25, 1450)
    return {
      id: `INV-${String(idx).padStart(3, '0')}`,
      sku: `SKU-${2000 + idx}`,
      name: `${itemNouns[i % itemNouns.length]} Series ${Math.ceil(idx / 15)}`,
      category: invCategories[i % invCategories.length],
      warehouse: warehouses[i % warehouses.length],
      unit: idx % 3 === 0 ? 'Box' : 'Unit',
      quantityOnHand: qty,
      reorderLevel: reorder,
      unitCost,
      totalValue: qty * unitCost,
      lastUpdated: ISO_DAY(-int(0, 20)),
    }
  })

  // 6. 80 Purchase Requisitions
  const requisitions: Requisition[] = Array.from({ length: 80 }, (_, i) => {
    const idx = i + 1
    const dept = DEPARTMENTS[i % DEPARTMENTS.length]
    const reqStatuses: Requisition['status'][] = [
      'Draft', 'Submitted', 'Under Review', 'Approved', 'Converted', 'Rejected',
    ]
    const status = idx <= 45 ? 'Converted' : idx <= 60 ? 'Approved' : reqStatuses[i % reqStatuses.length]
    const item = inventoryItems[i % inventoryItems.length]
    const qty = int(2, 25)
    const est = qty * item.unitCost
    return {
      id: `REQ-${String(idx).padStart(4, '0')}`,
      reqNumber: `PR-2026-${String(idx).padStart(4, '0')}`,
      title: `${dept.split(' ')[0]} ${item.category} Replenishment #${idx}`,
      department: dept,
      requestedBy: employees[(i * 3) % 80].fullName,
      requestDate: ISO_DAY(-int(5, 140)),
      requiredDate: ISO_DAY(int(5, 35)),
      items: [{ name: item.name, quantity: qty, unitPrice: item.unitCost }],
      estimatedTotal: est,
      justification: `Operational requirement for ${dept} scheduled workflow.`,
      status,
      approvedBy: ['Approved', 'Converted'].includes(status) ? 'Devon Cross' : undefined,
    }
  })

  // 7. 60 Purchase Orders
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 60 }, (_, i) => {
    const idx = i + 1
    const req = requisitions[i]
    const sup = suppliers[i % 34]
    const invItem = inventoryItems[i % inventoryItems.length]
    const qty = req.items[0].quantity
    const unitPrice = req.items[0].unitPrice
    const subtotal = qty * unitPrice
    const tax = Math.round(subtotal * 0.08)
    const poStatuses: PurchaseOrder['status'][] = [
      'Draft', 'Submitted', 'Approved', 'Issued', 'Partially Received', 'Completed',
    ]
    const status = idx <= 30 ? 'Completed' : idx <= 42 ? 'Issued' : poStatuses[i % poStatuses.length]
    const receivedQty =
      status === 'Completed' ? qty : status === 'Partially Received' ? Math.max(1, Math.floor(qty / 2)) : 0
    return {
      id: `PO-${String(idx).padStart(4, '0')}`,
      poNumber: `PO-2026-${String(idx).padStart(4, '0')}`,
      requisitionId: req.id,
      supplierId: sup.id,
      supplierName: sup.name,
      department: req.department,
      orderDate: ISO_DAY(-int(2, 120)),
      deliveryDate: ISO_DAY(int(-10, 30)),
      items: [
        {
          itemId: invItem.id,
          name: invItem.name,
          quantity: qty,
          receivedQty,
          unitPrice,
        },
      ],
      subtotal,
      tax,
      totalAmount: subtotal + tax,
      status,
      approvedBy: ['Draft', 'Submitted'].includes(status) ? undefined : 'Devon Cross',
    }
  })

  // 8. 30 Contracts
  const contracts: Contract[] = Array.from({ length: 30 }, (_, i) => {
    const idx = i + 1
    const sup = suppliers[i % 30]
    const statusPool: Contract['status'][] = ['Active', 'Active', 'Expiring Soon', 'Renewed', 'Draft']
    const status = idx % 5 === 0 ? 'Expiring Soon' : statusPool[i % statusPool.length]
    return {
      id: `CON-${String(idx).padStart(3, '0')}`,
      contractNumber: `CTR-2026-${String(idx).padStart(3, '0')}`,
      title: `${sup.category} Master Agreement — ${sup.name}`,
      supplierId: sup.id,
      supplierName: sup.name,
      owner: users[7 + (i % 4)].fullName,
      startDate: ISO_DAY(-int(120, 420)),
      endDate: status === 'Expiring Soon' ? ISO_DAY(int(8, 28)) : ISO_DAY(int(60, 360)),
      renewalDate: ISO_DAY(int(15, 90)),
      value: int(45, 450) * 1000,
      status,
      obligations: 'Quarterly SLA reporting, 99.5% uptime commitment, annual compliance attestation.',
    }
  })

  // 9. 100 Supplier Invoices
  const supplierInvoices: SupplierInvoice[] = Array.from({ length: 100 }, (_, i) => {
    const idx = i + 1
    const po = purchaseOrders[i % purchaseOrders.length]
    const sup = suppliers.find((s) => s.id === po.supplierId) || suppliers[0]
    const invStatuses: SupplierInvoice['status'][] = [
      'Paid', 'Paid', 'Paid', 'Approved', 'Payment Pending', 'Reviewed', 'Submitted', 'Draft', 'Overdue',
    ]
    const status = idx <= 52 ? 'Paid' : invStatuses[i % invStatuses.length]
    const amount = po.subtotal
    const taxAmount = po.tax
    const totalAmount = amount + taxAmount
    const paidAmount = status === 'Paid' ? totalAmount : 0
    return {
      id: `SINV-${String(idx).padStart(4, '0')}`,
      invoiceNumber: `INV-AP-${String(5000 + idx)}`,
      supplierId: sup.id,
      supplierName: sup.name,
      poId: po.id,
      poNumber: po.poNumber,
      department: po.department,
      issueDate: ISO_DAY(-int(5, 110)),
      dueDate: status === 'Overdue' ? ISO_DAY(-int(3, 25)) : ISO_DAY(int(5, 35)),
      amount,
      taxAmount,
      totalAmount,
      paidAmount,
      status,
      description: `Invoice for ${po.poNumber} (${po.items[0].name})`,
      validatedBy: ['Draft', 'Submitted'].includes(status) ? undefined : 'Julian Keller',
      approvedBy: ['Approved', 'Payment Pending', 'Paid'].includes(status) ? 'Elena Mercer' : undefined,
    }
  })

  // 10. Customer Invoices (AR)
  const customerNames = [
    'Westgate Manufacturing Group', 'Bayside Logistics Alliance', 'Oakridge Energy Partners',
    'Metroline Retail Holdings', 'Cascade Healthcare Network', 'Highland Infrastructure Corp',
    'Lakeside Telecom Services', 'Continental Distribution Co',
  ]
  const customerInvoices: CustomerInvoice[] = Array.from({ length: 32 }, (_, i) => {
    const idx = i + 1
    const amount = int(12, 95) * 1000
    const statusPool: CustomerInvoice['status'][] = ['Paid', 'Paid', 'Issued', 'Partially Paid', 'Overdue']
    const status = statusPool[i % statusPool.length]
    const paidAmount =
      status === 'Paid' ? amount : status === 'Partially Paid' ? Math.round(amount * 0.5) : 0
    return {
      id: `CINV-${String(idx).padStart(4, '0')}`,
      invoiceNumber: `INV-AR-${String(7000 + idx)}`,
      customerCode: `CUS-${100 + (i % customerNames.length)}`,
      customerName: customerNames[i % customerNames.length],
      department: 'Commercial Sales',
      issueDate: ISO_DAY(-int(4, 90)),
      dueDate: status === 'Overdue' ? ISO_DAY(-int(4, 22)) : ISO_DAY(int(7, 35)),
      amount,
      paidAmount,
      status,
      description: `Quarterly enterprise platform & advisory billing #${idx}`,
    }
  })

  // 11. 100 Journal Entries
  const journalEntries: JournalEntry[] = Array.from({ length: 100 }, (_, i) => {
    const idx = i + 1
    const dept = DEPARTMENTS[i % DEPARTMENTS.length]
    const amt = int(18, 240) * 100
    const isPayable = i % 3 === 0
    const debitAcc = isPayable ? accounts[13] : accounts[12]
    const creditAcc = isPayable ? accounts[6] : accounts[0]
    const jStatuses: JournalEntry['status'][] = [
      'Posted', 'Posted', 'Posted', 'Approved', 'Under Review', 'Submitted', 'Draft',
    ]
    const status = idx <= 72 ? 'Posted' : jStatuses[i % jStatuses.length]
    const date = ISO_DAY(-int(1, 160))
    return {
      id: `JRN-${String(idx).padStart(4, '0')}`,
      reference: `JE-2026-${String(idx).padStart(4, '0')}`,
      date,
      description: isPayable
        ? `Supplier accrual posting for ${dept}`
        : `Monthly operating allocation — ${dept}`,
      department: dept,
      status,
      lines: [
        {
          id: `JL-${idx}-1`,
          accountCode: debitAcc.code,
          accountName: debitAcc.name,
          description: `Debit allocation (${dept})`,
          debit: amt,
          credit: 0,
        },
        {
          id: `JL-${idx}-2`,
          accountCode: creditAcc.code,
          accountName: creditAcc.name,
          description: `Credit offset (${dept})`,
          debit: 0,
          credit: amt,
        },
      ],
      totalDebit: amt,
      totalCredit: amt,
      createdBy: 'Julian Keller',
      approvedBy: ['Approved', 'Posted'].includes(status) ? 'Elena Mercer' : undefined,
      postedAt: status === 'Posted' ? `${date}T16:20:00Z` : undefined,
      sourceModule: isPayable ? 'Accounts Payable' : 'General Ledger',
      attachments: [`Voucher_${idx}.pdf`],
      approvalHistory: [
        {
          actor: 'Julian Keller',
          role: 'Finance Officer',
          action: 'Created',
          comment: 'Standard periodic journal voucher',
          timestamp: `${date}T10:00:00Z`,
        },
      ],
    }
  })

  // 12. 200 Finance Transactions
  const txTypes: FinanceTransaction['type'][] = ['Revenue', 'Expense', 'Payment', 'Receipt', 'Payroll', 'Asset']
  const transactions: FinanceTransaction[] = Array.from({ length: 200 }, (_, i) => {
    const idx = i + 1
    const type = txTypes[i % txTypes.length]
    const acc = accounts[i % accounts.length]
    const dept = DEPARTMENTS[i % DEPARTMENTS.length]
    const statusPool: FinanceTransaction['status'][] = ['Posted', 'Reconciled', 'Reconciled', 'Pending']
    return {
      id: `TX-${String(idx).padStart(4, '0')}`,
      reference: `FIN-TX-${String(3000 + idx)}`,
      date: ISO_DAY(-int(0, 180)),
      type,
      accountCode: acc.code,
      department: dept,
      counterparty:
        type === 'Revenue' || type === 'Receipt'
          ? pick(customerNames)
          : type === 'Payroll'
            ? 'Enterprise Payroll Run'
            : suppliers[i % suppliers.length].name,
      amount: int(15, 420) * 100,
      status: statusPool[i % statusPool.length],
      moduleRef: journalEntries[i % journalEntries.length].reference,
    }
  })

  // 13. Budgets
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const budgets: Budget[] = DEPARTMENTS.map((dept, i) => {
    const allocated = int(420, 1850) * 1000
    const actual = Math.round(allocated * (0.68 + rand() * 0.27))
    const monthlyPlanned = Math.round(allocated / 12)
    return {
      id: `BDG-${String(i + 1).padStart(3, '0')}`,
      fiscalYear: 'FY2026',
      department: dept,
      costCentre: COST_CENTRES[i % COST_CENTRES.length],
      category: 'Operating & Capital',
      allocatedAmount: allocated,
      revisedAmount: allocated,
      actualAmount: actual,
      status: 'Approved',
      monthlyBreakdown: months.map((m, mIdx) => ({
        month: m,
        planned: monthlyPlanned,
        actual: mIdx <= 10 ? Math.round(monthlyPlanned * (0.82 + rand() * 0.3)) : 0,
      })),
    }
  })

  // 14. Bank Accounts & Statement Lines
  const bankAccounts: BankAccount[] = [
    {
      id: 'BNK-001',
      bankName: 'Meridian Commercial Bank',
      accountName: 'Nexora Operating Disbursement',
      accountNumber: 'MCB-4490-1120',
      currency: 'USD',
      balance: 6840000,
      status: 'Active',
      lastReconciledDate: ISO_DAY(-2),
    },
    {
      id: 'BNK-002',
      bankName: 'Summit Clearing Bank',
      accountName: 'Nexora Treasury Liquidity Reserve',
      accountNumber: 'SCB-8821-0045',
      currency: 'USD',
      balance: 4250000,
      status: 'Active',
      lastReconciledDate: ISO_DAY(-5),
    },
    {
      id: 'BNK-003',
      bankName: 'Horizon Trust Bank',
      accountName: 'Nexora Payroll Clearing Account',
      accountNumber: 'HTB-3309-7712',
      currency: 'USD',
      balance: 1960000,
      status: 'Active',
      lastReconciledDate: ISO_DAY(-1),
    },
  ]

  const bankStatementLines: BankStatementLine[] = Array.from({ length: 24 }, (_, i) => {
    const idx = i + 1
    const tx = transactions[i]
    const status: BankStatementLine['status'] =
      idx <= 16 ? 'Matched' : idx <= 21 ? 'Unmatched' : 'Exception'
    return {
      id: `BST-${String(idx).padStart(3, '0')}`,
      bankAccountId: bankAccounts[i % bankAccounts.length].id,
      date: tx.date,
      reference: `BNK-REF-${8000 + idx}`,
      description: `${tx.type} — ${tx.counterparty}`,
      amount: tx.amount,
      type: tx.type === 'Revenue' || tx.type === 'Receipt' ? 'Credit' : 'Debit',
      status,
      matchedTransactionRef: status === 'Matched' ? tx.reference : undefined,
    }
  })

  // 15. Leave Requests, Benefit Plans, Payroll Rules, Payroll Runs
  const leaveRequests: LeaveRequest[] = Array.from({ length: 28 }, (_, i) => {
    const idx = i + 1
    const emp = employees[i % 40]
    const statusPool: LeaveRequest['status'][] = ['Applied', 'Manager Review', 'Approved', 'Rejected']
    const status = idx <= 8 ? 'Applied' : statusPool[i % statusPool.length]
    const days = int(1, 5)
    return {
      id: `LVE-${String(idx).padStart(4, '0')}`,
      employeeId: emp.id,
      employeeName: emp.fullName,
      department: emp.department,
      leaveType: (['Annual', 'Sick', 'Personal', 'Study'] as const)[i % 4],
      startDate: ISO_DAY(int(-10, 20)),
      endDate: ISO_DAY(int(-10, 20) + days),
      days,
      reason: 'Scheduled personal/medical leave request.',
      status,
      reviewedBy: ['Approved', 'Rejected'].includes(status) ? 'Nadia Sterling' : undefined,
      createdAt: ISO_DAY(-int(1, 15)),
    }
  })

  const benefitPlans: BenefitPlan[] = [
    {
      id: 'BEN-001',
      name: 'Comprehensive Health Coverage',
      category: 'Health',
      eligibility: 'All Full-Time Employees',
      employerContribution: 420,
      employeeContribution: 85,
      payrollTreatment: 'Non-Taxable',
      active: true,
      enrolledCount: 448,
    },
    {
      id: 'BEN-002',
      name: 'Enterprise Retirement Contribution Plan',
      category: 'Retirement',
      eligibility: 'After 90-Day Probation',
      employerContribution: 350,
      employeeContribution: 200,
      payrollTreatment: 'Non-Taxable',
      active: true,
      enrolledCount: 412,
    },
    {
      id: 'BEN-003',
      name: 'Commuter & Mobility Allowance',
      category: 'Transport',
      eligibility: 'On-site & Hybrid Staff',
      employerContribution: 150,
      employeeContribution: 0,
      payrollTreatment: 'Taxable',
      active: true,
      enrolledCount: 380,
    },
    {
      id: 'BEN-004',
      name: 'Wellness & Fitness Stipend',
      category: 'Wellness',
      eligibility: 'All Active Staff',
      employerContribution: 75,
      employeeContribution: 0,
      payrollTreatment: 'Taxable',
      active: true,
      enrolledCount: 310,
    },
  ]

  const payrollRules: PayrollRule[] = [
    {
      id: 'PRL-001',
      code: 'STAT-01',
      name: 'Applicable Statutory Deduction A',
      type: 'Statutory Deduction',
      ratePercent: 12.5,
      fixedAmount: 0,
      active: true,
      description: 'Configurable simulated statutory income withholding rate.',
    },
    {
      id: 'PRL-002',
      code: 'STAT-02',
      name: 'Social Protection Contribution',
      type: 'Statutory Deduction',
      ratePercent: 4.5,
      fixedAmount: 0,
      active: true,
      description: 'Configurable simulated social benefit contribution.',
    },
    {
      id: 'PRL-003',
      code: 'VOL-01',
      name: 'Retirement & Health Employee Share',
      type: 'Voluntary Deduction',
      ratePercent: 2.0,
      fixedAmount: 85,
      active: true,
      description: 'Employee co-contribution for retirement and health coverage.',
    },
  ]

  const buildPayrollLines = (empSubset: Employee[], bonusFactor = 0): PayrollLine[] =>
    empSubset
      .filter((e) => e.status !== 'Separation')
      .map((emp, idx) => {
        const performanceBonus = bonusFactor > 0 && idx % 10 === 0 ? 500 : 0
        const grossSalary = emp.basicSalary + emp.allowances + emp.benefitsTotal + performanceBonus
        const statutoryDeduction = Math.round(grossSalary * 0.17)
        const otherDeductions = Math.round(grossSalary * 0.02) + 85
        const totalDeductions = statutoryDeduction + otherDeductions
        const netSalary = grossSalary - totalDeductions
        const hasException = idx === 4 || idx === 19
        return {
          employeeId: emp.id,
          employeeNumber: emp.employeeNumber,
          employeeName: emp.fullName,
          department: emp.department,
          basicSalary: emp.basicSalary,
          allowances: emp.allowances,
          benefits: emp.benefitsTotal,
          performanceBonus,
          grossSalary,
          statutoryDeduction,
          otherDeductions,
          totalDeductions,
          netSalary,
          hasException,
          exceptionReason: hasException
            ? idx === 4
              ? 'Unpaid leave adjustment check required'
              : 'Bank account verification pending'
            : undefined,
        }
      })

  const activeEmps = employees.filter((e) => e.status !== 'Separation')
  const octLines = buildPayrollLines(activeEmps, 0)
  const novLines = buildPayrollLines(activeEmps, 1)

  const sumLines = (lines: PayrollLine[]) => ({
    gross: lines.reduce((s, l) => s + l.grossSalary, 0),
    ded: lines.reduce((s, l) => s + l.totalDeductions, 0),
    net: lines.reduce((s, l) => s + l.netSalary, 0),
    exc: lines.filter((l) => l.hasException).length,
  })

  const octTotals = sumLines(octLines)
  const novTotals = sumLines(novLines)

  const payrollRuns: PayrollRun[] = [
    {
      id: 'PAY-2026-10',
      periodLabel: 'October 2026',
      periodStart: '2026-10-01',
      periodEnd: '2026-10-31',
      status: 'Completed',
      preparedBy: 'Liam Donovan',
      reviewedBy: 'Nadia Sterling',
      approvedBy: 'Sophia Holloway',
      releasedBy: 'Owen Gallagher',
      totalGross: octTotals.gross,
      totalDeductions: octTotals.ded,
      totalNet: octTotals.net,
      employeeCount: octLines.length,
      exceptionsCount: 0,
      glJournalId: 'JRN-0001',
      paymentBatchId: 'PMT-2026-001',
      lines: octLines,
      createdAt: '2026-10-25T09:00:00Z',
    },
    {
      id: 'PAY-2026-11',
      periodLabel: 'November 2026',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-30',
      status: 'Approval',
      preparedBy: 'Liam Donovan',
      reviewedBy: 'Nadia Sterling',
      totalGross: novTotals.gross,
      totalDeductions: novTotals.ded,
      totalNet: novTotals.net,
      employeeCount: novLines.length,
      exceptionsCount: novTotals.exc,
      lines: novLines,
      createdAt: '2026-11-24T09:00:00Z',
    },
  ]

  // 16. Performance Management
  const performanceCycles: PerformanceCycle[] = [
    {
      id: 'CYC-2026-H2',
      title: 'FY2026 Annual Appraisal Cycle',
      year: '2026',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      status: 'Review',
    },
    {
      id: 'CYC-2027-H1',
      title: 'FY2027 Planning Cycle',
      year: '2027',
      startDate: '2027-01-01',
      endDate: '2027-12-31',
      status: 'Planning',
    },
  ]

  const goalTitles = [
    'Reduce invoice turnaround SLA below 48 hours',
    'Achieve 98% on-time procurement fulfilment',
    'Deliver quarterly compliance & control remediation',
    'Improve inventory forecast accuracy above 94%',
    'Complete enterprise security & audit readiness',
  ]

  const performanceGoals: PerformanceGoal[] = Array.from({ length: 30 }, (_, i) => {
    const emp = employees[i % 25]
    const statusPool: PerformanceGoal['status'][] = [
      'Goal Setting', 'Employee Review', 'Manager Review', 'Final Evaluation', 'Approved',
    ]
    return {
      id: `GOAL-${String(i + 1).padStart(3, '0')}`,
      cycleId: 'CYC-2026-H2',
      employeeId: emp.id,
      employeeName: emp.fullName,
      department: emp.department,
      title: goalTitles[i % goalTitles.length],
      kpiMetric: i % 2 === 0 ? 'SLA Adherence %' : 'Process Efficiency Score',
      targetValue: i % 2 === 0 ? '95%' : '90 pts',
      currentValue: i % 2 === 0 ? `${int(78, 98)}%` : `${int(74, 95)} pts`,
      progressPercent: int(55, 100),
      weight: 25,
      status: statusPool[i % statusPool.length],
      selfComments: 'Steady milestone execution across Q3 and Q4 deliverables.',
      managerComments: i % 2 === 0 ? 'Consistent delivery and strong cross-team alignment.' : undefined,
      rating: i % 3 === 0 ? int(3, 5) : undefined,
    }
  })

  const appraisals: Appraisal[] = Array.from({ length: 20 }, (_, i) => {
    const emp = employees[i]
    const score = Number((3.2 + rand() * 1.7).toFixed(1))
    const ratingLabel: Appraisal['ratingLabel'] =
      score >= 4.5
        ? 'Outstanding'
        : score >= 3.8
          ? 'Exceeds Expectations'
          : score >= 3.0
            ? 'Meets Expectations'
            : 'Needs Improvement'
    const statusPool: Appraisal['status'][] = ['Manager Review', 'Final Evaluation', 'Approved']
    const status = statusPool[i % statusPool.length]
    return {
      id: `APR-${String(i + 1).padStart(3, '0')}`,
      cycleId: 'CYC-2026-H2',
      employeeId: emp.id,
      employeeName: emp.fullName,
      department: emp.department,
      jobTitle: emp.jobTitle,
      reviewerName: deptManagers[emp.department] || 'Rachel Fletcher',
      overallScore: score,
      ratingLabel,
      status,
      recommendedTraining: score < 3.6 ? 'Operational Excellence & Analytical Reporting' : 'Executive Leadership Workshop',
      incentiveRecommended: score >= 4.2,
      incentiveAmount: score >= 4.2 ? 1500 : 0,
      incentiveApprovedForPayroll: status === 'Approved' && score >= 4.2,
      completedAt: status === 'Approved' ? ISO_DAY(-int(1, 10)) : undefined,
    }
  })

  const trainingPrograms: TrainingProgram[] = appraisals.slice(0, 14).map((a, i) => ({
    id: `TRN-${String(i + 1).padStart(3, '0')}`,
    employeeId: a.employeeId,
    employeeName: a.employeeName,
    department: a.department,
    title: a.recommendedTraining || 'Enterprise Governance & Controls',
    provider: i % 2 === 0 ? 'Nexora Learning Academy' : 'Meridian Executive Institute',
    category: i % 2 === 0 ? 'Technical & Process' : 'Leadership',
    status: (['Recommended', 'Enrolled', 'In Progress', 'Completed'] as const)[i % 4],
    targetDate: ISO_DAY(int(15, 75)),
    linkedAppraisalId: a.id,
  }))

  // 17. Treasury Payment Batches
  const paymentBatches: PaymentBatch[] = [
    {
      id: 'PMT-2026-001',
      batchNumber: 'PB-2026-001',
      title: 'October 2026 Enterprise Payroll Release',
      paymentDate: '2026-10-30',
      bankAccountId: 'BNK-003',
      bankAccountName: 'Horizon Trust Bank — Payroll Clearing',
      totalAmount: octTotals.net,
      itemCount: octLines.length,
      status: 'Reconciled',
      preparedBy: 'Owen Gallagher',
      checkedBy: 'Elena Mercer',
      approvedBy: 'Marcus Vance',
      releasedBy: 'Owen Gallagher',
      items: octLines.slice(0, 5).map((l, idx) => ({
        id: `PBI-1-${idx}`,
        payeeName: l.employeeName,
        reference: `SAL-OCT-${l.employeeNumber}`,
        payrollRunId: 'PAY-2026-10',
        amount: l.netSalary,
        status: 'Reconciled',
      })),
      glJournalId: 'JRN-0001',
    },
    {
      id: 'PMT-2026-002',
      batchNumber: 'PB-2026-002',
      title: 'Vendor Settlement Batch — Week 48',
      paymentDate: '2026-11-30',
      bankAccountId: 'BNK-001',
      bankAccountName: 'Meridian Commercial Bank — Operating',
      totalAmount: supplierInvoices.slice(52, 56).reduce((s, inv) => s + inv.totalAmount, 0),
      itemCount: 4,
      status: 'Checked',
      preparedBy: 'Owen Gallagher',
      checkedBy: 'Julian Keller',
      items: supplierInvoices.slice(52, 56).map((inv, idx) => ({
        id: `PBI-2-${idx}`,
        payeeName: inv.supplierName,
        reference: inv.invoiceNumber,
        invoiceId: inv.id,
        amount: inv.totalAmount,
        status: 'Pending Approval',
      })),
    },
    {
      id: 'PMT-2026-003',
      batchNumber: 'PB-2026-003',
      title: 'Urgent Logistics & Facilities Settlement',
      paymentDate: '2026-12-01',
      bankAccountId: 'BNK-001',
      bankAccountName: 'Meridian Commercial Bank — Operating',
      totalAmount: supplierInvoices.slice(56, 59).reduce((s, inv) => s + inv.totalAmount, 0),
      itemCount: 3,
      status: 'Prepared',
      preparedBy: 'Owen Gallagher',
      duplicateWarning: false,
      items: supplierInvoices.slice(56, 59).map((inv, idx) => ({
        id: `PBI-3-${idx}`,
        payeeName: inv.supplierName,
        reference: inv.invoiceNumber,
        invoiceId: inv.id,
        amount: inv.totalAmount,
        status: 'Prepared',
      })),
    },
  ]

  // 18. 60 Risks, Compliance Obligations, Engagements, 50 Audit Findings, Incidents
  const riskCategories: RiskItem['category'][] = [
    'Operational', 'Financial', 'Compliance', 'Strategic', 'Cyber', 'Supply Chain',
  ]
  const risks: RiskItem[] = Array.from({ length: 60 }, (_, i) => {
    const idx = i + 1
    const likelihood = (int(1, 5) as 1 | 2 | 3 | 4 | 5)
    const impact = (int(2, 5) as 1 | 2 | 3 | 4 | 5)
    const score = likelihood * impact
    const cat = riskCategories[i % riskCategories.length]
    return {
      id: `RSK-${String(idx).padStart(3, '0')}`,
      riskCode: `ER-${2026}-${String(idx).padStart(3, '0')}`,
      title: `${cat} control exposure — ${DEPARTMENTS[i % DEPARTMENTS.length]}`,
      category: cat,
      description: `Potential ${cat.toLowerCase()} disruption affecting operational continuity and reporting accuracy.`,
      likelihood,
      impact,
      score,
      owner: users[i % users.length].fullName,
      department: DEPARTMENTS[i % DEPARTMENTS.length],
      mitigationPlan: 'Enforce dual-control verification, periodic testing, and automated threshold alerts.',
      dueDate: ISO_DAY(int(10, 90)),
      status: score >= 15 ? 'Mitigating' : idx % 4 === 0 ? 'Monitoring' : 'Open',
    }
  })

  const complianceObligations: ComplianceObligation[] = [
    {
      id: 'CMP-001',
      code: 'REG-FIN-01',
      title: 'Annual Financial Control Attestation',
      category: 'Regulatory Reporting',
      owner: 'Elena Mercer',
      department: 'Finance & Accounting',
      dueDate: ISO_DAY(21),
      status: 'Under Review',
      evidenceNotes: 'Trial balance and GL reconciliations uploaded for Q4 review.',
      lastReviewed: ISO_DAY(-5),
    },
    {
      id: 'CMP-002',
      code: 'REG-PAY-02',
      title: 'Applicable Statutory Deductions Verification',
      category: 'Compliance Requirements',
      owner: 'Nadia Sterling',
      department: 'Human Resources',
      dueDate: ISO_DAY(12),
      status: 'Compliant',
      evidenceNotes: 'Payroll deduction rule table verified against policy.',
      lastReviewed: ISO_DAY(-3),
    },
    {
      id: 'CMP-003',
      code: 'REG-SEC-03',
      title: 'Access Segregation & Privilege Recertification',
      category: 'Internal Controls',
      owner: 'Maya Prescott',
      department: 'Risk & Compliance',
      dueDate: ISO_DAY(-4),
      status: 'Due Soon',
      evidenceNotes: 'Pending final sign-off for Finance and Treasury maker-checker matrix.',
      lastReviewed: ISO_DAY(-32),
    },
    {
      id: 'CMP-004',
      code: 'REG-PRO-04',
      title: 'Supplier Onboarding Due Diligence Review',
      category: 'Supply Chain Governance',
      owner: 'Devon Cross',
      department: 'Procurement & Supply',
      dueDate: ISO_DAY(45),
      status: 'Compliant',
      evidenceNotes: 'All active vendors validated with bank and compliance certificates.',
      lastReviewed: ISO_DAY(-10),
    },
  ]

  const auditEngagements: AuditEngagement[] = [
    {
      id: 'AUD-ENG-01',
      code: 'IA-2026-Q4-01',
      title: 'Procure-to-Pay Controls & Segregation Audit',
      scope: 'Requisitions, PO approvals, Three-Way Match, and AP Settlements',
      leadAuditor: 'Victor Sinclair',
      startDate: '2026-10-01',
      endDate: '2026-12-15',
      status: 'Fieldwork',
    },
    {
      id: 'AUD-ENG-02',
      code: 'IA-2026-Q4-02',
      title: 'Payroll & HR Master Data Assurance Review',
      scope: 'Employee lifecycle, statutory deduction rules, payroll release controls',
      leadAuditor: 'Victor Sinclair',
      startDate: '2026-09-15',
      endDate: '2026-11-30',
      status: 'Reporting',
    },
    {
      id: 'AUD-ENG-03',
      code: 'IA-2026-Q3-03',
      title: 'Asset Register & Fleet Maintenance Audit',
      scope: 'Physical verification, depreciation schedules, disposal approvals',
      leadAuditor: 'Victor Sinclair',
      startDate: '2026-07-01',
      endDate: '2026-09-10',
      status: 'Closed',
    },
  ]

  // 50 Audit Findings
  const auditFindings: AuditFinding[] = Array.from({ length: 50 }, (_, i) => {
    const idx = i + 1
    const sevPool: AuditFinding['severity'][] = ['Critical', 'High', 'Medium', 'Low']
    const statusPool: AuditFinding['status'][] = [
      'Open', 'Assigned', 'Action in Progress', 'Submitted for Review', 'Closed',
    ]
    const status = idx <= 22 ? 'Closed' : statusPool[i % 4]
    return {
      id: `FND-${String(idx).padStart(3, '0')}`,
      findingNumber: `AF-2026-${String(idx).padStart(3, '0')}`,
      engagementId: auditEngagements[i % auditEngagements.length].id,
      title: `Control exception in ${DEPARTMENTS[i % DEPARTMENTS.length]} workflow #${idx}`,
      severity: idx % 9 === 0 ? 'Critical' : sevPool[i % sevPool.length],
      department: DEPARTMENTS[i % DEPARTMENTS.length],
      owner: users[2 + (i % 10)].fullName,
      description: 'Documentation or secondary review timestamp missing on sampled transaction batch.',
      correctiveAction: 'Enforce mandatory pre-submission checklist and upload supporting approval memo.',
      dueDate: idx % 7 === 0 ? ISO_DAY(-int(2, 12)) : ISO_DAY(int(5, 45)),
      status,
      evidenceNotes: status === 'Submitted for Review' || status === 'Closed' ? 'Remediation evidence attached.' : undefined,
      reviewedBy: status === 'Closed' ? 'Victor Sinclair' : undefined,
    }
  })

  const incidents: IncidentRecord[] = Array.from({ length: 12 }, (_, i) => ({
    id: `INC-${String(i + 1).padStart(3, '0')}`,
    incidentNumber: `INC-2026-${String(100 + i)}`,
    title: [
      'Simulated bank feed timeout during morning batch',
      'Duplicate invoice reference flagged at validation gate',
      'Warehouse scanner sync delay in Harborview Depot',
      'Unauthorized access attempt blocked on admin settings',
    ][i % 4],
    category: (['Operational', 'Financial', 'Security', 'Vendor'] as const)[i % 4],
    priority: (['High', 'Medium', 'Critical', 'Low'] as const)[i % 4],
    department: DEPARTMENTS[i % DEPARTMENTS.length],
    owner: users[i % users.length].fullName,
    reportedDate: ISO_DAY(-int(1, 30)),
    status: i < 5 ? 'Investigating' : i < 9 ? 'Open' : 'Resolved',
    resolutionNotes: i >= 9 ? 'Root cause isolated and control patch verified.' : undefined,
  }))

  // 19. 80 Assets, 40 Maintenance Records, Vehicles, Shipments
  const assetNames = [
    'Enterprise Storage Cluster', 'CNC Calibration Bench', 'Electric Utility Forklift',
    'Executive Conference AV Array', 'Backup Power Generator 250kVA', 'Automated Sorting Conveyor',
    'Core Firewall Cluster', 'Commercial HVAC Chiller', 'Workstation Fleet Bundle', 'Precision Optical Scanner',
  ]
  const assets: AssetRecord[] = Array.from({ length: 80 }, (_, i) => {
    const idx = i + 1
    const emp = employees[i % 80]
    const acqVal = int(35, 480) * 500
    const depRate = 15
    const currVal = Math.round(acqVal * (0.55 + rand() * 0.35))
    const statusPool: AssetRecord['status'][] = [
      'Active', 'Active', 'Active', 'Under Maintenance', 'Transferred', 'Pending Disposal',
    ]
    return {
      id: `AST-${String(idx).padStart(4, '0')}`,
      assetNumber: `NX-AST-${2000 + idx}`,
      name: `${assetNames[i % assetNames.length]} #${idx}`,
      category: config.assetCategories[i % config.assetCategories.length],
      serialNumber: `SN-${890000 + idx * 19}`,
      acquisitionDate: ISO_DAY(-int(60, 900)),
      acquisitionValue: acqVal,
      currentValue: currVal,
      depreciationRate: depRate,
      location: LOCATIONS[i % LOCATIONS.length],
      department: emp.department,
      assignedEmployeeId: emp.id,
      assignedEmployeeName: emp.fullName,
      status: idx <= 62 ? 'Active' : statusPool[i % statusPool.length],
      history: [
        { date: ISO_DAY(-60), event: 'Capitalized and assigned to department', actor: 'Finance Asset Desk' },
      ],
    }
  })

  const maintenanceRecords: MaintenanceRecord[] = Array.from({ length: 40 }, (_, i) => {
    const idx = i + 1
    const ast = assets[i % assets.length]
    const statusPool: MaintenanceRecord['status'][] = ['Scheduled', 'In Progress', 'Completed', 'Overdue']
    const status = idx <= 18 ? 'Completed' : statusPool[i % statusPool.length]
    return {
      id: `MNT-${String(idx).padStart(3, '0')}`,
      ticketNumber: `WO-2026-${String(400 + idx)}`,
      assetId: ast.id,
      assetName: ast.name,
      type: (['Preventive', 'Corrective', 'Inspection'] as const)[i % 3],
      description: 'Scheduled calibration, parts inspection, and operational safety check.',
      technician: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      scheduledDate: status === 'Overdue' ? ISO_DAY(-int(2, 10)) : ISO_DAY(int(-15, 30)),
      completedDate: status === 'Completed' ? ISO_DAY(-int(1, 12)) : undefined,
      cost: int(180, 2400),
      status,
    }
  })

  const vehicles: VehicleRecord[] = Array.from({ length: 12 }, (_, i) => ({
    id: `VEH-${String(i + 1).padStart(3, '0')}`,
    plateNumber: `NX-${401 + i * 7}-EV`,
    model: ['Commercial Van E-Transit', 'Cargo Box Truck 7.5T', 'Fleet Sedan Hybrid', 'Utility Pickup 4x4'][i % 4],
    category: i % 2 === 0 ? 'Logistics Cargo' : 'Corporate Fleet',
    assignedDriver: employees[20 + i].fullName,
    department: 'Operations & Logistics',
    status: (['Available', 'In Transit', 'Maintenance'] as const)[i % 3],
    mileage: int(12000, 84000),
    nextServiceDate: ISO_DAY(int(7, 65)),
    fuelSpendYtd: int(1800, 6400),
  }))

  const shipments: LogisticsShipment[] = Array.from({ length: 16 }, (_, i) => ({
    id: `SHP-${String(i + 1).padStart(3, '0')}`,
    shipmentNumber: `SHP-2026-${String(600 + i)}`,
    origin: LOCATIONS[i % LOCATIONS.length],
    destination: LOCATIONS[(i + 2) % LOCATIONS.length],
    carrier: i % 2 === 0 ? 'Nexora Internal Fleet' : 'Crestline Logistics Group',
    responsiblePerson: employees[30 + i].fullName,
    dispatchDate: ISO_DAY(-int(1, 14)),
    etaDate: ISO_DAY(int(1, 8)),
    status: (['Requested', 'Dispatched', 'In Transit', 'Delivered'] as const)[i % 4],
    itemsSummary: `${inventoryItems[i % 10].name} (Batch ${i + 1})`,
    weightKg: int(45, 1850),
  }))

  // 20. 100 Workflow Tasks (linked to real pending items)
  const workflowTasks: WorkflowTask[] = Array.from({ length: 100 }, (_, i) => {
    const idx = i + 1
    const mods = [
      { mod: 'Finance', rType: 'Journal Entry', role: 'Finance Manager' as UserRole, ref: journalEntries[i % 100].reference, id: journalEntries[i % 100].id },
      { mod: 'Procurement', rType: 'Purchase Order', role: 'Procurement Manager' as UserRole, ref: purchaseOrders[i % 60].poNumber, id: purchaseOrders[i % 60].id },
      { mod: 'Finance', rType: 'Supplier Invoice', role: 'Finance Manager' as UserRole, ref: supplierInvoices[i % 100].invoiceNumber, id: supplierInvoices[i % 100].id },
      { mod: 'HR', rType: 'Leave Request', role: 'Department Manager' as UserRole, ref: leaveRequests[i % 28].id, id: leaveRequests[i % 28].id },
      { mod: 'Treasury', rType: 'Payment Batch', role: 'Executive' as UserRole, ref: paymentBatches[i % 3].batchNumber, id: paymentBatches[i % 3].id },
      { mod: 'Payroll', rType: 'Payroll Run', role: 'Payroll Approver' as UserRole, ref: payrollRuns[1].periodLabel, id: payrollRuns[1].id },
    ]
    const m = mods[i % mods.length]
    const status: WorkflowTask['status'] = idx <= 28 ? 'Pending' : idx <= 86 ? 'Approved' : 'Returned'
    const isOverdue = status === 'Pending' && idx % 5 === 0
    return {
      id: `WFT-${String(idx).padStart(4, '0')}`,
      title: `Approval Required: ${m.rType} (${m.ref})`,
      module: m.mod,
      recordType: m.rType,
      recordId: m.id,
      recordRef: m.ref,
      stage: status === 'Pending' ? 'Manager Approval' : 'Completed',
      assignedRole: m.role,
      assignedTo: users.find((u) => u.role === m.role)?.fullName || 'Elena Mercer',
      requestedBy: employees[i % 30].fullName,
      dueDate: isOverdue ? ISO_DAY(-int(1, 5)) : ISO_DAY(int(1, 7)),
      slaHours: 48,
      isOverdue,
      status,
      amount: int(12, 85) * 250,
      comments: [
        {
          actor: employees[i % 30].fullName,
          role: 'Initiator',
          action: 'Submitted',
          comment: 'Submitted for standard workflow verification.',
          timestamp: `${ISO_DAY(-2)}T09:15:00Z`,
        },
      ],
      createdAt: `${ISO_DAY(-2)}T09:15:00Z`,
    }
  })

  // 21. Documents
  const documents: DocumentRecord[] = Array.from({ length: 24 }, (_, i) => {
    const idx = i + 1
    const cat = config.documentCategories[i % config.documentCategories.length]
    const modList = ['Procurement', 'Finance', 'HR', 'Audit', 'Assets']
    const mod = modList[i % modList.length]
    return {
      id: `DOC-${String(idx).padStart(4, '0')}`,
      docNumber: `DMS-2026-${String(idx).padStart(4, '0')}`,
      title: `${cat} — Enterprise Reference Document #${idx}`,
      folder: `/Enterprise/${mod}`,
      category: cat,
      tags: [mod.toLowerCase(), cat.toLowerCase(), 'fy2026'],
      linkedModule: mod,
      linkedRecordId: mod === 'Procurement' ? purchaseOrders[0].id : mod === 'Audit' ? auditFindings[0].id : undefined,
      linkedRecordRef: mod === 'Procurement' ? purchaseOrders[0].poNumber : mod === 'Audit' ? auditFindings[0].findingNumber : `REF-${idx}`,
      uploadedBy: users[i % users.length].fullName,
      uploadedAt: ISO_DAY(-int(1, 45)),
      version: idx % 3 === 0 ? '2.1' : '1.0',
      fileSizeLabel: `${int(140, 2850)} KB`,
      mimeLabel: idx % 4 === 0 ? 'XLSX' : 'PDF',
      status: idx === 23 ? 'Archived' : 'Active',
      permissions: ['View', 'Download', 'Version Control'],
      versions: [
        { version: '1.0', uploadedBy: users[i % users.length].fullName, date: ISO_DAY(-20), notes: 'Initial controlled upload' },
      ],
      activityLog: [
        { user: users[i % users.length].fullName, action: 'Uploaded document metadata (Simulated Storage)', date: ISO_DAY(-20) },
      ],
    }
  })

  // 22. Inventory Movements
  const inventoryMovements: InventoryMovement[] = Array.from({ length: 20 }, (_, i) => ({
    id: `MOV-${String(i + 1).padStart(3, '0')}`,
    itemId: inventoryItems[i].id,
    itemName: inventoryItems[i].name,
    type: (['Receipt', 'Issue', 'Transfer', 'Adjustment'] as const)[i % 4],
    quantity: int(2, 25),
    reference: i % 2 === 0 ? purchaseOrders[i].poNumber : `REQ-ISS-${100 + i}`,
    date: ISO_DAY(-int(1, 30)),
    performedBy: 'Hannah Whitman',
    notes: 'Verified warehouse movement entry.',
  }))

  // 23. Simulated Integrations
  const integrations: IntegrationEndpoint[] = [
    {
      id: 'INT-BANK',
      name: 'Existing Banking Platform',
      category: 'Treasury & Payments',
      description: 'Simulated host-to-host banking gateway for payment files and statement retrieval.',
      status: 'Connected',
      lastSync: '2026-11-30T09:15:00Z',
      messagesProcessed: 1482,
      failedMessages: 2,
      retryCount: 1,
      lastError: 'Simulated timeout on batch reference BNK-ERR-04 (ready for retry)',
      logs: [
        { id: 'IL-1', timestamp: '2026-11-30T09:15:00Z', direction: 'Inbound', reference: 'STMT-20261130', status: 'Success', message: 'Statement feed ingested (24 lines).' },
        { id: 'IL-2', timestamp: '2026-11-29T17:40:00Z', direction: 'Outbound', reference: 'PB-2026-002-PRE', status: 'Failed', message: 'Simulated gateway acknowledgement timeout.' },
      ],
    },
    {
      id: 'INT-PAY',
      name: 'External Payment Platform',
      category: 'Disbursements',
      description: 'Simulated clearing rail for supplier EFT and employee payroll disbursements.',
      status: 'Connected',
      lastSync: '2026-11-30T08:50:00Z',
      messagesProcessed: 916,
      failedMessages: 0,
      retryCount: 0,
      logs: [
        { id: 'IL-3', timestamp: '2026-11-30T08:50:00Z', direction: 'Outbound', reference: 'PB-2026-001', status: 'Success', message: 'Payroll batch confirmation received.' },
      ],
    },
    {
      id: 'INT-PROC',
      name: 'External Procurement Portal',
      category: 'Supply Chain',
      description: 'Simulated requisition exchange and vendor bid status synchronisation.',
      status: 'Degraded',
      lastSync: '2026-11-30T07:20:00Z',
      messagesProcessed: 642,
      failedMessages: 3,
      retryCount: 2,
      lastError: '3 requisition acknowledgements queued for manual retry.',
      logs: [
        { id: 'IL-4', timestamp: '2026-11-30T07:20:00Z', direction: 'Inbound', reference: 'PR-2026-0058', status: 'Failed', message: 'Schema mismatch on external supplier quote ref.' },
        { id: 'IL-5', timestamp: '2026-11-30T06:55:00Z', direction: 'Outbound', reference: 'PO-2026-0041', status: 'Success', message: 'PO dispatch status synced.' },
      ],
    },
    {
      id: 'INT-ID',
      name: 'Identity Verification Service',
      category: 'HR & Access',
      description: 'Simulated directory and onboarding verification exchange.',
      status: 'Connected',
      lastSync: '2026-11-30T09:00:00Z',
      messagesProcessed: 512,
      failedMessages: 0,
      retryCount: 0,
      logs: [
        { id: 'IL-6', timestamp: '2026-11-30T09:00:00Z', direction: 'Inbound', reference: 'HR-SYNC-500', status: 'Success', message: 'Directory attributes verified.' },
      ],
    },
    {
      id: 'INT-DOC',
      name: 'Document Storage Service',
      category: 'Content Repository',
      description: 'Simulated enterprise object store for vouchers, contracts, and evidence.',
      status: 'Connected',
      lastSync: '2026-11-30T09:10:00Z',
      messagesProcessed: 2140,
      failedMessages: 0,
      retryCount: 0,
      logs: [
        { id: 'IL-7', timestamp: '2026-11-30T09:10:00Z', direction: 'Outbound', reference: 'DMS-2026-0024', status: 'Success', message: 'Metadata index committed.' },
      ],
    },
    {
      id: 'INT-NOTIF',
      name: 'Notification Service',
      category: 'Messaging',
      description: 'Simulated alert dispatch service for workflow approvals and SLA reminders.',
      status: 'Connected',
      lastSync: '2026-11-30T09:18:00Z',
      messagesProcessed: 4390,
      failedMessages: 1,
      retryCount: 1,
      logs: [
        { id: 'IL-8', timestamp: '2026-11-30T09:18:00Z', direction: 'Outbound', reference: 'SLA-DIGEST', status: 'Success', message: 'Morning task reminders queued (simulated).' },
      ],
    },
  ]

  // 24. Initial Audit Trail & Notifications
  const auditTrail: AuditLogEntry[] = [
    {
      id: 'AUDL-001',
      timestamp: '2026-11-30T08:45:00Z',
      user: 'Claire Bennett',
      role: 'System Administrator',
      action: 'Session Initialized (Simulated)',
      module: 'Authentication',
      recordRef: 'USR-001',
      previousValue: 'Signed Out',
      newValue: 'Active Demo Session',
    },
    {
      id: 'AUDL-002',
      timestamp: '2026-11-29T16:30:00Z',
      user: 'Liam Donovan',
      role: 'HR Officer',
      action: 'Submitted Payroll Run',
      module: 'Payroll',
      recordRef: 'PAY-2026-11',
      previousValue: 'Validation',
      newValue: 'Approval',
    },
    {
      id: 'AUDL-003',
      timestamp: '2026-11-29T14:12:00Z',
      user: 'Owen Gallagher',
      role: 'Treasury Officer',
      action: 'Prepared Payment Batch',
      module: 'Treasury',
      recordRef: 'PB-2026-002',
      previousValue: 'New',
      newValue: 'Checked',
    },
  ]

  const notifications: AppNotification[] = [
    {
      id: 'NTF-001',
      title: 'November 2026 Payroll Awaiting Approval',
      message: 'Payroll run PAY-2026-11 has been validated with 2 flagged exceptions and awaits approver sign-off.',
      type: 'warning',
      module: 'Payroll',
      link: '/payroll',
      read: false,
      timestamp: '2026-11-30T09:10:00Z',
    },
    {
      id: 'NTF-002',
      title: '6 Contracts Expiring Within 30 Days',
      message: 'Review supplier renewal obligations in Procurement & Supply Chain.',
      type: 'info',
      module: 'Procurement',
      link: '/procurement',
      read: false,
      timestamp: '2026-11-30T08:30:00Z',
    },
    {
      id: 'NTF-003',
      title: 'External Procurement Portal Sync Warning',
      message: '3 queued messages require manual retry in Integration Management.',
      type: 'error',
      module: 'Integrations',
      link: '/integrations',
      read: false,
      timestamp: '2026-11-30T07:25:00Z',
    },
  ]

  // 25. 12 Months Financial Dashboard Trend
  const monthlyFinancials: MonthlyFinancialPoint[] = months.map((m, idx) => {
    const rev = int(2650, 3250) * 1000 + idx * 35000
    const exp = int(2050, 2550) * 1000 + idx * 18000
    const bdg = 2420000
    return {
      month: m,
      revenue: rev,
      expenses: exp,
      budget: bdg,
      cashInflow: Math.round(rev * 0.94),
      cashOutflow: Math.round(exp * 0.96),
    }
  })

  return {
    version: 1,
    config,
    users,
    accounts,
    journalEntries,
    transactions,
    supplierInvoices,
    customerInvoices,
    budgets,
    bankAccounts,
    bankStatementLines,
    employees,
    leaveRequests,
    benefitPlans,
    payrollRules,
    payrollRuns,
    performanceCycles,
    performanceGoals,
    appraisals,
    trainingPrograms,
    suppliers,
    requisitions,
    purchaseOrders,
    contracts,
    inventoryItems,
    inventoryMovements,
    paymentBatches,
    risks,
    complianceObligations,
    auditEngagements,
    auditFindings,
    incidents,
    workflowTasks,
    documents,
    assets,
    maintenanceRecords,
    vehicles,
    shipments,
    integrations,
    auditTrail,
    notifications,
    monthlyFinancials,
  }
}
