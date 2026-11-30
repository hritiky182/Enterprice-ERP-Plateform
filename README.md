# Nexora Enterprise — Integrated ERP Platform (Frontend Demonstration)

**Tagline:** One platform. Connected operations.

Nexora Enterprise is a frontend-only, interactive demonstration of an integrated Enterprise Resource Planning (ERP) platform built with React, Vite, TypeScript, Tailwind CSS, Recharts, React Hook Form, and Zod. All records are persisted locally in browser `localStorage` using synthetic fictional seed data.

## Implemented Modules

1. **Executive Dashboard** — 10 live KPIs, 8 interactive Recharts analytics views, date/department filters, drill-down links, and role-aware perspectives.
2. **Financial Management** — General Ledger & balanced journal entry workflow (`Draft → Submitted → Under Review → Approved → Posted` + Reversal), Chart of Accounts & Trial Balance, Accounts Payable, Accounts Receivable, Department Budgeting & Variance, Bank Reconciliation, and Financial Statements.
3. **Human Resources & Employee Self-Service** — 500-employee directory, lifecycle tracking, leave management with automatic balance updates, benefits administration, and privacy-scoped Employee Self-Service portal.
4. **Payroll Management & Controls** — Configurable deduction rules, automated Gross/Net calculations, maker-checker segregation of duties, parallel run variance comparison, and automatic GL + Treasury batch generation.
5. **Employee Performance Management** — Performance cycles, KPI goals, appraisals, rating framework, balanced scorecards, linked training recommendations, and payroll incentive approvals.
6. **Procurement & Supply Chain** — Requisitions, vendor onboarding, purchase orders, goods receipt into inventory, contracts, low-stock alerts, and simulated procurement portal integration.
7. **Treasury Management** — Cash position, bank accounts, cash flow forecast, and maker-checker payment batches with simulated release.
8. **Risk, Compliance & Internal Audit** — 5×5 risk matrix heatmap, risk register, compliance obligations, audit engagements, finding remediation workflow, and incident management.
9. **Workflow & Process Automation** — Central My Tasks inbox with SLA indicators and cascading record approvals.
10. **Document Management** — Simulated document repository with folders, linked records, and version history.
11. **Assets, Facilities & Logistics** — Fixed asset register, GL capitalization, depreciation simulation, maintenance work orders, fleet register, and shipment tracking.
12. **Enterprise Reporting, Integrations & System Administration** — Dynamic report builder with CSV export, simulated integration console with retry controls, RBAC matrix across 14 demo roles, simulated service health (`RTO: 2 hours`, `RPO: 15 minutes`), persistent audit trail, and Reset Demo Data control.

## Running Locally

```bash
npm install
npm run dev
```

## Simulation & Data Notice

All authentication, banking gateways, payment releases, procurement portal exchanges, and document storage operations are simulated in the browser using synthetic data. No backend APIs or real external integrations are connected.
