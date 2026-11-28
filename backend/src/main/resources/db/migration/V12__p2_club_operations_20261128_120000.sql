-- P2 Club Operations & Student Recognition.
-- Certificates and memories are club-scoped records. Venue, equipment, and
-- budget requests use explicit approval decisions. Sponsors stay manager-only;
-- mentorship is college-wide with one open offer per mentor.

CREATE TABLE IF NOT EXISTS certificates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    club_id UUID REFERENCES clubs(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    certificate_number VARCHAR(40) NOT NULL UNIQUE,
    issued_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,
    revoked_by UUID REFERENCES users(id) ON DELETE SET NULL,
    revocation_reason TEXT
);

CREATE INDEX IF NOT EXISTS idx_certificates_recipient
    ON certificates(recipient_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_certificates_club
    ON certificates(club_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_certificates_college
    ON certificates(college_id);

CREATE TABLE IF NOT EXISTS club_memories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    media_url VARCHAR(1000),
    occurred_on DATE,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_club_memories_club
    ON club_memories(club_id, occurred_on DESC NULLS LAST, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_club_memories_college
    ON club_memories(college_id);

CREATE TABLE IF NOT EXISTS leadership_handovers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    notes TEXT,
    responsibilities TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    outgoing_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    incoming_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    due_date DATE,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    CONSTRAINT chk_handover_status CHECK (status IN ('DRAFT', 'IN_PROGRESS', 'COMPLETED'))
);

CREATE INDEX IF NOT EXISTS idx_handovers_club
    ON leadership_handovers(club_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_handovers_college
    ON leadership_handovers(college_id);

CREATE TABLE IF NOT EXISTS venues (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    location VARCHAR(300),
    description TEXT,
    capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_venue_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_venues_college_name ON venues(college_id, name);
CREATE INDEX IF NOT EXISTS idx_venues_college ON venues(college_id, status);

CREATE TABLE IF NOT EXISTS venue_bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    requested_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    purpose TEXT,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    decision_note TEXT,
    decided_by UUID REFERENCES users(id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_venue_booking_window CHECK (ends_at > starts_at),
    CONSTRAINT chk_venue_booking_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'))
);

CREATE INDEX IF NOT EXISTS idx_venue_bookings_venue
    ON venue_bookings(venue_id, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_venue_bookings_club
    ON venue_bookings(club_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_venue_bookings_college
    ON venue_bookings(college_id, status);

CREATE TABLE IF NOT EXISTS equipment_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    club_id UUID REFERENCES clubs(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(100),
    description TEXT,
    total_quantity INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_equipment_quantity CHECK (total_quantity > 0),
    CONSTRAINT chk_equipment_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE INDEX IF NOT EXISTS idx_equipment_items_college
    ON equipment_items(college_id, status);
CREATE INDEX IF NOT EXISTS idx_equipment_items_club
    ON equipment_items(club_id);

CREATE TABLE IF NOT EXISTS equipment_bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    equipment_id UUID NOT NULL REFERENCES equipment_items(id) ON DELETE CASCADE,
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    requested_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL,
    purpose TEXT,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    decision_note TEXT,
    decided_by UUID REFERENCES users(id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_equipment_booking_quantity CHECK (quantity > 0),
    CONSTRAINT chk_equipment_booking_window CHECK (ends_at > starts_at),
    CONSTRAINT chk_equipment_booking_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'))
);

CREATE INDEX IF NOT EXISTS idx_equipment_bookings_item
    ON equipment_bookings(equipment_id, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_equipment_bookings_club
    ON equipment_bookings(club_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_equipment_bookings_college
    ON equipment_bookings(college_id, status);

CREATE TABLE IF NOT EXISTS budget_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    purpose TEXT,
    amount NUMERIC(12, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    requested_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    decision_note TEXT,
    decided_by UUID REFERENCES users(id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_budget_amount CHECK (amount > 0),
    CONSTRAINT chk_budget_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))
);

CREATE INDEX IF NOT EXISTS idx_budget_requests_club
    ON budget_requests(club_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_budget_requests_college
    ON budget_requests(college_id, status);

CREATE TABLE IF NOT EXISTS expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    budget_request_id UUID NOT NULL REFERENCES budget_requests(id) ON DELETE CASCADE,
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    incurred_on DATE NOT NULL DEFAULT CURRENT_DATE,
    receipt_url VARCHAR(1000),
    recorded_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_expense_amount CHECK (amount > 0)
);

CREATE INDEX IF NOT EXISTS idx_expenses_budget
    ON expenses(budget_request_id, incurred_on DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_club
    ON expenses(club_id, created_at DESC);

CREATE TABLE IF NOT EXISTS sponsors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    contact_name VARCHAR(200),
    contact_email VARCHAR(255),
    tier VARCHAR(100),
    amount_committed NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'PROSPECT',
    notes TEXT,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_sponsor_amount CHECK (amount_committed >= 0),
    CONSTRAINT chk_sponsor_status CHECK (status IN ('PROSPECT', 'ACTIVE', 'COMPLETED', 'DECLINED'))
);

CREATE INDEX IF NOT EXISTS idx_sponsors_club
    ON sponsors(club_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sponsors_college
    ON sponsors(college_id);

CREATE TABLE IF NOT EXISTS mentorship_offers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    mentor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expertise VARCHAR(300) NOT NULL,
    bio TEXT,
    capacity INTEGER NOT NULL DEFAULT 3,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_mentorship_capacity CHECK (capacity > 0),
    CONSTRAINT chk_mentorship_offer_status CHECK (status IN ('OPEN', 'CLOSED'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_open_mentorship_offer
    ON mentorship_offers(mentor_id) WHERE status = 'OPEN';
CREATE INDEX IF NOT EXISTS idx_mentorship_offers_college
    ON mentorship_offers(college_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS mentorship_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    offer_id UUID NOT NULL REFERENCES mentorship_offers(id) ON DELETE CASCADE,
    mentee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    decided_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_mentorship_request UNIQUE (offer_id, mentee_id),
    CONSTRAINT chk_mentorship_request_status CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED'))
);

CREATE INDEX IF NOT EXISTS idx_mentorship_requests_offer
    ON mentorship_requests(offer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mentorship_requests_mentee
    ON mentorship_requests(mentee_id, created_at DESC);
