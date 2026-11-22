package com.campusverse.volunteer.repository;

import com.campusverse.volunteer.domain.VolunteerOpportunity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VolunteerOpportunityRepository extends JpaRepository<VolunteerOpportunity, UUID> {

    @Query("SELECT o FROM VolunteerOpportunity o " +
            "WHERE o.college.id = :collegeId " +
            "AND (:clubId IS NULL OR o.club.id = :clubId) " +
            "AND (:status IS NULL OR o.status = :status) " +
            "ORDER BY o.createdAt DESC")
    List<VolunteerOpportunity> search(@Param("collegeId") UUID collegeId,
                                      @Param("clubId") UUID clubId,
                                      @Param("status") VolunteerOpportunity.Status status);

    Optional<VolunteerOpportunity> findByIdAndCollege_Id(UUID id, UUID collegeId);
}
