package com.hms.pharmacy.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;

@Entity
@Table(name = "medications")
public class Medication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(name = "medication_name")
    private String medicationName;

    @Column(name = "generic_name")
    private String genericName;

    @Column(name = "strength")
    private String strength;

    @Column(name = "stock_quantity")
    private Integer stockQuantity;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getMedicationName() { return medicationName; }
    public void setMedicationName(String medicationName) { this.medicationName = medicationName; }

    public String getGenericName() { return genericName; }
    public void setGenericName(String genericName) { this.genericName = genericName; }

    public String getStrength() { return strength; }
    public void setStrength(String strength) { this.strength = strength; }

    public Integer getStockQuantity() { return stockQuantity; }
    public void setStockQuantity(Integer stockQuantity) { this.stockQuantity = stockQuantity; }

    public Medication() {
    }

    public Medication(String medicationName, String genericName, String strength, Integer stockQuantity) {
        this.medicationName = medicationName;
        this.genericName = genericName;
        this.strength = strength;
        this.stockQuantity = stockQuantity;
    }
}
