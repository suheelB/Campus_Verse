package com.campusverse.polls.repository;

import com.campusverse.polls.domain.PollVote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PollVoteRepository extends JpaRepository<PollVote, UUID> {

    Optional<PollVote> findByPoll_IdAndUser_Id(UUID pollId, UUID userId);

    long countByPoll_Id(UUID pollId);

    long countByOption_Id(UUID optionId);
}
