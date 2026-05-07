package com.hms.notification.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "notification_preferences")
public class NotificationPreference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "email_appointment_confirmation")
    private boolean emailAppointmentConfirmation = true;

    @Column(name = "sms_reminder_24h")
    private boolean smsReminder24h = true;

    @Column(name = "push_lab_results")
    private boolean pushLabResults = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public boolean isEmailAppointmentConfirmation() { return emailAppointmentConfirmation; }
    public void setEmailAppointmentConfirmation(boolean emailAppointmentConfirmation) { this.emailAppointmentConfirmation = emailAppointmentConfirmation; }

    public boolean isSmsReminder24h() { return smsReminder24h; }
    public void setSmsReminder24h(boolean smsReminder24h) { this.smsReminder24h = smsReminder24h; }

    public boolean isPushLabResults() { return pushLabResults; }
    public void setPushLabResults(boolean pushLabResults) { this.pushLabResults = pushLabResults; }

    @Column(name = "email_lab_results")
    private boolean emailLabResults = true;
    public boolean isEmailLabResults() { return emailLabResults; }
    public void setEmailLabResults(boolean val) { this.emailLabResults = val; }

    @Column(name = "email_invoices")
    private boolean emailInvoices = true;
    public boolean isEmailInvoices() { return emailInvoices; }
    public void setEmailInvoices(boolean val) { this.emailInvoices = val; }

    @Column(name = "sms_reminder_1h")
    private boolean smsReminder1h = true;
    public boolean isSmsReminder1h() { return smsReminder1h; }
    public void setSmsReminder1h(boolean val) { this.smsReminder1h = val; }
}
