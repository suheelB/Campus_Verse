import { apiClient } from './api'

export interface AuditLogEntry {
  id: string
  actorUserId: string | null
  action: string
  entityType: string
  entityId: string | null
  details: Record<string, unknown> | string
  ipAddress: string | null
  createdAt: string
}

export interface AuditLogPage {
  content: AuditLogEntry[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface AuditLogQuery {
  action?: string
  entityType?: string
  entityId?: string
  page?: number
  size?: number
}

export const adminApi = {
  auditLogs: (params: AuditLogQuery) =>
    apiClient.get<AuditLogPage>('/admin/audit-logs', { params }).then((res) => res.data),
}
