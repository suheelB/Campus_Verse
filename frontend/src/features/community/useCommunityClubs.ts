import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthContext'
import { clubsApi } from '@/services/clubsApi'

export function useCommunityClubs() {
  const { user } = useAuth()
  const memberships = useQuery({ queryKey: ['my-clubs'], queryFn: clubsApi.myMemberships })
  const directory = useQuery({
    queryKey: ['clubs', 'community-picker'],
    queryFn: () => clubsApi.list({ page: 0, size: 50 }),
    enabled: !!user?.collegeAdmin,
  })

  const options = new Map<string, { id: string; name: string }>()
  for (const membership of memberships.data ?? []) {
    if (membership.status === 'ACTIVE') {
      options.set(membership.clubId, { id: membership.clubId, name: membership.clubName })
    }
  }
  for (const club of directory.data?.content ?? []) {
    if (club.status === 'ACTIVE') options.set(club.id, { id: club.id, name: club.name })
  }

  return {
    clubOptions: Array.from(options.values()).sort((a, b) => a.name.localeCompare(b.name)),
    memberships: memberships.data ?? [],
    isCollegeAdmin: !!user?.collegeAdmin,
    isLoading: memberships.isLoading || (!!user?.collegeAdmin && directory.isLoading),
    isError: memberships.isError || (!!user?.collegeAdmin && directory.isError),
    canManageClub: (clubId: string) =>
      !!user?.collegeAdmin ||
      (memberships.data ?? []).some(
        (membership) =>
          membership.clubId === clubId &&
          membership.status === 'ACTIVE' &&
          membership.canManageMembers,
      ),
  }
}
