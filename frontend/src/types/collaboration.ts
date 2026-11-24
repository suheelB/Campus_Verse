export type CollaborationStatus = 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'REMOVED'
export type CollaborationResourceType = 'EVENT' | 'TASK'

export interface CollaborationPartner {
  collaborationId: string
  clubId: string
  clubName: string
  status: CollaborationStatus
}

export interface ClubCollaboration {
  id: string
  resourceType: CollaborationResourceType
  resourceId: string
  resourceTitle: string
  hostClubId: string
  hostClubName: string
  partnerClubId: string
  partnerClubName: string
  status: CollaborationStatus
  message: string | null
  invitedById: string | null
  invitedByName: string | null
  invitedAt: string
  respondedById: string | null
  respondedByName: string | null
  respondedAt: string | null
  createdAt: string
}

export interface InvitableClub {
  id: string
  name: string
}

export type VolunteerStatus = 'OPEN' | 'CLOSED' | 'CANCELLED'
export type VolunteerApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN'
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH'

export interface ManagedClub {
  id: string
  name: string
}

export interface CollaborationCapabilities {
  collegeAdmin: boolean
  managedClubs: ManagedClub[]
}

export interface VolunteerOpportunity {
  id: string
  collegeId: string
  clubId: string | null
  clubName: string | null
  title: string
  description: string | null
  role: string | null
  status: VolunteerStatus
  requiredSkills: string[]
  hoursCommitted: number | null
  slots: number | null
  startsAt: string | null
  endsAt: string | null
  createdById: string | null
  createdByName: string | null
  applicationCount: number
  approvedCount: number
  myApplicationStatus: VolunteerApplicationStatus | null
  createdAt: string
}

export interface VolunteerApplication {
  id: string
  opportunityId: string
  opportunityTitle: string
  volunteerId: string
  volunteerName: string
  volunteerEmail: string
  status: VolunteerApplicationStatus
  message: string | null
  decisionNote: string | null
  appliedAt: string
  decidedAt: string | null
  decidedByName: string | null
}

export interface TaskItem {
  id: string
  collegeId: string
  clubId: string | null
  clubName: string | null
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  completedAt: string | null
  assignedToId: string | null
  assignedToName: string | null
  createdById: string | null
  createdByName: string | null
  createdAt: string
  partnerClubs: CollaborationPartner[]
  canManage: boolean
  hostManager: boolean
}

export interface AssignableUser {
  id: string
  name: string
  email: string
}

export interface CreateVolunteerPayload {
  title: string
  description?: string
  clubId?: string
  role?: string
  requiredSkills?: string[]
  hoursCommitted?: number
  slots?: number
  startsAt?: string
  endsAt?: string
}

export interface CreateTaskPayload {
  title: string
  description?: string
  clubId?: string
  assignedToId?: string
  priority: TaskPriority
  dueDate?: string
}
