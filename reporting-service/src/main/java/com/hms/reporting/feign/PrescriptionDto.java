package com.hms.reporting.feign;

import java.time.LocalDate;
import java.util.List;

public class PrescriptionDto {
    private Long id;
    private Long patientId;
    private Long doctorId;
    private List<PrescriptionItemDto> items;
    private LocalDate issuedDate;
    private String status;

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }
    public Long getDoctorId() { return doctorId; }
    public void setDoctorId(Long doctorId) { this.doctorId = doctorId; }
    public List<PrescriptionItemDto> getItems() { return items; }
    public void setItems(List<PrescriptionItemDto> items) { this.items = items; }
    public LocalDate getIssuedDate() { return issuedDate; }
    public void setIssuedDate(LocalDate issuedDate) { this.issuedDate = issuedDate; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
