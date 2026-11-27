import type { EventStatus } from './event'

export interface DiscussionThread {
  id: string
  clubId: string
  clubName: string
  title: string
  createdById: string
  createdByName: string
  messageCount: number
  lastMessageAt: string
  createdAt: string
  canDelete: boolean
}

export interface DiscussionMessage {
  id: string
  threadId: string
  authorId: string
  authorName: string
  body: string
  createdAt: string
  mine: boolean
  canDelete: boolean
}

export type PollStatus = 'OPEN' | 'CLOSED'

export interface PollOption {
  id: string
  label: string
  voteCount: number
  percentage: number
}

export interface ClubPoll {
  id: string
  clubId: string
  clubName: string
  question: string
  description: string | null
  status: PollStatus
  closesAt: string | null
  createdById: string
  createdByName: string
  createdAt: string
  totalVotes: number
  myOptionId: string | null
  canManage: boolean
  options: PollOption[]
}

export interface RecentClubEvent {
  id: string
  title: string
  startsAt: string
  status: EventStatus
  registeredCount: number
  attendedCount: number
}

export interface ClubAnalytics {
  clubId: string
  clubName: string
  activeMembers: number
  pendingApplications: number
  totalEvents: number
  publishedEvents: number
  upcomingEvents: number
  totalRegistrations: number
  totalAttendance: number
  attendanceRatePercent: number
  taskTotal: number
  taskCompleted: number
  taskOpen: number
  volunteerOpportunities: number
  approvedVolunteers: number
  discussionThreads: number
  discussionMessages: number
  polls: number
  pollVotes: number
  generatedAt: string
  recentEvents: RecentClubEvent[]
}
