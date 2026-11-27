import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart2, Loader2, Search, Users } from 'lucide-react'
import { ClubApprovalQueue, EventApprovalQueue } from '@/components/approvals/ApprovalQueues'
import { apiErrorMessage } from '@/services/api'
import { clubsApi } from '@/services/clubsApi'
import { useAuth } from '@/features/auth/AuthContext'
import type { Membership } from '@/types/club'

export function ClubManagementPage() {
  const { user } = useAuth()
  const isCollegeAdmin = !!user?.collegeAdmin
  const [selectedClubId, setSelectedClubId] = useState('')
  const [clubSearch, setClubSearch] = useState('')
  const [clubQuery, setClubQuery] = useState('')
  const mine = useQuery({ queryKey: ['my-clubs'], queryFn: clubsApi.myMemberships })

  useEffect(() => {
    const timer = window.setTimeout(() => setClubQuery(clubSearch.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [clubSearch])

  const directory = useQuery({
    queryKey: ['clubs', 'officer-tools', clubQuery],
    queryFn: () => clubsApi.list({ page: 0, size: 50, search: clubQuery || undefined }),
    enabled: isCollegeAdmin,
    retry: false,
  })

  if (mine.isLoading) return <div className="flex min-h-60 items-center justify-center text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" />Loading club tools…</div>
  if (mine.isError) return <p role="alert" className="text-red-700">Couldn’t load your club memberships.</p>
  const officerClubs = (mine.data || []).filter(
    (membership) => membership.status === 'ACTIVE' && membership.canManageMembers,
  )
  const manageableClubs = (directory.data?.content || []).filter((club) => club.status === 'ACTIVE')
  const selectedAdminClub = manageableClubs.find((club) => club.id === selectedClubId) || manageableClubs[0]
  const extraAdminClub = selectedAdminClub && !officerClubs.some((membership) => membership.clubId === selectedAdminClub.id)
    ? selectedAdminClub
    : undefined
  const hasOfficerPanels = officerClubs.length > 0 || !!extraAdminClub

  return <div className="mx-auto max-w-6xl space-y-10">
    <header><p className="text-sm font-semibold uppercase tracking-wider text-primary-700">Club tools</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Manage clubs</h1><p className="mt-2 text-gray-600">Review applications and manage members for clubs you manage or administer.</p></header>

    <section>
      <div className="mb-4"><h2 className="text-xl font-semibold">College approval queue</h2><p className="mt-1 text-sm text-gray-600">Club and event requests stay private until a college administrator approves them.</p></div>
      {user?.collegeAdmin ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <ClubApprovalQueue />
          <EventApprovalQueue />
        </div>
      ) : (
        <div className="card p-6 text-sm text-gray-600">Administrator approval tools are only available to authorized college administrators.</div>
      )}
    </section>

    <section>
      <div className="mb-4"><h2 className="text-xl font-semibold">Officer dashboards</h2><p className="mt-1 text-sm text-gray-600">Review membership applications and manage member roles for a club.</p></div>
      {isCollegeAdmin && (
        <div className="card mb-6 p-5">
          {directory.isLoading && <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" />Loading clubs…</p>}
          {directory.isError && <p role="alert" className="text-sm text-red-700">Couldn’t load the club directory.</p>}
          <label htmlFor="officer-club-search" className="label">Find a club</label>
          <div className="relative mt-2 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="officer-club-search"
              className="input pl-9"
              placeholder="Search by club name"
              value={clubSearch}
              onChange={(event) => setClubSearch(event.target.value)}
            />
          </div>
          {directory.isSuccess && manageableClubs.length === 0 && (
            <p className="mt-3 text-sm text-gray-600">
              {clubQuery ? `No active clubs match “${clubQuery}”.` : 'No active clubs are available for officer tools yet.'}
            </p>
          )}
          {manageableClubs.length > 0 && (
            <>
              <label htmlFor="officer-club" className="label mt-4">Open a club’s officer tools</label>
              <select id="officer-club" className="input mt-2 max-w-md" value={selectedAdminClub?.id || ''} onChange={(event) => setSelectedClubId(event.target.value)}>
                {manageableClubs.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}
              </select>
              <p className="mt-2 text-xs text-gray-500">College administrators can open any club’s member tools without being an officer.</p>
              {directory.data && directory.data.totalPages > 1 && (
                <p className="mt-2 text-xs text-gray-500">
                  Showing the first {manageableClubs.length} matching clubs. Refine the search to find another club.
                </p>
              )}
            </>
          )}
        </div>
      )}
      {hasOfficerPanels ? <div className="space-y-6">{officerClubs.map((membership) => <OfficerPanel key={membership.clubId} clubId={membership.clubId} clubName={membership.clubName} />)}{extraAdminClub && <OfficerPanel key={extraAdminClub.id} clubId={extraAdminClub.id} clubName={extraAdminClub.name} />}</div> : !isCollegeAdmin && <div className="card flex items-center gap-4 p-6 text-sm text-gray-600"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100"><Users className="h-5 w-5" /></span>You don’t have officer access to a club yet. Officers can review applications and manage member roles here.</div>}
    </section>
  </div>
}

function OfficerPanel({ clubId, clubName }: { clubId: string; clubName: string }) {
  const { user } = useAuth()
  const client = useQueryClient()
  const requests = useQuery({ queryKey: ['membership-requests', clubId], queryFn: () => clubsApi.membershipRequests(clubId), retry: false, refetchOnMount: 'always' })
  const members = useQuery({ queryKey: ['club-members', clubId], queryFn: () => clubsApi.members(clubId), retry: false, refetchOnMount: 'always' })
  const roles = useQuery({ queryKey: ['club-roles', clubId], queryFn: () => clubsApi.roles(clubId), retry: false, refetchOnMount: 'always' })
  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => clubsApi.decideMembership(id, approve),
    onSuccess: async () => { await Promise.all([client.invalidateQueries({ queryKey: ['membership-requests', clubId] }), client.invalidateQueries({ queryKey: ['club-members', clubId] }), client.invalidateQueries({ queryKey: ['my-clubs'] })]) },
  })
  const assign = useMutation({
    mutationFn: ({ id, roleId }: { id: string; roleId: string }) => clubsApi.assignRole(id, roleId),
    onSuccess: () => client.invalidateQueries({ queryKey: ['club-members', clubId] }),
  })

  return <section className="card overflow-hidden">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-5 py-4">
      <div><h3 className="font-semibold">{clubName}</h3><p className="text-sm text-gray-600">Membership requests and current members</p></div>
      <Link to={`/clubs/${clubId}/analytics`} className="btn-outline gap-1.5 !px-3 !py-1.5 text-xs">
        <BarChart2 className="h-3.5 w-3.5" /> Analytics
      </Link>
    </header>
    <div className="grid gap-6 p-5 lg:grid-cols-2">
      <div>
        <h4 className="font-semibold">Applications {requests.data ? `(${requests.data.length})` : ''}</h4>
        {requests.isLoading && <p className="mt-3 text-sm text-gray-500">Loading requests…</p>}
        {requests.isError && <p className="mt-3 text-sm text-gray-500">No officer access to review this club.</p>}
        {requests.data?.length === 0 && <p className="mt-3 text-sm text-gray-500">No applications waiting.</p>}
        <ul className="mt-3 divide-y divide-gray-100">{requests.data?.map((request) => <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div><p className="font-medium">{request.displayName}</p><p className="text-xs text-gray-500">Applied {new Date(request.appliedAt).toLocaleDateString()}</p></div>
          {request.userId === user?.id ? (
            <p className="max-w-44 text-right text-xs font-medium text-gray-500">Your application — another administrator must decide it.</p>
          ) : (
            <div className="flex gap-2"><button className="btn-primary !px-3 !py-1.5" disabled={decide.isPending} onClick={() => decide.mutate({ id: request.id, approve: true })}>Approve</button><button className="btn-outline !px-3 !py-1.5" disabled={decide.isPending} onClick={() => decide.mutate({ id: request.id, approve: false })}>Reject</button></div>
          )}
        </li>)}</ul>
        {decide.isError && <p role="alert" className="mt-2 text-sm text-red-700">{apiErrorMessage(decide.error, 'Decision failed. Refresh and try again.')}</p>}
      </div>
      <div>
        <h4 className="font-semibold">Members {members.data ? `(${members.data.length})` : ''}</h4>
        {members.isLoading && <p className="mt-3 text-sm text-gray-500">Loading members…</p>}
        {members.isError && <p className="mt-3 text-sm text-gray-500">Member list unavailable.</p>}
        <ul className="mt-3 divide-y divide-gray-100">{members.data?.map((member) => <MemberRow key={member.id} member={member} roles={roles.data || []} onRole={(roleId) => assign.mutate({ id: member.id, roleId })} busy={assign.isPending} />)}</ul>
        {assign.isError && <p role="alert" className="mt-2 text-sm text-red-700">Role change failed.</p>}
      </div>
    </div>
  </section>
}

function MemberRow({ member, roles, onRole, busy }: { member: Membership; roles: { id: string; name: string; displayName: string }[]; onRole: (roleId: string) => void; busy: boolean }) {
  return <li className="flex flex-wrap items-center justify-between gap-3 py-3">
    <div><p className="font-medium">{member.displayName}</p><p className="text-xs text-gray-500">{member.roleName}</p></div>
    <label><span className="sr-only">Role for {member.displayName}</span><select className="input !h-9 min-w-32" value={member.roleId || ''} disabled={busy || !roles.length} onChange={(event) => onRole(event.target.value)}>
      {roles.map((role) => <option key={role.id} value={role.id}>{role.displayName}</option>)}
    </select></label>
  </li>
}
