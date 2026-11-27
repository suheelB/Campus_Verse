package com.campusverse.discussions.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.colleges.domain.College;
import com.campusverse.discussions.domain.DiscussionMessage;
import com.campusverse.discussions.domain.DiscussionThread;
import com.campusverse.discussions.dto.PostMessageRequest;
import com.campusverse.discussions.repository.DiscussionMessageRepository;
import com.campusverse.discussions.repository.DiscussionThreadRepository;
import com.campusverse.identity.domain.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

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
class DiscussionServiceTest {

    @Mock DiscussionThreadRepository threads;
    @Mock DiscussionMessageRepository messages;
    @Mock CollaborationAccessService access;
    @Mock DiscussionStreamService stream;
    @Mock AuditService audit;

    DiscussionService service;
    UUID collegeId = UUID.randomUUID();
    UUID clubId = UUID.randomUUID();
    UUID userId = UUID.randomUUID();
    College college;
    Club club;
    User user;
    DiscussionThread thread;

    @BeforeEach
    void setUp() {
        service = new DiscussionService(threads, messages, access, stream, audit);
        college = College.builder().id(collegeId).name("Demo College").build();
        club = Club.builder().id(clubId).name("Coding Club").college(college).status(Club.Status.ACTIVE).build();
        user = User.builder().id(userId).collegeId(collegeId).status(User.Status.ACTIVE)
                .displayName("Sam Student").email("sam@test.edu").build();
        thread = DiscussionThread.builder()
                .id(UUID.randomUUID())
                .college(college)
                .club(club)
                .title("Hackathon ideas")
                .createdBy(user)
                .build();
    }

    @Test
    void activeMemberCanPostAndFollowersReceiveLiveEvent() {
        when(threads.findByIdAndCollege_Id(thread.getId(), collegeId)).thenReturn(Optional.of(thread));
        when(access.activeUser(userId, collegeId)).thenReturn(user);
        when(access.isCollegeAdmin(userId, collegeId)).thenReturn(false);
        when(access.isClubMember(club, user)).thenReturn(true);
        when(messages.save(any(DiscussionMessage.class))).thenAnswer(invocation -> {
            DiscussionMessage saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });
        when(messages.countByThread_Id(thread.getId())).thenReturn(1L);
        when(threads.save(thread)).thenReturn(thread);

        var dto = service.postMessage(thread.getId(), new PostMessageRequest("Let's build a campus map"),
                userId, collegeId);

        assertEquals("Let's build a campus map", dto.body());
        assertEquals(1, thread.getMessageCount());
        verify(stream).publish(eq(clubId), eq("message"), any());
        verify(stream).publish(eq(clubId), eq("thread-updated"), any());
        verify(audit).record(eq(collegeId), eq(userId), eq("DISCUSSION_MESSAGE_CREATE"),
                eq("DISCUSSION_MESSAGE"), any(), any());
    }

    @Test
    void nonMemberCannotReadOrPost() {
        when(threads.findByIdAndCollege_Id(thread.getId(), collegeId)).thenReturn(Optional.of(thread));
        when(access.activeUser(userId, collegeId)).thenReturn(user);
        when(access.isCollegeAdmin(userId, collegeId)).thenReturn(false);
        when(access.isClubMember(club, user)).thenReturn(false);

        assertThrows(AccessDeniedException.class,
                () -> service.postMessage(thread.getId(), new PostMessageRequest("Hello"), userId, collegeId));

        verify(messages, never()).save(any());
    }

    @Test
    void authorCanDeleteOwnMessage() {
        DiscussionMessage message = DiscussionMessage.builder()
                .id(UUID.randomUUID())
                .thread(thread)
                .author(user)
                .body("Temporary")
                .build();
        when(threads.findByIdAndCollege_Id(thread.getId(), collegeId)).thenReturn(Optional.of(thread));
        when(access.activeUser(userId, collegeId)).thenReturn(user);
        when(access.isCollegeAdmin(userId, collegeId)).thenReturn(false);
        when(access.isClubMember(club, user)).thenReturn(true);
        when(messages.findByIdAndThread_Id(message.getId(), thread.getId())).thenReturn(Optional.of(message));
        when(messages.countByThread_Id(thread.getId())).thenReturn(0L);
        when(threads.save(thread)).thenReturn(thread);

        service.deleteMessage(thread.getId(), message.getId(), userId, collegeId);

        verify(messages).delete(message);
        verify(stream).publish(clubId, "message-deleted", java.util.Map.of("id", message.getId().toString()));
    }
}
