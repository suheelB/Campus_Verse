package com.campusverse.task.repository;

import com.campusverse.task.domain.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TaskRepository extends JpaRepository<Task, UUID> {

    @Query("SELECT t FROM Task t WHERE t.college.id = :collegeId " +
            "AND (:status IS NULL OR t.status = :status) " +
            "ORDER BY CASE t.priority WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END, t.dueDate ASC")
    List<Task> searchCollege(@Param("collegeId") UUID collegeId,
                             @Param("status") Task.Status status);

    @Query("SELECT t FROM Task t WHERE t.college.id = :collegeId AND t.club.id = :clubId " +
            "AND (:status IS NULL OR t.status = :status) " +
            "ORDER BY CASE t.priority WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END, t.dueDate ASC")
    List<Task> searchClub(@Param("collegeId") UUID collegeId,
                          @Param("clubId") UUID clubId,
                          @Param("status") Task.Status status);

    @Query("SELECT t FROM Task t WHERE t.college.id = :collegeId AND t.assignedTo.id = :userId " +
            "AND (:status IS NULL OR t.status = :status) " +
            "ORDER BY CASE t.priority WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END, t.dueDate ASC")
    List<Task> findAssigned(@Param("collegeId") UUID collegeId,
                            @Param("userId") UUID userId,
                            @Param("status") Task.Status status);

    @Query("SELECT t FROM Task t WHERE t.assignedTo.id = :userId AND t.college.id = :collegeId " +
            "AND t.status = :status ORDER BY t.completedAt DESC")
    List<Task> findCompletedForUser(@Param("userId") UUID userId,
                                    @Param("collegeId") UUID collegeId,
                                    @Param("status") Task.Status status);

    Optional<Task> findByIdAndCollege_Id(UUID id, UUID collegeId);

    List<Task> findByIdInAndCollege_Id(java.util.Collection<UUID> ids, UUID collegeId);

    long countByCollege_IdAndStatus(UUID collegeId, Task.Status status);
}
