import { useQuery } from '@tanstack/react-query'
import { clubsApi } from '@/services/clubsApi'
import { eventsApi } from '@/services/eventsApi'

export const APPROVAL_PAGE_SIZE = 10

/**
 * Pending approval data shared by the admin dashboard and the club-management
 * page. Both surfaces use the same query keys, so mounting them together (or
 * navigating between them) reuses one cached request.
 */
export function usePendingClubRequests() {
  return useQuery({
    queryKey: ['club-approval-requests'],
    queryFn: clubsApi.pendingApprovals,
    retry: false,
    refetchOnMount: 'always',
  })
}

export function usePendingEventProposals(page = 0, size = APPROVAL_PAGE_SIZE) {
  return useQuery({
    queryKey: ['pending-events', page, size],
    queryFn: () => eventsApi.list({ status: 'PENDING_APPROVAL', page, size }),
    retry: false,
    refetchOnMount: 'always',
  })
}
