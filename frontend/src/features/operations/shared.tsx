import { type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export function OperationsPage({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary-700">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950">{title}</h1>
          <p className="mt-2 max-w-2xl text-gray-600">{description}</p>
        </div>
        {actions}
      </header>
      {children}
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === 'APPROVED' || status === 'ACCEPTED' || status === 'ACTIVE' || status === 'COMPLETED'
      ? 'badge-success'
      : status === 'PENDING' || status === 'PROSPECT' || status === 'DRAFT'
        ? 'badge-warning'
        : status === 'REJECTED' || status === 'DECLINED'
          ? 'badge-destructive'
          : 'badge bg-gray-100 text-gray-600'
  return <span className={tone}>{status.replace(/_/g, ' ')}</span>
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="card px-6 py-12 text-center">
      <Icon className="mx-auto h-9 w-9 text-gray-400" />
      <h2 className="mt-3 font-semibold text-gray-900">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-gray-600">{description}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(value))
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  )
}

export function formatMoney(value: number) {
  return new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' }).format(value)
}

export function toIso(value: FormDataEntryValue | null) {
  if (!value || !String(value).trim()) return undefined
  return new Date(String(value)).toISOString()
}
