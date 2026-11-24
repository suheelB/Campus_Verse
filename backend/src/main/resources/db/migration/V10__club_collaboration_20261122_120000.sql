-- P1 Collaboration: cross-club event and project collaboration
-- A host club invites other clubs in the same college to co-host an event or
-- share a project (task). Partner officers accept or decline; accepted
-- partners gain shared management access to the resource.

CREATE TABLE IF NOT EXISTS club_collaborations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    resource_type VARCHAR(20) NOT NULL,
    resource_id UUID NOT NULL,
    host_club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    partner_club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'INVITED',
    message TEXT,
    invited_by UUID REFERENCES users(id) ON DELETE SET NULL,
    invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    responded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    responded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_club_collaborations_resource_type CHECK (resource_type IN ('EVENT', 'TASK')),
    CONSTRAINT chk_club_collaborations_status CHECK (status IN ('INVITED', 'ACCEPTED', 'DECLINED', 'REMOVED')),
    CONSTRAINT chk_club_collaborations_distinct_clubs CHECK (host_club_id <> partner_club_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_club_collaborations_resource_partner
    ON club_collaborations(resource_type, resource_id, partner_club_id);
CREATE INDEX IF NOT EXISTS idx_club_collaborations_resource
    ON club_collaborations(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_club_collaborations_partner
    ON club_collaborations(partner_club_id, status);
CREATE INDEX IF NOT EXISTS idx_club_collaborations_host
    ON club_collaborations(host_club_id, status);
CREATE INDEX IF NOT EXISTS idx_club_collaborations_college
    ON club_collaborations(college_id);
