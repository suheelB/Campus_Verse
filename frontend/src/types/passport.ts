export type PassportContributionType =
  | 'EVENT_ATTENDANCE'
  | 'TASK_COMPLETED'
  | 'VOLUNTEER_SERVICE'

export interface PassportSummary {
  verifiedEvents: number
  completedTasks: number
  volunteerPlacements: number
  volunteerHours: number
  activeClubs: number
  leadershipRoles: number
}

export interface PassportClub {
  clubId: string
  clubName: string
  roleName: string
  leadership: boolean
  joinedAt: string | null
}

export interface PassportContribution {
  type: PassportContributionType
  referenceId: string
  title: string
  organization: string
  occurredAt: string | null
  hours: number | null
  detail: string | null
}

export interface ContributionPassport {
  userId: string
  displayName: string
  email: string
  collegeId: string
  collegeName: string
  generatedAt: string
  summary: PassportSummary
  clubs: PassportClub[]
  timeline: PassportContribution[]
}
