package com.campusverse.discussions.repository;

import com.campusverse.discussions.domain.DiscussionThread;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DiscussionThreadRepository extends JpaRepository<DiscussionThread, UUID> {

    List<DiscussionThread> findByClub_IdAndCollege_IdOrderByLastMessageAtDesc(UUID clubId, UUID collegeId);

    Optional<DiscussionThread> findByIdAndCollege_Id(UUID id, UUID collegeId);
}
