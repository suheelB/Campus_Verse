import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from './api'
import { adminApi } from './adminApi'

afterEach(() => vi.restoreAllMocks())

describe('adminApi', () => {
  it('requests the college audit trail with filters and pagination', async () => {
    const page = {
      content: [
        {
          id: 'audit-1',
          actorUserId: 'user-1',
          action: 'CLUB_APPROVE',
          entityType: 'CLUB',
          entityId: 'club-1',
          details: { name: 'Robotics Club' },
          ipAddress: '127.0.0.1',
          createdAt: '2026-11-26T18:24:00Z',
        },
      ],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 10,
    }
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: page } as never)

    await expect(
      adminApi.auditLogs({
        action: 'CLUB_APPROVE',
        entityType: 'CLUB',
        entityId: 'club-1',
        page: 0,
        size: 10,
      }),
    ).resolves.toBe(page)

    expect(get).toHaveBeenCalledWith('/admin/audit-logs', {
      params: {
        action: 'CLUB_APPROVE',
        entityType: 'CLUB',
        entityId: 'club-1',
        page: 0,
        size: 10,
      },
    })
  })
})
