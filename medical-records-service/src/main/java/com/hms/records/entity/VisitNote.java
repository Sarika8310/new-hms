package com.hms.records.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

@Entity
@Table(name = "visit_notes")
public class VisitNote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Column(name = "patient_id")
    private Long patientId;

    @NotNull
    @Column(name = "doctor_id")
    private Long doctorId;

    @NotNull
    @Column(name = "visit_date")
    private LocalDate visitDate;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes; // Legacy field retained for transition

    @Column(name = "subjective", columnDefinition = "TEXT")
    private String subjective; // Patients description of symptoms

    @Column(name = "objective", columnDefinition = "TEXT")
    private String objective; // Clinicians observations and vitals

    @Column(name = "assessment", columnDefinition = "TEXT")
    private String assessment; // Diagnosis and clinical impression

    @Column(name = "plan", columnDefinition = "TEXT")
    private String plan; // Treatment plan and next steps

    @Column(name = "diagnosis_code")
    private String diagnosisCode;

    @Column(name = "chief_complaint")
    private String chiefComplaint;

    @Column(name = "diagnosis_description")
    private String diagnosisDescription;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }
    public Long getDoctorId() { return doctorId; }
    public void setDoctorId(Long doctorId) { this.doctorId = doctorId; }
    public LocalDate getVisitDate() { return visitDate; }
    public void setVisitDate(LocalDate visitDate) { this.visitDate = visitDate; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getSubjective() { return subjective; }
    public void setSubjective(String subjective) { this.subjective = subjective; }
    public String getObjective() { return objective; }
    public void setObjective(String objective) { this.objective = objective; }
    public String getAssessment() { return assessment; }
    public void setAssessment(String assessment) { this.assessment = assessment; }
    public String getPlan() { return plan; }
    public void setPlan(String plan) { this.plan = plan; }
    public String getDiagnosisCode() { return diagnosisCode; }
    public void setDiagnosisCode(String diagnosisCode) { this.diagnosisCode = diagnosisCode; }
    public String getChiefComplaint() { return chiefComplaint; }
    public void setChiefComplaint(String chiefComplaint) { this.chiefComplaint = chiefComplaint; }
    public String getDiagnosisDescription() { return diagnosisDescription; }
    public void setDiagnosisDescription(String diagnosisDescription) { this.diagnosisDescription = diagnosisDescription; }
}
