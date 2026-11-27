package com.campusverse.clubs.service;

import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.colleges.domain.College;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ClubAnalyticsServiceTest {

    @Mock JdbcTemplate jdbc;
    @Mock CollaborationAccessService access;

    @Test
    void nonManagerCannotReadClubAnalytics() {
        UUID collegeId = UUID.randomUUID();
        UUID clubId = UUID.randomUUID();
        UUID actorId = UUID.randomUUID();
        Club club = Club.builder().id(clubId)
                .college(College.builder().id(collegeId).build())
                .name("Coding Club")
                .build();

        when(access.clubInCollege(clubId, collegeId)).thenReturn(club);
        doThrow(new AccessDeniedException("Club officer permission required"))
                .when(access).requireClubManager(club, actorId, collegeId);

        ClubAnalyticsService service = new ClubAnalyticsService(jdbc, access);

        assertThrows(AccessDeniedException.class,
                () -> service.analytics(clubId, actorId, collegeId));
        verifyNoInteractions(jdbc);
    }
}
