import { useEffect, useState } from 'react'
import { useCommunityClubs } from '@/features/community/useCommunityClubs'

export function useOperationsClub() {
  const community = useCommunityClubs()
  const [clubId, setClubId] = useState('')

  const manageable = community.clubOptions.filter((club) => community.canManageClub(club.id))

  useEffect(() => {
    if (!clubId && manageable.length > 0) setClubId(manageable[0].id)
  }, [clubId, manageable])

  return {
    ...community,
    clubId,
    setClubId,
    manageable,
    selectedClub: community.clubOptions.find((club) => club.id === clubId) ?? null,
  }
}
