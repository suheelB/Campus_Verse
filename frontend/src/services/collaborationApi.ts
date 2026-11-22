import { apiClient } from './api'
import type {
  AssignableUser,
  CollaborationCapabilities,
  CreateTaskPayload,
  CreateVolunteerPayload,
  TaskItem,
  TaskStatus,
  VolunteerApplication,
  VolunteerOpportunity,
  VolunteerStatus,
} from '@/types/collaboration'

export const volunteerApi = {
  capabilities: () =>
    apiClient.get<CollaborationCapabilities>('/volunteer/capabilities').then((res) => res.data),
  list: (params: { clubId?: string; status?: VolunteerStatus } = {}) =>
    apiClient.get<VolunteerOpportunity[]>('/volunteer/opportunities', { params }).then((res) => res.data),
  get: (id: string) =>
    apiClient.get<VolunteerOpportunity>('/volunteer/opportunities/' + id).then((res) => res.data),
  create: (data: CreateVolunteerPayload) =>
    apiClient.post<VolunteerOpportunity>('/volunteer/opportunities', data).then((res) => res.data),
  close: (id: string) =>
    apiClient.post<VolunteerOpportunity>('/volunteer/opportunities/' + id + '/close').then((res) => res.data),
  apply: (id: string, message?: string) =>
    apiClient
      .post<VolunteerApplication>('/volunteer/opportunities/' + id + '/apply', { message: message || undefined })
      .then((res) => res.data),
  withdraw: (id: string) =>
    apiClient.delete<VolunteerApplication>('/volunteer/opportunities/' + id + '/apply').then((res) => res.data),
  applications: (id: string) =>
    apiClient.get<VolunteerApplication[]>('/volunteer/opportunities/' + id + '/applications').then((res) => res.data),
  approve: (id: string, applicationId: string, note?: string) =>
    apiClient
      .post<VolunteerApplication>(
        '/volunteer/opportunities/' + id + '/applications/' + applicationId + '/approve',
        { note: note || undefined },
      )
      .then((res) => res.data),
  reject: (id: string, applicationId: string, note?: string) =>
    apiClient
      .post<VolunteerApplication>(
        '/volunteer/opportunities/' + id + '/applications/' + applicationId + '/reject',
        { note: note || undefined },
      )
      .then((res) => res.data),
  mine: () => apiClient.get<VolunteerApplication[]>('/volunteer/applications/me').then((res) => res.data),
}

export const tasksApi = {
  capabilities: () => apiClient.get<CollaborationCapabilities>('/tasks/capabilities').then((res) => res.data),
  list: (params: { clubId?: string; status?: TaskStatus; mine?: boolean } = {}) =>
    apiClient.get<TaskItem[]>('/tasks', { params }).then((res) => res.data),
  create: (data: CreateTaskPayload) =>
    apiClient.post<TaskItem>('/tasks', data).then((res) => res.data),
  updateStatus: (id: string, status: TaskStatus) =>
    apiClient.post<TaskItem>('/tasks/' + id + '/status', { status }).then((res) => res.data),
  assign: (id: string, userId: string) =>
    apiClient.post<TaskItem>('/tasks/' + id + '/assign', { userId }).then((res) => res.data),
  remove: (id: string) => apiClient.delete('/tasks/' + id),
  assignableUsers: (clubId?: string) =>
    apiClient
      .get<AssignableUser[]>('/tasks/assignable-users', { params: { clubId } })
      .then((res) => res.data),
}
