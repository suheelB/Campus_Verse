import { apiClient } from './api'
import type {
  Budget,
  Certificate,
  ClubMemory,
  EquipmentBooking,
  EquipmentItem,
  Expense,
  LeadershipHandover,
  MentorshipOffer,
  MentorshipRequest,
  Sponsor,
  Venue,
  VenueBooking,
} from '@/types/operations'

export const certificatesApi = {
  mine: () => apiClient.get<Certificate[]>('/certificates/me').then((res) => res.data),
  club: (clubId: string) =>
    apiClient.get<Certificate[]>(`/certificates/clubs/${clubId}`).then((res) => res.data),
  issue: (data: { clubId: string; recipientId: string; title: string; description?: string }) =>
    apiClient.post<Certificate>('/certificates', data).then((res) => res.data),
  revoke: (id: string, reason?: string) =>
    apiClient.post<Certificate>(`/certificates/${id}/revoke`, { reason }).then((res) => res.data),
}

export const memoriesApi = {
  list: (clubId: string) =>
    apiClient.get<ClubMemory[]>(`/memories/clubs/${clubId}`).then((res) => res.data),
  create: (data: {
    clubId: string
    title: string
    description?: string
    mediaUrl?: string
    occurredOn?: string
  }) => apiClient.post<ClubMemory>('/memories', data).then((res) => res.data),
  remove: (id: string) => apiClient.delete(`/memories/${id}`),
}

export const handoversApi = {
  list: (clubId: string) =>
    apiClient.get<LeadershipHandover[]>('/handovers', { params: { clubId } }).then((res) => res.data),
  create: (data: {
    clubId: string
    title: string
    notes?: string
    responsibilities?: string
    incomingUserId?: string
    dueDate?: string
  }) => apiClient.post<LeadershipHandover>('/handovers', data).then((res) => res.data),
  update: (
    id: string,
    data: {
      title?: string
      notes?: string
      responsibilities?: string
      incomingUserId?: string
      dueDate?: string
      status?: string
    },
  ) => apiClient.put<LeadershipHandover>(`/handovers/${id}`, data).then((res) => res.data),
}

export const venuesApi = {
  list: () => apiClient.get<Venue[]>('/venues').then((res) => res.data),
  create: (data: { name: string; location?: string; description?: string; capacity?: number }) =>
    apiClient.post<Venue>('/venues', data).then((res) => res.data),
  updateStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') =>
    apiClient.put<Venue>(`/venues/${id}/status`, { status }).then((res) => res.data),
  bookings: (clubId: string) =>
    apiClient.get<VenueBooking[]>('/venues/bookings', { params: { clubId } }).then((res) => res.data),
  request: (data: {
    venueId: string
    clubId: string
    title: string
    purpose?: string
    startsAt: string
    endsAt: string
  }) => apiClient.post<VenueBooking>('/venues/bookings', data).then((res) => res.data),
  decide: (id: string, approve: boolean, note?: string) =>
    apiClient
      .post<VenueBooking>(`/venues/bookings/${id}/decision`, { approve, note })
      .then((res) => res.data),
  cancel: (id: string) =>
    apiClient.post<VenueBooking>(`/venues/bookings/${id}/cancel`).then((res) => res.data),
}

export const equipmentApi = {
  list: () => apiClient.get<EquipmentItem[]>('/equipment').then((res) => res.data),
  create: (data: {
    clubId?: string
    name: string
    category?: string
    description?: string
    totalQuantity: number
  }) => apiClient.post<EquipmentItem>('/equipment', data).then((res) => res.data),
  updateStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') =>
    apiClient.put<EquipmentItem>(`/equipment/${id}/status`, { status }).then((res) => res.data),
  bookings: (clubId: string) =>
    apiClient
      .get<EquipmentBooking[]>('/equipment/bookings', { params: { clubId } })
      .then((res) => res.data),
  request: (data: {
    equipmentId: string
    clubId: string
    quantity: number
    purpose?: string
    startsAt: string
    endsAt: string
  }) => apiClient.post<EquipmentBooking>('/equipment/bookings', data).then((res) => res.data),
  decide: (id: string, approve: boolean, note?: string) =>
    apiClient
      .post<EquipmentBooking>(`/equipment/bookings/${id}/decision`, { approve, note })
      .then((res) => res.data),
  cancel: (id: string) =>
    apiClient.post<EquipmentBooking>(`/equipment/bookings/${id}/cancel`).then((res) => res.data),
}

export const budgetsApi = {
  list: (clubId: string) =>
    apiClient.get<Budget[]>('/budgets', { params: { clubId } }).then((res) => res.data),
  create: (data: { clubId: string; title: string; purpose?: string; amount: number }) =>
    apiClient.post<Budget>('/budgets', data).then((res) => res.data),
  decide: (id: string, approve: boolean, note?: string) =>
    apiClient.post<Budget>(`/budgets/${id}/decision`, { approve, note }).then((res) => res.data),
  expenses: (id: string) =>
    apiClient.get<Expense[]>(`/budgets/${id}/expenses`).then((res) => res.data),
  addExpense: (
    id: string,
    data: { title: string; amount: number; incurredOn?: string; receiptUrl?: string },
  ) => apiClient.post<Expense>(`/budgets/${id}/expenses`, data).then((res) => res.data),
}

export const sponsorsApi = {
  list: (clubId: string) =>
    apiClient.get<Sponsor[]>('/sponsors', { params: { clubId } }).then((res) => res.data),
  create: (data: {
    clubId: string
    name: string
    contactName?: string
    contactEmail?: string
    tier?: string
    amountCommitted?: number
    status?: string
    notes?: string
  }) => apiClient.post<Sponsor>('/sponsors', data).then((res) => res.data),
  update: (
    id: string,
    data: {
      name?: string
      contactName?: string
      contactEmail?: string
      tier?: string
      amountCommitted?: number
      status?: string
      notes?: string
    },
  ) => apiClient.put<Sponsor>(`/sponsors/${id}`, data).then((res) => res.data),
  remove: (id: string) => apiClient.delete(`/sponsors/${id}`),
}

export const mentorshipApi = {
  offers: () => apiClient.get<MentorshipOffer[]>('/mentorship/offers').then((res) => res.data),
  createOffer: (data: { expertise: string; bio?: string; capacity?: number }) =>
    apiClient.post<MentorshipOffer>('/mentorship/offers', data).then((res) => res.data),
  updateOffer: (id: string, data: { expertise?: string; bio?: string; capacity?: number; status?: string }) =>
    apiClient.put<MentorshipOffer>(`/mentorship/offers/${id}`, data).then((res) => res.data),
  request: (id: string, message?: string) =>
    apiClient
      .post<MentorshipRequest>(`/mentorship/offers/${id}/requests`, { message })
      .then((res) => res.data),
  requests: () =>
    apiClient.get<MentorshipRequest[]>('/mentorship/requests').then((res) => res.data),
  decide: (id: string, approve: boolean) =>
    apiClient
      .post<MentorshipRequest>(`/mentorship/requests/${id}/decision`, { approve })
      .then((res) => res.data),
  cancel: (id: string) =>
    apiClient.post<MentorshipRequest>(`/mentorship/requests/${id}/cancel`).then((res) => res.data),
}
