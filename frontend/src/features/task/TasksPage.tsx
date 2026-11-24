import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar, CheckCircle2, ClipboardList, Handshake, Loader2, Plus, Trash2, UserPlus } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { apiErrorMessage } from '@/services/api'
import { collaborationApi, tasksApi } from '@/services/collaborationApi'
import type { TaskItem, TaskPriority, TaskStatus } from '@/types/collaboration'

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  HIGH: 'bg-red-100 text-red-800',
  MEDIUM: 'bg-amber-100 text-amber-800',
  LOW: 'bg-gray-100 text-gray-700',
}

export function TasksPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [scope, setScope] = useState<'mine' | 'team'>('mine')
  const [statusFilter, setStatusFilter] = useState<'' | TaskStatus>('')
  const [teamClub, setTeamClub] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [formClub, setFormClub] = useState('')
  const [notice, setNotice] = useState('')

  const capabilities = useQuery({ queryKey: ['task-capabilities'], queryFn: tasksApi.capabilities })
  const caps = capabilities.data
  const managedClubs = caps?.managedClubs ?? []
  const canManage = !!caps && (caps.collegeAdmin || managedClubs.length > 0)
  const effectiveTeamClub = teamClub || (caps && !caps.collegeAdmin ? managedClubs[0]?.id ?? '' : '')
  const queryClubId = scope === 'team' ? effectiveTeamClub || undefined : undefined
  const effectiveFormClub = formClub || (caps && !caps.collegeAdmin ? managedClubs[0]?.id ?? '' : '')

  const tasks = useQuery({
    queryKey: ['tasks', scope, statusFilter, queryClubId],
    queryFn: () =>
      tasksApi.list({
        mine: scope === 'mine',
        status: statusFilter || undefined,
        clubId: queryClubId,
      }),
  })
  const assignableUsers = useQuery({
    queryKey: ['assignable-users', effectiveFormClub, showForm],
    queryFn: () => tasksApi.assignableUsers(effectiveFormClub || undefined),
    enabled: showForm && canManage,
  })

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      queryClient.invalidateQueries({ queryKey: ['assignable-users'] }),
    ])
  }

  const createTask = useMutation({
    mutationFn: tasksApi.create,
    onSuccess: async () => {
      setShowForm(false)
      setNotice('Task created and added to the board.')
      await invalidate()
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not create the task.')),
  })

  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => tasksApi.updateStatus(id, status),
    onSuccess: async () => {
      await invalidate()
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not update the task status.')),
  })

  const removeTask = useMutation({
    mutationFn: tasksApi.remove,
    onSuccess: async () => {
      setNotice('Task deleted.')
      await invalidate()
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not delete the task.')),
  })

  function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const assignedToId = String(form.get('assignedToId') || '')
    createTask.mutate({
      title: String(form.get('title') || '').trim(),
      description: String(form.get('description') || '').trim() || undefined,
      priority: String(form.get('priority') || 'MEDIUM') as TaskPriority,
      clubId: effectiveFormClub || undefined,
      assignedToId: assignedToId || undefined,
      dueDate: toIso(form.get('dueDate')),
    })
  }

  const items = tasks.data ?? []
  const todo = items.filter((task) => task.status === 'TODO').length
  const inProgress = items.filter((task) => task.status === 'IN_PROGRESS').length
  const completed = items.filter((task) => task.status === 'COMPLETED').length

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary-700">Get things done</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950">Task board</h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            Club officers assign work, volunteers move it forward, and everyone can see what is left.
          </p>
        </div>
        {canManage && (
          <button
            className="btn-primary gap-2"
            onClick={() => {
              setShowForm((open) => !open)
              setNotice('')
            }}
          >
            <Plus className="h-4 w-4" /> New task
          </button>
        )}
      </header>

      {notice && (
        <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">
          {notice}
        </p>
      )}

      <section className="grid gap-4 sm:grid-cols-4" aria-label="Task summary">
        <article className="card p-5"><p className="text-sm font-medium text-gray-600">Visible tasks</p><p className="mt-2 text-3xl font-bold text-gray-950">{items.length}</p></article>
        <article className="card p-5"><p className="text-sm font-medium text-gray-600">To do</p><p className="mt-2 text-3xl font-bold text-gray-950">{todo}</p></article>
        <article className="card p-5"><p className="text-sm font-medium text-gray-600">In progress</p><p className="mt-2 text-3xl font-bold text-gray-950">{inProgress}</p></article>
        <article className="card p-5"><p className="text-sm font-medium text-gray-600">Completed</p><p className="mt-2 text-3xl font-bold text-gray-950">{completed}</p></article>
      </section>

      {showForm && canManage && (
        <section className="card p-5 sm:p-7" aria-labelledby="task-form-title">
          <div className="mb-5">
            <h2 id="task-form-title" className="text-xl font-semibold">Create a task</h2>
            <p className="mt-1 text-sm text-gray-600">Choose a club workspace, or post college-wide as an administrator.</p>
          </div>
          <form onSubmit={submitTask} className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 md:col-span-2">
              <span className="label">Title</span>
              <input className="input" name="title" required maxLength={255} placeholder="e.g. Confirm venue booking" />
            </label>
            <label className="space-y-1.5 md:col-span-2">
              <span className="label">Details <span className="font-normal text-gray-500">(optional)</span></span>
              <textarea className="input h-24 resize-y" name="description" maxLength={10000} placeholder="Add context, links, or acceptance criteria" />
            </label>
            <label className="space-y-1.5">
              <span className="label">Club / workspace</span>
              <select className="input" value={effectiveFormClub} onChange={(event) => setFormClub(event.target.value)}>
                {caps?.collegeAdmin && <option value="">College-wide</option>}
                {managedClubs.map((club) => (
                  <option key={club.id} value={club.id}>{club.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="label">Priority</span>
              <select className="input" name="priority" defaultValue="MEDIUM">
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="label">Assignee <span className="font-normal text-gray-500">(optional)</span></span>
              <select className="input" name="assignedToId" defaultValue="">
                <option value="">Unassigned</option>
                {assignableUsers.data?.map((member) => (
                  <option key={member.id} value={member.id}>{member.name || member.email}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="label">Due date <span className="font-normal text-gray-500">(optional)</span></span>
              <input className="input" name="dueDate" type="date" />
            </label>
            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button className="btn-primary" type="submit" disabled={createTask.isPending}>
                {createTask.isPending ? 'Creating…' : 'Create task'}
              </button>
              <button className="btn-outline" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </section>
      )}

      <section className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-full bg-gray-100 p-1">
            <button
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${scope === 'mine' ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-600'}`}
              onClick={() => setScope('mine')}
            >
              Assigned to me
            </button>
            {canManage && (
              <button
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${scope === 'team' ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-600'}`}
                onClick={() => setScope('team')}
              >
                Team board
              </button>
            )}
          </div>
          {scope === 'team' && managedClubs.length > 1 && (
            <select className="input max-w-xs" value={effectiveTeamClub} onChange={(event) => setTeamClub(event.target.value)}>
              {caps?.collegeAdmin && <option value="">College-wide</option>}
              {managedClubs.map((club) => (
                <option key={club.id} value={club.id}>{club.name}</option>
              ))}
            </select>
          )}
          <select className="input max-w-[12rem]" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as '' | TaskStatus)}>
            <option value="">All statuses</option>
            <option value="TODO">To do</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="COMPLETED">Completed</option>
          </select>
          {tasks.isFetching && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
        </div>
      </section>

      {tasks.isLoading && (
        <div className="flex min-h-48 items-center justify-center text-gray-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading tasks…
        </div>
      )}
      {tasks.isError && (
        <div role="alert" className="card p-8 text-center">
          <p className="font-medium text-red-700">Couldn’t load tasks.</p>
          <button className="btn-outline mt-4" onClick={() => void tasks.refetch()}>Try again</button>
        </div>
      )}
      {items.length === 0 && !tasks.isLoading && (
        <div className="card px-6 py-14 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-gray-400" />
          <h2 className="mt-4 text-lg font-semibold">Nothing on the board</h2>
          <p className="mt-1 text-sm text-gray-600">
            {scope === 'mine' ? 'You have no tasks assigned right now.' : 'Create a task to get your club moving.'}
          </p>
        </div>
      )}

      <div className="space-y-4">
        {items.map((task) => {
          const manager = task.canManage
          const canChange = manager || task.assignedToId === user?.id
          return (
            <article key={task.id} className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${PRIORITY_STYLES[task.priority]}`}>{task.priority}</span>
                    <span className="badge-primary">{task.clubName || 'College-wide'}</span>
                    {task.partnerClubs.map((partner) => (
                      <span key={partner.clubId} className="badge bg-indigo-100 text-indigo-800">
                        with {partner.clubName}
                      </span>
                    ))}
                  </div>
                  <h2 className={`mt-3 text-lg font-semibold ${task.status === 'COMPLETED' ? 'text-gray-400 line-through' : 'text-gray-950'}`}>
                    {task.title}
                  </h2>
                  {task.description && <p className="mt-1 max-w-3xl text-sm leading-6 text-gray-600">{task.description}</p>}
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">
                    <span className="inline-flex items-center gap-1.5">
                      <UserPlus className="h-4 w-4" />
                      {task.assignedToName || 'Unassigned'}
                    </span>
                    {task.dueDate && (
                      <span className={`inline-flex items-center gap-1.5 ${isOverdue(task) ? 'text-red-600' : ''}`}>
                        <Calendar className="h-4 w-4" /> Due {formatDate(task.dueDate)}
                      </span>
                    )}
                    {task.completedAt && (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" /> Completed {formatDate(task.completedAt)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="input h-9 w-40 !py-1 text-xs"
                    value={task.status}
                    disabled={!canChange || changeStatus.isPending}
                    onChange={(event) => changeStatus.mutate({ id: task.id, status: event.target.value as TaskStatus })}
                    aria-label={`Status for ${task.title}`}
                  >
                    <option value="TODO">To do</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                  {manager && <AssignControl task={task} onAssigned={invalidate} />}
                  {manager && task.clubId && (
                    <ProjectPartners task={task} hostManager={task.hostManager} />
                  )}
                  {manager && (
                    <button
                      className="btn-ghost !px-3 !py-1.5 text-xs text-red-700"
                      disabled={removeTask.isPending}
                      onClick={() => {
                        if (window.confirm(`Delete “${task.title}”?`)) removeTask.mutate(task.id)
                      }}
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
                    </button>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

function ProjectPartners({ task, hostManager }: { task: TaskItem; hostManager: boolean }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [partnerClubId, setPartnerClubId] = useState('')
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')

  const partners = useQuery({
    queryKey: ['collaboration-partners', 'TASK', task.id],
    queryFn: () => collaborationApi.partners('TASK', task.id),
    enabled: open,
  })
  const invitable = useQuery({
    queryKey: ['collaboration-invitable', 'TASK', task.id],
    queryFn: () => collaborationApi.invitableClubs('TASK', task.id),
    enabled: open && hostManager,
  })

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['collaboration-partners', 'TASK', task.id] }),
      queryClient.invalidateQueries({ queryKey: ['collaboration-invitable', 'TASK', task.id] }),
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
    ])
  }

  const invite = useMutation({
    mutationFn: () =>
      collaborationApi.invite({
        resourceType: 'TASK',
        resourceId: task.id,
        partnerClubId,
        message: message.trim() || undefined,
      }),
    onSuccess: async () => {
      setPartnerClubId('')
      setMessage('')
      setNotice('Invitation sent to the partner club officers.')
      await refresh()
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not invite that club.')),
  })

  const revoke = useMutation({
    mutationFn: (collaborationId: string) => collaborationApi.revoke(collaborationId),
    onSuccess: async () => {
      setNotice('Collaboration ended.')
      await refresh()
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not end the collaboration.')),
  })

  return (
    <div className="w-full">
      <button className="btn-outline !px-3 !py-1.5 text-xs" onClick={() => setOpen((value) => !value)}>
        <Handshake className="mr-1 h-3.5 w-3.5" /> Partners ({partners.data?.length ?? 0})
      </button>

      {open && (
        <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Cross-club project partners</h3>
            {partners.isFetching && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
          </div>
          {notice && <p role="status" className="mt-2 text-sm text-gray-700">{notice}</p>}

          {partners.data?.length === 0 && (
            <p className="mt-2 text-sm text-gray-500">No partner clubs yet.</p>
          )}
          <ul className="mt-2 divide-y divide-gray-200">
            {partners.data?.map((partner) => (
              <li key={partner.collaborationId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-sm text-gray-800">{partner.clubName}</span>
                <div className="flex items-center gap-2">
                  <span className={`badge ${partner.status === 'ACCEPTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {partner.status}
                  </span>
                  {hostManager && partner.status !== 'DECLINED' && (
                    <button
                      className="btn-ghost !px-2 !py-1 text-xs text-red-700"
                      disabled={revoke.isPending}
                      onClick={() => revoke.mutate(partner.collaborationId)}
                    >
                      End
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {hostManager && (
            <div className="mt-4 space-y-2 border-t border-gray-200 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  className="input max-w-xs"
                  value={partnerClubId}
                  onChange={(event) => setPartnerClubId(event.target.value)}
                  aria-label="Partner club"
                >
                  <option value="">Choose a partner club</option>
                  {invitable.data?.map((club) => (
                    <option key={club.id} value={club.id}>{club.name}</option>
                  ))}
                </select>
                <input
                  className="input max-w-sm"
                  placeholder="Why collaborate? (optional)"
                  value={message}
                  maxLength={1000}
                  onChange={(event) => setMessage(event.target.value)}
                />
                <button
                  className="btn-primary !px-4 !py-1.5 text-xs"
                  disabled={!partnerClubId || invite.isPending}
                  onClick={() => invite.mutate()}
                >
                  {invite.isPending ? 'Inviting…' : 'Invite club'}
                </button>
              </div>
              {invitable.data?.length === 0 && (
                <p className="text-xs text-gray-500">Every active club is already invited.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function AssignControl({ task, onAssigned }: { task: TaskItem; onAssigned: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const users = useQuery({
    queryKey: ['assignable-users', task.clubId, 'task', task.id],
    queryFn: () => tasksApi.assignableUsers(task.clubId || undefined),
    enabled: open,
  })
  const assign = useMutation({
    mutationFn: (userId: string) => tasksApi.assign(task.id, userId),
    onSuccess: async () => {
      setOpen(false)
      await onAssigned()
    },
  })

  if (!open) {
    return (
      <button className="btn-outline !px-3 !py-1.5 text-xs" onClick={() => setOpen(true)}>
        <UserPlus className="mr-1 h-3.5 w-3.5" /> Assign
      </button>
    )
  }

  return (
    <select
      className="input h-9 w-48 !py-1 text-xs"
      defaultValue=""
      disabled={users.isLoading || assign.isPending}
      onChange={(event) => {
        if (event.target.value) assign.mutate(event.target.value)
      }}
      aria-label={`Assign ${task.title}`}
    >
      <option value="">{users.isLoading ? 'Loading people…' : 'Choose a person'}</option>
      {users.data?.map((member) => (
        <option key={member.id} value={member.id}>{member.name || member.email}</option>
      ))}
    </select>
  )
}

function isOverdue(task: TaskItem): boolean {
  return task.status !== 'COMPLETED' && task.dueDate != null && new Date(task.dueDate).getTime() < Date.now()
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function toIso(value: FormDataEntryValue | null): string | undefined {
  if (!value || typeof value !== 'string' || !value.trim()) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}
