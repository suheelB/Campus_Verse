export interface Certificate {
  id: string
  clubId: string | null
  clubName: string | null
  recipientId: string
  recipientName: string
  recipientEmail: string
  title: string
  description: string | null
  certificateNumber: string
  issuedByName: string
  issuedAt: string
  revokedAt: string | null
  revocationReason: string | null
}

export interface ClubMemory {
  id: string
  clubId: string
  clubName: string
  title: string
  description: string | null
  mediaUrl: string | null
  occurredOn: string | null
  createdById: string
  createdByName: string
  createdAt: string
  canManage: boolean
}

export interface LeadershipHandover {
  id: string
  clubId: string
  clubName: string
  title: string
  notes: string | null
  responsibilities: string | null
  status: 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED'
  outgoingUserId: string
  outgoingUserName: string
  incomingUserId: string | null
  incomingUserName: string | null
  dueDate: string | null
  createdById: string
  createdByName: string
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export interface Venue {
  id: string
  name: string
  location: string | null
  description: string | null
  capacity: number | null
  status: 'ACTIVE' | 'INACTIVE'
  createdAt: string
}

export interface VenueBooking {
  id: string
  venueId: string
  venueName: string
  clubId: string
  clubName: string
  requestedById: string
  requestedByName: string
  title: string
  purpose: string | null
  startsAt: string
  endsAt: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
  decisionNote: string | null
  decidedByName: string | null
  decidedAt: string | null
  createdAt: string
}

export interface EquipmentItem {
  id: string
  clubId: string | null
  clubName: string | null
  name: string
  category: string | null
  description: string | null
  totalQuantity: number
  status: 'ACTIVE' | 'INACTIVE'
  createdAt: string
}

export interface EquipmentBooking {
  id: string
  equipmentId: string
  equipmentName: string
  clubId: string
  clubName: string
  requestedById: string
  requestedByName: string
  quantity: number
  purpose: string | null
  startsAt: string
  endsAt: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
  decisionNote: string | null
  decidedByName: string | null
  decidedAt: string | null
  createdAt: string
}

export interface Budget {
  id: string
  clubId: string
  clubName: string
  title: string
  purpose: string | null
  amount: number
  spentAmount: number
  remainingAmount: number
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  requestedById: string
  requestedByName: string
  decisionNote: string | null
  decidedByName: string | null
  decidedAt: string | null
  createdAt: string
}

export interface Expense {
  id: string
  budgetRequestId: string
  clubId: string
  title: string
  amount: number
  incurredOn: string
  receiptUrl: string | null
  recordedById: string
  recordedByName: string
  createdAt: string
}

export interface Sponsor {
  id: string
  clubId: string
  clubName: string
  name: string
  contactName: string | null
  contactEmail: string | null
  tier: string | null
  amountCommitted: number
  status: 'PROSPECT' | 'ACTIVE' | 'COMPLETED' | 'DECLINED'
  notes: string | null
  createdById: string
  createdByName: string
  createdAt: string
  updatedAt: string
}

export interface MentorshipOffer {
  id: string
  mentorId: string
  mentorName: string
  expertise: string
  bio: string | null
  capacity: number
  status: 'OPEN' | 'CLOSED'
  requestCount: number
  acceptedCount: number
  mine: boolean
  createdAt: string
  updatedAt: string
}

export interface MentorshipRequest {
  id: string
  offerId: string
  expertise: string
  mentorId: string
  mentorName: string
  menteeId: string
  menteeName: string
  message: string | null
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED'
  decidedAt: string | null
  createdAt: string
}
