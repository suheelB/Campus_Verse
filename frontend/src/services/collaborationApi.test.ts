import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from './api'
import { tasksApi, volunteerApi } from './collaborationApi'

afterEach(() => vi.restoreAllMocks())

describe('volunteerApi', () => {
  it('lists open opportunities', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] } as never)

    await expect(volunteerApi.list({ status: 'OPEN' })).resolves.toEqual([])
    expect(get).toHaveBeenCalledWith('/volunteer/opportunities', { params: { status: 'OPEN' } })
  })

  it('creates an opportunity', async () => {
    const opportunity = { id: 'opp-1', title: 'Park clean-up' }
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: opportunity } as never)
    const payload = { title: 'Park clean-up', requiredSkills: ['Teamwork'], slots: 10 }

    await expect(volunteerApi.create(payload)).resolves.toBe(opportunity)
    expect(post).toHaveBeenCalledWith('/volunteer/opportunities', payload)
  })

  it('applies to an opportunity', async () => {
    const application = { id: 'app-1', status: 'PENDING' }
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: application } as never)

    await expect(volunteerApi.apply('opp-1', 'Available on weekends')).resolves.toBe(application)
    expect(post).toHaveBeenCalledWith('/volunteer/opportunities/opp-1/apply', {
      message: 'Available on weekends',
    })
  })

  it('approves a volunteer application', async () => {
    const application = { id: 'app-1', status: 'APPROVED' }
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: application } as never)

    await expect(volunteerApi.approve('opp-1', 'app-1', 'See you there')).resolves.toBe(application)
    expect(post).toHaveBeenCalledWith(
      '/volunteer/opportunities/opp-1/applications/app-1/approve',
      { note: 'See you there' },
    )
  })

  it('withdraws own application', async () => {
    const remove = vi.spyOn(apiClient, 'delete').mockResolvedValue({ data: { status: 'WITHDRAWN' } } as never)

    await volunteerApi.withdraw('opp-1')
    expect(remove).toHaveBeenCalledWith('/volunteer/opportunities/opp-1/apply')
  })
})

describe('tasksApi', () => {
  it('lists my tasks', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] } as never)

    await tasksApi.list({ mine: true, status: 'TODO' })
    expect(get).toHaveBeenCalledWith('/tasks', { params: { mine: true, status: 'TODO' } })
  })

  it('updates task status', async () => {
    const task = { id: 'task-1', status: 'COMPLETED' }
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: task } as never)

    await expect(tasksApi.updateStatus('task-1', 'COMPLETED')).resolves.toBe(task)
    expect(post).toHaveBeenCalledWith('/tasks/task-1/status', { status: 'COMPLETED' })
  })

  it('assigns a task', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'task-1' } } as never)

    await tasksApi.assign('task-1', 'user-1')
    expect(post).toHaveBeenCalledWith('/tasks/task-1/assign', { userId: 'user-1' })
  })

  it('fetches assignable users for a club', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] } as never)

    await tasksApi.assignableUsers('club-1')
    expect(get).toHaveBeenCalledWith('/tasks/assignable-users', { params: { clubId: 'club-1' } })
  })
})
