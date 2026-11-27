package com.campusverse.polls.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.identity.domain.User;
import com.campusverse.polls.domain.ClubPoll;
import com.campusverse.polls.domain.PollOption;
import com.campusverse.polls.domain.PollVote;
import com.campusverse.polls.dto.ClubPollDto;
import com.campusverse.polls.dto.CreatePollRequest;
import com.campusverse.polls.dto.PollOptionDto;
import com.campusverse.polls.dto.VoteRequest;
import com.campusverse.polls.repository.ClubPollRepository;
import com.campusverse.polls.repository.PollOptionRepository;
import com.campusverse.polls.repository.PollVoteRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class PollService {

    private final ClubPollRepository polls;
    private final PollOptionRepository options;
    private final PollVoteRepository votes;
    private final CollaborationAccessService access;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<ClubPollDto> list(UUID clubId, UUID viewerId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        User viewer = requireMember(club, viewerId, collegeId);
        return polls.findByClub_IdAndCollege_IdOrderByCreatedAtDesc(clubId, collegeId).stream()
                .map(poll -> toDto(poll, viewer, collegeId))
                .toList();
    }

    public ClubPollDto create(UUID clubId, CreatePollRequest request, UUID actorId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        access.requireClubManager(club, actorId, collegeId);
        User actor = access.activeUser(actorId, collegeId);

        Map<String, String> cleaned = new LinkedHashMap<>();
        for (String option : request.options()) {
            String label = option.trim();
            cleaned.putIfAbsent(label.toLowerCase(Locale.ROOT), label);
        }
        if (cleaned.size() < 2) {
            throw new IllegalArgumentException("A poll needs at least two distinct options");
        }
        if (request.closesAt() != null && !request.closesAt().isAfter(Instant.now())) {
            throw new IllegalArgumentException("The poll close time must be in the future");
        }

        ClubPoll poll = polls.save(ClubPoll.builder()
                .college(access.college(collegeId))
                .club(club)
                .question(request.question().trim())
                .description(trimToNull(request.description()))
                .status(ClubPoll.Status.OPEN)
                .closesAt(request.closesAt())
                .createdBy(actor)
                .build());

        int position = 0;
        for (String label : cleaned.values()) {
            options.save(PollOption.builder().poll(poll).label(label).position(position++).build());
        }
        audit.record(collegeId, actorId, "POLL_CREATE", "CLUB_POLL", poll.getId(),
                Map.of("clubId", clubId.toString(), "question", poll.getQuestion()));
        return toDto(poll, actor, collegeId);
    }

    public ClubPollDto vote(UUID pollId, VoteRequest request, UUID actorId, UUID collegeId) {
        ClubPoll poll = poll(pollId, collegeId);
        User actor = requireMember(poll.getClub(), actorId, collegeId);
        if (effectiveStatus(poll) == ClubPoll.Status.CLOSED) {
            throw new IllegalStateException("This poll is closed");
        }
        PollOption option = options.findByIdAndPoll_Id(request.optionId(), pollId)
                .orElseThrow(() -> new EntityNotFoundException("Poll option not found"));

        PollVote vote = votes.findByPoll_IdAndUser_Id(pollId, actorId).orElse(null);
        if (vote == null) {
            vote = PollVote.builder().poll(poll).option(option).user(actor).build();
        } else {
            vote.setOption(option);
        }
        votes.save(vote);
        audit.record(collegeId, actorId, "POLL_VOTE", "CLUB_POLL", pollId,
                Map.of("clubId", poll.getClub().getId().toString(), "optionId", option.getId().toString()));
        return toDto(poll, actor, collegeId);
    }

    public ClubPollDto close(UUID pollId, UUID actorId, UUID collegeId) {
        ClubPoll poll = poll(pollId, collegeId);
        access.requireClubManager(poll.getClub(), actorId, collegeId);
        User actor = access.activeUser(actorId, collegeId);
        if (poll.getStatus() != ClubPoll.Status.CLOSED) {
            poll.setStatus(ClubPoll.Status.CLOSED);
            polls.save(poll);
            audit.record(collegeId, actorId, "POLL_CLOSE", "CLUB_POLL", pollId,
                    Map.of("clubId", poll.getClub().getId().toString()));
        }
        return toDto(poll, actor, collegeId);
    }

    private ClubPoll poll(UUID pollId, UUID collegeId) {
        return polls.findByIdAndCollege_Id(pollId, collegeId)
                .orElseThrow(() -> new EntityNotFoundException("Poll not found"));
    }

    private User requireMember(Club club, UUID userId, UUID collegeId) {
        User user = access.activeUser(userId, collegeId);
        if (!access.isCollegeAdmin(userId, collegeId) && !access.isClubMember(club, user)) {
            throw new AccessDeniedException("Active club membership is required");
        }
        return user;
    }

    private ClubPollDto toDto(ClubPoll poll, User viewer, UUID collegeId) {
        List<PollOption> pollOptions = options.findByPoll_IdOrderByPositionAscIdAsc(poll.getId());
        long total = votes.countByPoll_Id(poll.getId());
        List<PollOptionDto> optionDtos = pollOptions.stream()
                .map(option -> {
                    long count = votes.countByOption_Id(option.getId());
                    double percentage = total == 0 ? 0.0
                            : Math.round((count / (double) total) * 1000.0) / 10.0;
                    return new PollOptionDto(option.getId(), option.getLabel(), count, percentage);
                })
                .toList();
        UUID myOptionId = votes.findByPoll_IdAndUser_Id(poll.getId(), viewer.getId())
                .map(vote -> vote.getOption().getId())
                .orElse(null);
        return new ClubPollDto(
                poll.getId(),
                poll.getClub().getId(),
                poll.getClub().getName(),
                poll.getQuestion(),
                poll.getDescription(),
                effectiveStatus(poll),
                poll.getClosesAt(),
                poll.getCreatedBy().getId(),
                poll.getCreatedBy().getDisplayName(),
                poll.getCreatedAt(),
                total,
                myOptionId,
                access.isClubManager(poll.getClub(), viewer.getId(), collegeId),
                optionDtos);
    }

    private ClubPoll.Status effectiveStatus(ClubPoll poll) {
        if (poll.getStatus() == ClubPoll.Status.CLOSED) {
            return ClubPoll.Status.CLOSED;
        }
        return poll.getClosesAt() != null && !poll.getClosesAt().isAfter(Instant.now())
                ? ClubPoll.Status.CLOSED
                : ClubPoll.Status.OPEN;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
