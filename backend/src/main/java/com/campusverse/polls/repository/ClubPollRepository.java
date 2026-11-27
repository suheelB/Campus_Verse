package com.campusverse.polls.repository;

import com.campusverse.polls.domain.ClubPoll;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ClubPollRepository extends JpaRepository<ClubPoll, UUID> {

    List<ClubPoll> findByClub_IdAndCollege_IdOrderByCreatedAtDesc(UUID clubId, UUID collegeId);

    Optional<ClubPoll> findByIdAndCollege_Id(UUID id, UUID collegeId);
}
