package com.campusverse.volunteer.repository;

import com.campusverse.volunteer.domain.VolunteerApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VolunteerApplicationRepository extends JpaRepository<VolunteerApplication, UUID> {

    Optional<VolunteerApplication> findByOpportunity_IdAndVolunteer_Id(UUID opportunityId, UUID volunteerId);

    Optional<VolunteerApplication> findByIdAndOpportunity_Id(UUID id, UUID opportunityId);

    List<VolunteerApplication> findByOpportunity_IdOrderByAppliedAtAsc(UUID opportunityId);

    @Query("SELECT a FROM VolunteerApplication a " +
            "WHERE a.volunteer.id = :volunteerId AND a.opportunity.college.id = :collegeId " +
            "ORDER BY a.appliedAt DESC")
    List<VolunteerApplication> findMine(@Param("volunteerId") UUID volunteerId,
                                        @Param("collegeId") UUID collegeId);

    long countByOpportunity_Id(UUID opportunityId);

    long countByOpportunity_IdAndStatus(UUID opportunityId, VolunteerApplication.Status status);
}
