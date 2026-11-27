package com.campusverse.discussions.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.discussions.domain.DiscussionMessage;
import com.campusverse.discussions.domain.DiscussionThread;
import com.campusverse.discussions.dto.CreateThreadRequest;
import com.campusverse.discussions.dto.DiscussionMessageDto;
import com.campusverse.discussions.dto.DiscussionThreadDto;
import com.campusverse.discussions.dto.PostMessageRequest;
import com.campusverse.discussions.repository.DiscussionMessageRepository;
import com.campusverse.discussions.repository.DiscussionThreadRepository;
import com.campusverse.identity.domain.User;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class DiscussionService {

    private final DiscussionThreadRepository threads;
    private final DiscussionMessageRepository messages;
    private final CollaborationAccessService access;
    private final DiscussionStreamService stream;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<DiscussionThreadDto> threads(UUID clubId, UUID viewerId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        User viewer = requireMember(club, viewerId, collegeId);
        return threads.findByClub_IdAndCollege_IdOrderByLastMessageAtDesc(clubId, collegeId).stream()
                .map(thread -> toThreadDto(thread, viewer, collegeId))
                .toList();
    }

    public DiscussionThreadDto createThread(UUID clubId, CreateThreadRequest request,
                                            UUID actorId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        User actor = requireMember(club, actorId, collegeId);
        DiscussionThread thread = DiscussionThread.builder()
                .college(access.college(collegeId))
                .club(club)
                .title(request.title().trim())
                .createdBy(actor)
                .build();
        DiscussionThread saved = threads.save(thread);
        DiscussionThreadDto dto = toThreadDto(saved, actor, collegeId);
        audit.record(collegeId, actorId, "DISCUSSION_THREAD_CREATE", "DISCUSSION_THREAD", saved.getId(),
                Map.of("clubId", clubId.toString(), "title", saved.getTitle()));
        stream.publish(clubId, "thread-created", dto);
        return dto;
    }

    @Transactional(readOnly = true)
    public List<DiscussionMessageDto> messages(UUID threadId, UUID viewerId, UUID collegeId) {
        DiscussionThread thread = thread(threadId, collegeId);
        User viewer = requireMember(thread.getClub(), viewerId, collegeId);
        return messages.findByThread_IdOrderByCreatedAtAsc(threadId).stream()
                .map(message -> toMessageDto(message, viewer, collegeId))
                .toList();
    }

    public DiscussionMessageDto postMessage(UUID threadId, PostMessageRequest request,
                                            UUID actorId, UUID collegeId) {
        DiscussionThread thread = thread(threadId, collegeId);
        User actor = requireMember(thread.getClub(), actorId, collegeId);
        DiscussionMessage message = DiscussionMessage.builder()
                .thread(thread)
                .author(actor)
                .body(request.body().trim())
                .build();
        DiscussionMessage saved = messages.save(message);

        thread.setMessageCount((int) messages.countByThread_Id(threadId));
        thread.setLastMessageAt(saved.getCreatedAt() == null ? Instant.now() : saved.getCreatedAt());
        threads.save(thread);

        DiscussionMessageDto dto = toMessageDto(saved, actor, collegeId);
        audit.record(collegeId, actorId, "DISCUSSION_MESSAGE_CREATE", "DISCUSSION_MESSAGE", saved.getId(),
                Map.of("threadId", threadId.toString(), "clubId", thread.getClub().getId().toString()));
        stream.publish(thread.getClub().getId(), "message", dto);
        stream.publish(thread.getClub().getId(), "thread-updated", toThreadDto(thread, actor, collegeId));
        return dto;
    }

    public void deleteThread(UUID threadId, UUID actorId, UUID collegeId) {
        DiscussionThread thread = thread(threadId, collegeId);
        User actor = requireMember(thread.getClub(), actorId, collegeId);
        if (!thread.getCreatedBy().getId().equals(actorId)
                && !access.isClubManager(thread.getClub(), actorId, collegeId)) {
            throw new AccessDeniedException("Only the thread creator or a club officer can delete this thread");
        }
        threads.delete(thread);
        audit.record(collegeId, actorId, "DISCUSSION_THREAD_DELETE", "DISCUSSION_THREAD", threadId,
                Map.of("clubId", thread.getClub().getId().toString(), "title", thread.getTitle()));
        stream.publish(thread.getClub().getId(), "thread-deleted", Map.of("id", threadId.toString()));
    }

    public void deleteMessage(UUID threadId, UUID messageId, UUID actorId, UUID collegeId) {
        DiscussionThread thread = thread(threadId, collegeId);
        User actor = requireMember(thread.getClub(), actorId, collegeId);
        DiscussionMessage message = messages.findByIdAndThread_Id(messageId, threadId)
                .orElseThrow(() -> new EntityNotFoundException("Message not found"));
        if (!message.getAuthor().getId().equals(actorId)
                && !access.isClubManager(thread.getClub(), actorId, collegeId)) {
            throw new AccessDeniedException("Only the author or a club officer can delete this message");
        }
        messages.delete(message);
        thread.setMessageCount((int) messages.countByThread_Id(threadId));
        threads.save(thread);
        audit.record(collegeId, actorId, "DISCUSSION_MESSAGE_DELETE", "DISCUSSION_MESSAGE", messageId,
                Map.of("threadId", threadId.toString(), "clubId", thread.getClub().getId().toString()));
        stream.publish(thread.getClub().getId(), "message-deleted", Map.of("id", messageId.toString()));
        stream.publish(thread.getClub().getId(), "thread-updated", toThreadDto(thread, actor, collegeId));
    }

    @Transactional(readOnly = true)
    public SseEmitter subscribe(UUID clubId, UUID viewerId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        requireMember(club, viewerId, collegeId);
        return stream.subscribe(clubId);
    }

    private DiscussionThread thread(UUID threadId, UUID collegeId) {
        return threads.findByIdAndCollege_Id(threadId, collegeId)
                .orElseThrow(() -> new EntityNotFoundException("Discussion thread not found"));
    }

    private User requireMember(Club club, UUID userId, UUID collegeId) {
        User user = access.activeUser(userId, collegeId);
        if (!access.isCollegeAdmin(userId, collegeId) && !access.isClubMember(club, user)) {
            throw new AccessDeniedException("Active club membership is required");
        }
        return user;
    }

    private DiscussionThreadDto toThreadDto(DiscussionThread thread, User viewer, UUID collegeId) {
        boolean canDelete = thread.getCreatedBy().getId().equals(viewer.getId())
                || access.isClubManager(thread.getClub(), viewer.getId(), collegeId);
        return new DiscussionThreadDto(
                thread.getId(),
                thread.getClub().getId(),
                thread.getClub().getName(),
                thread.getTitle(),
                thread.getCreatedBy().getId(),
                thread.getCreatedBy().getDisplayName(),
                thread.getMessageCount(),
                thread.getLastMessageAt(),
                thread.getCreatedAt(),
                canDelete);
    }

    private DiscussionMessageDto toMessageDto(DiscussionMessage message, User viewer, UUID collegeId) {
        boolean mine = message.getAuthor().getId().equals(viewer.getId());
        boolean canDelete = mine || access.isClubManager(
                message.getThread().getClub(), viewer.getId(), collegeId);
        return new DiscussionMessageDto(
                message.getId(),
                message.getThread().getId(),
                message.getAuthor().getId(),
                message.getAuthor().getDisplayName(),
                message.getBody(),
                message.getCreatedAt(),
                mine,
                canDelete);
    }
}
