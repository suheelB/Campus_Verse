package com.campusverse.polls.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.colleges.domain.College;
import com.campusverse.identity.domain.User;
import com.campusverse.polls.domain.ClubPoll;
import com.campusverse.polls.domain.PollOption;
import com.campusverse.polls.domain.PollVote;
import com.campusverse.polls.dto.CreatePollRequest;
import com.campusverse.polls.dto.VoteRequest;
import com.campusverse.polls.repository.ClubPollRepository;
import com.campusverse.polls.repository.PollOptionRepository;
import com.campusverse.polls.repository.PollVoteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PollServiceTest {

    @Mock ClubPollRepository polls;
    @Mock PollOptionRepository options;
    @Mock PollVoteRepository votes;
    @Mock CollaborationAccessService access;
    @Mock AuditService audit;

    PollService service;
    UUID collegeId = UUID.randomUUID();
    UUID clubId = UUID.randomUUID();
    UUID userId = UUID.randomUUID();
    College college;
    Club club;
    User user;
    ClubPoll poll;
    PollOption optionA;
    PollOption optionB;

    @BeforeEach
    void setUp() {
        service = new PollService(polls, options, votes, access, audit);
        college = College.builder().id(collegeId).name("Demo College").build();
        club = Club.builder().id(clubId).name("Coding Club").college(college).status(Club.Status.ACTIVE).build();
        user = User.builder().id(userId).collegeId(collegeId).status(User.Status.ACTIVE)
                .displayName("Sam Student").email("sam@test.edu").build();
        poll = ClubPoll.builder()
                .id(UUID.randomUUID())
                .college(college)
                .club(club)
                .question("Which night works?")
                .createdBy(user)
                .build();
        optionA = PollOption.builder().id(UUID.randomUUID()).poll(poll).label("Tuesday").position(0).build();
        optionB = PollOption.builder().id(UUID.randomUUID()).poll(poll).label("Thursday").position(1).build();
    }

    @Test
    void managerCannotCreatePollWithDuplicateOptions() {
        when(access.clubInCollege(clubId, collegeId)).thenReturn(club);
        when(access.activeUser(userId, collegeId)).thenReturn(user);

        CreatePollRequest request = new CreatePollRequest("Which night?", null,
                List.of("Tuesday", " tuesday "), null);

        assertThrows(IllegalArgumentException.class, () -> service.create(clubId, request, userId, collegeId));
        verify(polls, never()).save(any());
    }

    @Test
    void memberCanVoteAndResultsAreCounted() {
        when(polls.findByIdAndCollege_Id(poll.getId(), collegeId)).thenReturn(Optional.of(poll));
        when(access.activeUser(userId, collegeId)).thenReturn(user);
        when(access.isCollegeAdmin(userId, collegeId)).thenReturn(false);
        when(access.isClubMember(club, user)).thenReturn(true);
        when(options.findByIdAndPoll_Id(optionA.getId(), poll.getId())).thenReturn(Optional.of(optionA));
        when(votes.findByPoll_IdAndUser_Id(poll.getId(), userId))
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(PollVote.builder()
                        .poll(poll).option(optionA).user(user).build()));
        when(votes.save(any(PollVote.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(options.findByPoll_IdOrderByPositionAscIdAsc(poll.getId())).thenReturn(List.of(optionA, optionB));
        when(votes.countByPoll_Id(poll.getId())).thenReturn(1L);
        when(votes.countByOption_Id(optionA.getId())).thenReturn(1L);
        when(votes.countByOption_Id(optionB.getId())).thenReturn(0L);
        when(access.isClubManager(club, userId, collegeId)).thenReturn(false);

        var dto = service.vote(poll.getId(), new VoteRequest(optionA.getId()), userId, collegeId);

        assertEquals(optionA.getId(), dto.myOptionId());
        assertEquals(1, dto.totalVotes());
        assertEquals(100.0, dto.options().get(0).percentage());
        verify(audit).record(eq(collegeId), eq(userId), eq("POLL_VOTE"), eq("CLUB_POLL"),
                eq(poll.getId()), any());
    }

    @Test
    void closedPollRejectsVotes() {
        poll.setStatus(ClubPoll.Status.CLOSED);
        when(polls.findByIdAndCollege_Id(poll.getId(), collegeId)).thenReturn(Optional.of(poll));
        when(access.activeUser(userId, collegeId)).thenReturn(user);
        when(access.isCollegeAdmin(userId, collegeId)).thenReturn(false);
        when(access.isClubMember(club, user)).thenReturn(true);

        assertThrows(IllegalStateException.class,
                () -> service.vote(poll.getId(), new VoteRequest(optionA.getId()), userId, collegeId));
        verify(votes, never()).save(any());
    }

    @Test
    void nonMemberCannotVote() {
        when(polls.findByIdAndCollege_Id(poll.getId(), collegeId)).thenReturn(Optional.of(poll));
        when(access.activeUser(userId, collegeId)).thenReturn(user);
        when(access.isCollegeAdmin(userId, collegeId)).thenReturn(false);
        when(access.isClubMember(club, user)).thenReturn(false);

        assertThrows(AccessDeniedException.class,
                () -> service.vote(poll.getId(), new VoteRequest(optionA.getId()), userId, collegeId));
    }
}
