import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Subscription, interval } from 'rxjs';
import { AllergyRecord, MedicalRecordsApiService, ProblemRecord, VisitNote, VitalRecord } from '../medical-records/medical-records-api.service';
import { PatientProfileService } from '../patient/patient-profile.service';
import { PatientContextService } from '../../core/patient-context.service';
import { AuthService } from '../../core/auth.service';
import { PharmacyApiService, Prescription, PrescriptionItem, Medication } from '../pharmacy/pharmacy-api.service';
import { LabApiService, LabOrder, LabTest, LabReport } from '../lab/lab-api.service';
import { ToastService } from '../../core/toast.service';
import { AutocompleteComponent } from '../../shared/components/autocomplete/autocomplete.component';
import { DataTableComponent, ColumnConfig } from '../../shared/components/data-table/data-table.component';
import { DatePickerComponent } from '../../shared/components/date-picker/date-picker.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { MRNDisplayComponent } from '../../shared/components/mrn-display/mrn-display.component';

declare var Chart: any;

type RecordsTab = 'history' | 'note' | 'vitals' | 'allergies' | 'problems' | 'pharmacy' | 'lab';

@Component({
  selector: 'app-medical-records',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, AutocompleteComponent, DataTableComponent, DatePickerComponent, StatusBadgeComponent, MRNDisplayComponent],
  template: `
    <div class="container clinical-bg">
      <!-- ALLERGY ALERT BANNER (CRITICAL STEP 5) -->
      <div class="allergy-critical-alert" *ngIf="allergies.length > 0">
         <i class="ph ph-warning-octagon-fill"></i>
         <div class="alert-msg">
            <strong>CLINICAL ALERT: KNOWN ALLERGIES</strong>
            <span>{{ allergySummary }}</span>
         </div>
      </div>

          <div class="emr-header">
            <div class="header-left">
              <h2 class="page-title">{{ auth.getRole() === 'DOCTOR' ? 'Clinical Session' : 'Medical Profile' }}</h2>
              <p class="page-subtitle">{{ activePatient?.name }} - {{ auth.getRole() === 'DOCTOR' ? 'Provider' : 'Patient' }}: {{ auth.getUsername() }}</p>
            </div>
            <div class="header-right" *ngIf="auth.getRole() === 'DOCTOR'">
              <div class="session-timer"><i class="ph ph-timer"></i> {{ sessionTime }}</div>
            </div>
          </div>



      <div class="emr-shell" *ngIf="activePatient">
        <aside class="emr-sidebar">
              <button [class.active]="activeTab === 'history'" (click)="onTabChange('history')">
                <i class="ph ph-clock-clockwise"></i> Clinical Timeline
              </button>
              <button *ngIf="auth.getRole() === 'DOCTOR'" [class.active]="activeTab === 'note'" (click)="onTabChange('note')">
                <i class="ph ph-note-pencil"></i> SOAP Note
              </button>
              <button [class.active]="activeTab === 'allergies'" (click)="onTabChange('allergies')">
                <i class="ph ph-warning-octagon"></i> Allergies
              </button>
              <button [class.active]="activeTab === 'pharmacy'" (click)="onTabChange('pharmacy')">
                <i class="ph ph-first-aid-kit"></i> {{ auth.getRole() === 'DOCTOR' ? 'E-Prescribe' : 'Prescriptions' }}
              </button>
              <button [class.active]="activeTab === 'lab'" (click)="onTabChange('lab')">
                <i class="ph ph-flask"></i> {{ auth.getRole() === 'DOCTOR' ? 'Lab Orders' : 'Lab Results' }}
              </button>
            </aside>

        <main class="emr-main">
          <!-- 1. History Tab -->
          <div *ngIf="activeTab === 'history'" class="tab-pane">
            <div class="pane-header">
              <h3>Clinical Timeline</h3>
              <button class="ph-btn sm" (click)="loadRecords()">Refresh</button>
            </div>
            <div class="clinical-timeline-table card">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <!-- Visits -->
                  <tr *ngFor="let v of visits">
                    <td>{{ v.visitDate }}</td>
                    <td><span class="tl-badge visit">Visit</span></td>
                    <td>{{ v.assessment ? (v.assessment | slice:0:60) + '...' : '—' }}</td>
                    <td><span class="tl-badge completed">Completed</span></td>
                  </tr>
                  
                  <!-- Prescriptions -->
                  <tr *ngFor="let p of prescriptions">
                    <td>{{ p.issuedDate }}</td>
                    <td><span class="tl-badge rx">Prescription</span></td>
                    <td>{{ p.items[0]?.medicationName }} – {{ p.items[0]?.dose }} {{ p.items[0]?.frequency }}</td>
                    <td><span class="tl-badge active">Active</span></td>
                  </tr>
                  
                  <!-- Lab Reports -->
                  <tr *ngFor="let r of labReports">
                    <td>{{ r.orderDate || r.reportDate }}</td>
                    <td><span class="tl-badge lab">Lab Report</span></td>
                    <td>{{ r.testName || getTestName(r.testId) }} - {{ r.status }}</td>
                    <td><span class="tl-badge" [ngClass]="r.status === 'COMPLETED' ? 'completed' : 'pending'">{{ r.status }}</span></td>
                  </tr>
                  
                  <tr *ngIf="visits.length === 0 && prescriptions.length === 0 && labReports.length === 0">
                    <td colspan="4" class="text-center">No clinical records found.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>


          <!-- SOAP Note Tab -->
          <div *ngIf="activeTab === 'note'" class="tab-pane">
            <div class="pane-header">
              <h3>Structured SOAP Progress Note</h3>
              <span class="badge neutral">New Clinical Entry</span>
            </div>
            <form [formGroup]="visitForm" (ngSubmit)="createVisit()" class="soap-grid">
              <div class="soap-meta">
                <div class="form-group">
                  <label>Primary Diagnosis (ICD-10 Search)</label>
                  <app-autocomplete [suggestions]="icdSuggestions" placeholder="Ex: Fever (R50.9)" (onQuery)="searchIcd($event)" (onSelect)="selectIcd($event)"></app-autocomplete>
                </div>
              </div>
              <div class="soap-sections">
                <div class="form-group"><label>Subjective (S)</label><textarea formControlName="subjective" placeholder="Patient reports..." rows="3"></textarea></div>
                <div class="form-group"><label>Objective (O)</label><textarea formControlName="objective" placeholder="Exam findings, vitals..." rows="3"></textarea></div>
                <div class="form-group"><label>Assessment (A)</label><textarea formControlName="assessment" placeholder="Diagnosis reasoning..." rows="3"></textarea></div>
                <div class="form-group"><label>Plan (P)</label><textarea formControlName="plan" placeholder="Treatment, prescriptions, labs..." rows="3"></textarea></div>
              </div>
              <div class="form-footer">
                <button type="submit" class="ph-btn primary xl" [disabled]="visitForm.invalid || savingVisit">Sign & Submit Note</button>
              </div>
            </form>
          </div>

          <!-- Allergies Tab -->
          <div *ngIf="activeTab === 'allergies'" class="tab-pane">
            <div class="pane-header"><h3>Active Allergies</h3></div>
            <div class="split-layout">
              <div class="entry-box card" *ngIf="auth.getRole() === 'DOCTOR'">
                <h4>Log Allergen</h4>
                <form [formGroup]="allergyForm" (ngSubmit)="addAllergy()" class="stack-form">
                  <input type="text" formControlName="allergen" placeholder="Substance" />
                  <input type="text" formControlName="reaction" placeholder="Reaction" />
                  <select formControlName="severity"><option value="MILD">MILD</option><option value="MODERATE">MODERATE</option><option value="SEVERE">SEVERE</option></select>
                  <button type="submit" class="ph-btn primary">Add Record</button>
                </form>
              </div>
              <div class="list-box">
                <app-data-table [data]="allergies" [columns]="allergyColumns"></app-data-table>
              </div>
            </div>
          </div>
          <!-- 5. Pharmacy Tab -->
          <div *ngIf="activeTab === 'pharmacy'" class="tab-pane">
            <div class="pane-header">
              <h3>{{ auth.getRole() === 'DOCTOR' ? 'Prescription Pad' : 'Your Prescriptions' }}</h3>
              <button class="ph-btn sm" (click)="loadPrescriptions()"><i class="ph ph-arrows-clockwise"></i> Refresh</button>
            </div>
            <div *ngIf="prescriptions.length === 0" class="empty-history">No prescriptions found.</div>
            <div class="rx-card" *ngFor="let p of prescriptions">
              <div class="rx-header">
                <div class="rx-meta">
                  <span class="rx-id">Rx #{{ p.id }}</span>
                  <span class="rx-date"><i class="ph ph-calendar"></i> {{ p.issuedDate }}</span>
                </div>
                <div class="rx-actions">
                  <span class="badge" [class.success]="p.status === 'ACTIVE' || p.status === 'ISSUED'" [class.neutral]="p.status !== 'ACTIVE' && p.status !== 'ISSUED'">{{ p.status || 'ACTIVE' }}</span>
                  <button class="ph-btn sm secondary" (click)="downloadPrescriptionPDF(p)"><i class="ph ph-file-pdf"></i> PDF</button>
                </div>
              </div>
              <div class="rx-items">
                <div class="rx-item" *ngFor="let item of p.items">
                  <strong class="rx-drug">{{ item.medicationName }}</strong>
                  <span class="rx-dose">{{ item.dose }}</span>
                  <span class="rx-freq">{{ item.frequency }}</span>
                  <span class="rx-dur" *ngIf="item.duration">{{ item.duration }}</span>
                </div>
                <div *ngIf="!p.items || p.items.length === 0" class="rx-empty">No items on this prescription.</div>
              </div>
            </div>
          </div>

          <!-- 6. Lab Tab -->
          <div *ngIf="activeTab === 'lab'" class="tab-pane">
            <div class="pane-header">
              <h3>{{ auth.getRole() === 'DOCTOR' ? 'Lab Orders' : 'Your Lab Results' }}</h3>
              <button class="ph-btn sm" (click)="loadLabReports()"><i class="ph ph-arrows-clockwise"></i> Refresh</button>
            </div>
            <div *ngIf="labReports.length === 0" class="empty-history">No lab results found.</div>
            <div class="rx-card" *ngFor="let r of labReports">
              <div class="rx-header">
                <div class="rx-meta">
                  <span class="rx-id">Order #{{ r.id }}</span>
                  <span class="rx-date"><i class="ph ph-calendar"></i> {{ r.orderDate || r.reportDate }}</span>
                </div>
                <div class="rx-actions">
                  <span class="badge" [class.success]="r.status === 'COMPLETED'" [class.warning]="r.status === 'PENDING'" [class.neutral]="r.status !== 'COMPLETED' && r.status !== 'PENDING'">{{ r.status }}</span>
                  <button class="ph-btn sm secondary" *ngIf="r.status === 'COMPLETED'" (click)="downloadLabReportPDF(r)"><i class="ph ph-file-pdf"></i> PDF</button>
                </div>
              </div>
              <div class="lab-result-body">
                <div class="lab-test-name">{{ r.testName || getTestName(r.testId) }}</div>
                <div class="lab-result-chip" *ngIf="r.result">
                  <i class="ph ph-check-circle"></i> {{ r.result }}
                </div>
                <div *ngIf="!r.result" class="lab-pending-msg">Results pending</div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .clinical-bg { padding: 2rem; background: #F8FAFC; min-height: 100vh; }
    .allergy-critical-alert { background: #EF4444; color: #fff; padding: 1rem 2rem; border-radius: 12px; margin-bottom: 2rem; display: flex; align-items: center; gap: 1rem; animation: slideInDown 0.5s; }
    .allergy-critical-alert i { font-size: 2rem; }
    .alert-msg strong { display: block; font-size: 0.8rem; letter-spacing: 0.1em; }
    .alert-msg span { font-weight: 700; font-size: 1.1rem; }

    .emr-header { display: flex; justify-content: space-between; margin-bottom: 2rem; }
    .page-title { font-size: 1.8rem; color: #1E293B; font-weight: 800; }
    .page-subtitle { color: #64748B; font-size: 0.95rem; }

    .vitals-quick-bar { display: flex; gap: 3rem; padding: 1.5rem 2.5rem; margin-bottom: 2rem; background: #fff; align-items: center; }
    .v-item { display: flex; flex-direction: column; }
    .v-item label { font-size: 0.7rem; text-transform: uppercase; font-weight: 800; color: #64748B; }
    .v-item strong { font-size: 1.5rem; color: #1E293B; font-family: 'Syne', sans-serif; }
    .v-item span { font-size: 0.75rem; color: #64748B; font-weight: 700; }
    .v-item-action { margin-left: auto; }

    .session-timer { background: #E2E8F0; padding: 0.5rem 1.25rem; border-radius: 99px; font-weight: 800; font-size: 0.85rem; color: #1E293B; display: flex; align-items: center; gap: 0.5rem; }

    .emr-shell { display: grid; grid-template-columns: 260px 1fr; gap: 2.5rem; }
    .emr-sidebar { display: grid; gap: 0.5rem; height: fit-content; }
    .emr-sidebar button { background: transparent; border: none; padding: 1rem 1.5rem; border-radius: 14px; text-align: left; font-weight: 700; color: #475569; display: flex; align-items: center; gap: 1rem; cursor: pointer; transition: 0.2s; }
    .emr-sidebar button.active { background: #6366f1; color: #fff; box-shadow: 0 10px 15px -3px rgba(99, 102, 241, 0.3); }

    .tab-pane { background: #fff; border: 1px solid #E2E8F0; border-radius: 24px; padding: 2.5rem; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); }

    .clinical-timeline-table { padding: 0; overflow: hidden; margin-top: 1rem; }
    .clinical-timeline-table table { width: 100%; border-collapse: collapse; }
    .clinical-timeline-table th { background: #F8FAFC; text-align: left; padding: 1rem; font-size: 0.75rem; text-transform: uppercase; color: #64748B; border-bottom: 1px solid #E2E8F0; }
    .clinical-timeline-table td { padding: 1rem; border-bottom: 1px solid #E2E8F0; font-size: 0.85rem; color: #1E293B; }
    .clinical-timeline-table tr:hover { background: #F8FAFC; }
    .text-center { text-align: center; }

    .vitals-layout { display: grid; grid-template-columns: 320px 1fr; gap: 2.5rem; }
    .vitals-layout.full-width { grid-template-columns: 1fr; }
    .chart-container { height: 300px; margin-top: 1.5rem; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }

    .stack-form input, .stack-form select, textarea { width: 100%; border: 1px solid #E2E8F0; padding: 0.85rem; border-radius: 12px; background: #F8FAFC; font-weight: 600; margin-bottom: 0.5rem; }
    .soap-sections { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin-top: 1.5rem; }
    
    .ph-btn { padding: 0.75rem 1.5rem; border-radius: 12px; font-weight: 700; border: none; cursor: pointer; display: flex; align-items: center; gap: 0.5rem; }
    .ph-btn.primary { background: #6366f1; color: #fff; }
    .ph-btn.secondary { background: #F1F5F9; color: #475569; }
    .ph-btn.xl { width: 100%; justify-content: center; padding: 1.25rem; font-size: 1.1rem; }

    .ph-badge { padding: 0.2rem 0.6rem; font-size: 0.75rem; font-weight: 600; border-radius: 12px; }
    .badge.neutral { background: #F1F5F9; color: #475569; }
    .badge.success { background: #10B981; color: white; }
    .badge.warning { background: #F59E0B; color: white; }
    .badge.blue { background: #3B82F6; color: white; }
    .badge.green { background: #10B981; color: white; }
    .badge.orange { background: #F97316; color: white; }

    /* Pharmacy & Lab Workspace Styles */
    .mt-1 { margin-top: 1rem; }
    .mt-2 { margin-top: 2rem; }
    .item-header { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 50px; gap: 1rem; padding: 1rem; background: #F1F5F9; font-weight: 800; font-size: 0.75rem; text-transform: uppercase; color: #64748B; border-radius: 12px 12px 0 0; }
    .presc-item { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 50px; gap: 1rem; align-items: center; padding: 1rem; border-bottom: 1px solid #F1F5F9; }
    .presc-item input { padding: 0.5rem; border-radius: 8px; border: 1px solid #E2E8F0; font-size: 0.85rem; font-weight: 600; width: 100%; }
    .btn-icon.delete { color: #EF4444; background: transparent; border: none; cursor: pointer; font-size: 1.2rem; }
    .empty-presc { padding: 3rem; text-align: center; color: #94A3B8; font-weight: 600; }
    
    .test-catalog-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem; margin-top: 1.5rem; }
    .test-card-simple { display: flex; align-items: center; gap: 1.25rem; padding: 1.5rem; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 20px; cursor: pointer; transition: 0.2s; }
    .test-card-simple:hover { border-color: #6366f1; background: #fff; box-shadow: 0 10px 15px -3px rgba(99, 102, 241, 0.1); transform: translateY(-3px); }
    .test-icon { font-size: 2rem; color: #6366f1; }
    .test-info { display: flex; flex-direction: column; }
    .test-info strong { font-size: 1rem; color: #1E293B; }
    .test-info span { font-size: 0.75rem; color: #64748B; font-weight: 700; }

    /* Timeline type badges - Neutral Style */
    .tl-badge { display: inline-block; padding: 0.15rem 0.55rem; border-radius: 6px; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.02em; text-transform: uppercase; background: #F1F5F9; color: #475569; border: 1px solid #E2E8F0; }

    @keyframes slideInDown { from { transform: translateY(-50PX); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    
    /* RX Cards - Prescriptions & Lab Results */
    .rx-card { background: #fff; border: 1px solid #E2E8F0; border-radius: 16px; padding: 1.5rem; margin-bottom: 1rem; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
    .rx-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-bottom: 1rem; border-bottom: 1px solid #F1F5F9; }
    .rx-meta { display: flex; flex-direction: column; gap: 0.25rem; }
    .rx-id { font-size: 0.7rem; font-weight: 800; color: #94A3B8; text-transform: uppercase; letter-spacing: 0.05em; }
    .rx-date { font-size: 0.85rem; font-weight: 700; color: #475569; display: flex; align-items: center; gap: 0.35rem; }
    .rx-actions { display: flex; align-items: center; gap: 0.75rem; }
    .rx-items { display: grid; gap: 0.5rem; }
    .rx-item { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 1rem; align-items: center; padding: 0.5rem; background: #F8FAFC; border-radius: 8px; }
    .rx-drug { font-size: 0.9rem; color: #1E293B; }
    .rx-dose, .rx-freq { font-size: 0.8rem; color: #64748B; }
    .rx-dur { font-size: 0.8rem; color: #6366f1; font-weight: 600; }
    .rx-empty { font-size: 0.85rem; color: #94A3B8; font-style: italic; padding: 0.5rem; }
    .lab-result-body { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
    .lab-test-name { font-size: 1rem; font-weight: 700; color: #1E293B; flex: 1; }
    .lab-result-chip { background: rgba(16,185,129,0.1); color: #059669; border: 1px solid rgba(16,185,129,0.2); border-radius: 99px; padding: 0.25rem 0.75rem; font-weight: 700; font-size: 0.85rem; display: flex; align-items: center; gap: 0.35rem; }
    .lab-pending-msg { color: #94A3B8; font-style: italic; font-size: 0.85rem; }

    .prescription-history, .lab-history { margin-top: 2rem; }
    .history-list { padding: 1rem; }
    .history-item { 
      padding: 1.5rem; 
      border-bottom: 1px solid #E2E8F0; 
      margin-bottom: 1rem; 
      border-radius: 12px; 
      background: #F8FAFC; 
    }
    .history-item:last-child { border-bottom: none; margin-bottom: 0; }
    .history-header { 
      display: flex; 
      justify-content: space-between; 
      align-items: center; 
      margin-bottom: 1rem; 
    }
    .history-header .date { 
      font-weight: 700; 
      color: #1E293B; 
      font-size: 0.9rem; 
    }
    .history-content { 
      display: flex; 
      flex-direction: column; 
      gap: 0.5rem; 
    }
    .med-info { 
      display: flex; 
      flex-direction: column; 
      gap: 0.25rem; 
    }
    .med-info strong { 
      color: #1E293B; 
      font-size: 1rem; 
    }
    .dosage { 
      color: #64748B; 
      font-size: 0.85rem; 
      font-weight: 600; 
    }
    .route-info, .verification-status { 
      color: #64748B; 
      font-size: 0.85rem; 
      font-weight: 600; 
    }
    .instructions { 
      color: #1E293B; 
      font-size: 0.85rem; 
      font-style: italic; 
      padding: 0.5rem; 
      background: #fff; 
      border-radius: 8px; 
      border-left: 3px solid #6366f1; 
    }
    .test-info { 
      display: flex; 
      flex-direction: column; 
      gap: 0.25rem; 
    }
    .test-info strong { 
      color: #1E293B; 
      font-size: 1rem; 
    }
    .test-details { 
      color: #64748B; 
      font-size: 0.85rem; 
      font-weight: 600; 
    }
    .result-info { 
      color: #1E293B; 
      font-size: 0.85rem; 
      font-weight: 700; 
      padding: 0.5rem; 
      background: #fff; 
      border-radius: 8px; 
      border-left: 3px solid #10B981; 
    }
    .empty-history { 
      text-align: center; 
      padding: 3rem; 
      color: #64748B; 
      font-weight: 600; 
      font-style: italic; 
    }
  `]
})
export class MedicalRecordsComponent implements OnInit, OnDestroy {
  @ViewChild('vitalsChart') vitalsChartCanvas!: ElementRef;

  activeTab: RecordsTab = 'history';
  activePatient: any | null = null;
  visits: VisitNote[] = [];
  vitals: VitalRecord[] = [];
  latestVitals: VitalRecord | null = null;
  allergies: AllergyRecord[] = [];
  problems: ProblemRecord[] = [];
  icdSuggestions: string[] = [];
  successMessage = '';
  savingVisit = false;
  sessionTime = '00:00';
  private sub = new Subscription();
  private chart: any;
  
  // Pharmacy/Lab Props
  medSuggestions: string[] = [];
  currentPrescItems: PrescriptionItem[] = [];
  labCatalog: LabTest[] = [];
  prescriptions: Prescription[] = [];
  labReports: LabReport[] = [];

  readonly visitColumns: ColumnConfig[] = [
    { key: 'visitDate', label: 'Date' },
    { key: 'diagnosisCode', label: 'ICD-10' },
    { key: 'assessment', label: 'Findings' }
  ];

  readonly allergyColumns: ColumnConfig[] = [
    { key: 'allergen', label: 'Allergen' },
    { key: 'severity', label: 'Severity', cellTemplate: 'badge' }
  ];

  readonly visitForm = this.fb.nonNullable.group({
    diagnosisCode: ['', Validators.required],
    subjective: ['', Validators.required],
    objective: ['', Validators.required],
    assessment: ['', Validators.required],
    plan: ['', Validators.required]
  });

  readonly vitalForm = this.fb.nonNullable.group({
    bloodPressure: ['120/80'],
    heartRate: [72],
    temperature: [98.6],
    spo2: [98]
  });

  readonly allergyForm = this.fb.nonNullable.group({
    allergen: ['', Validators.required],
    reaction: [''],
    severity: ['MILD']
  });

  constructor(
    private fb: FormBuilder, 
    private medicalApi: MedicalRecordsApiService, 
    private pharmacyApi: PharmacyApiService,
    private labApi: LabApiService,
    private toast: ToastService,
    private patientApi: PatientProfileService,
    private contextService: PatientContextService, 
    public auth: AuthService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.sub.add(this.route.queryParams.subscribe(params => {
      if (params['tab']) {
        this.activeTab = params['tab'] as RecordsTab;
      }
    }));

    const role = this.auth.getRole()?.toUpperCase();
    if (role === 'PATIENT') {
       const userId = Number(this.auth.getUserId());
       if (userId) {
          this.patientApi.getByUserId(userId).subscribe(profile => {
             if (profile) {
                this.contextService.setPatient({ 
                   id: profile.id!, 
                   name: (profile.firstName ?? '') + ' ' + (profile.lastName ?? ''), 
                   role: 'PATIENT' 
                });
             }
          });
       }
    }

    this.loadLabCatalog();
    this.sub.add(this.contextService.activePatient$.subscribe(p => {
      this.activePatient = p;
      if (p) this.loadRecords();
    }));
    this.sub.add(interval(1000).subscribe(n => {
       const mins = Math.floor(n / 60);
       const secs = n % 60;
       this.sessionTime = `${mins}:${secs < 10 ? '0'+secs : secs}`;
    }));
  }

  ngOnDestroy(): void { this.sub.unsubscribe(); if (this.chart) this.chart.destroy(); }

  loadRecords(): void {
    if (!this.activePatient) return;
    const pId = Number(this.activePatient.id);
    this.medicalApi.getVisits(pId).subscribe(items => this.visits = items);
    this.medicalApi.getAllergies(pId).subscribe(items => this.allergies = items);
    this.medicalApi.getProblems(pId).subscribe(items => this.problems = items);
    this.medicalApi.getVitals(pId).subscribe(items => {
       this.vitals = items.sort((a,b) => new Date(a.readingDate!).getTime() - new Date(b.readingDate!).getTime());
       this.latestVitals = items[items.length - 1] || null;
       if (this.activeTab === 'vitals') this.renderChart();
    });
    
    // Load prescriptions and lab orders
    this.loadPrescriptions();
    this.loadLabReports();
  }

  loadPrescriptions(): void {
    if (!this.activePatient) return;
    const pId = Number(this.activePatient.id);
    this.pharmacyApi.getPatientPrescriptions(pId).subscribe({
      next: (items: any[]) => { this.prescriptions = items; },
      error: (e) => console.error('Prescriptions fetch error:', e)
    });
  }

  loadLabReports(): void {
    if (!this.activePatient) return;
    const pId = Number(this.activePatient.id);
    // Fetch lab ORDERS (which contain results) — admin dashboard confirmed data is here
    this.labApi.getPatientLabOrders(pId).subscribe({
      next: (items: any[]) => { this.labReports = items; },
      error: () => {
        // Fallback to lab reports endpoint
        this.labApi.getPatientResults(pId).subscribe((items: any[]) => this.labReports = items);
      }
    });
  }

  get allergySummary(): string {
     return this.allergies.map(a => `${a.allergen} (${a.severity})`).join(', ');
  }

  logVitals(): void {
     if (!this.activePatient) return;
     this.medicalApi.addVital(Number(this.activePatient.id), {
        patientId: Number(this.activePatient.id),
        ...this.vitalForm.getRawValue(),
        readingDate: new Date().toISOString().slice(0, 10)
     } as VitalRecord).subscribe(() => {
        this.loadRecords();
        this.vitalForm.reset({ bloodPressure: '120/80', heartRate: 72, temperature: 98.6, spo2: 98 });
     });
  }

  downloadSummary(visitId: number): void {
    this.medicalApi.downloadVisitPdf(visitId).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.style.display = 'none';
        link.href = url;
        link.download = `visit_summary_${visitId}.pdf`;
        document.body.appendChild(link);
        link.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(link);
      },
      error: (err) => {
        console.error('Visit PDF download failed', err);
        this.toast.error('Download Failed', 'Could not generate visit summary PDF.');
      }
    });
  }

  renderChart(): void {
     if (!this.vitalsChartCanvas || this.vitals.length === 0) return;
     if (this.chart) this.chart.destroy();
     const ctx = this.vitalsChartCanvas.nativeElement.getContext('2d');
     this.chart = new Chart(ctx, {
        type: 'line',
        data: {
           labels: this.vitals.map(v => v.readingDate),
           datasets: [{
              label: 'Heart Rate (bpm)',
              data: this.vitals.map(v => v.heartRate),
              borderColor: '#6366f1',
              tension: 0.4,
              fill: true,
              backgroundColor: 'rgba(99, 102, 241, 0.1)'
           }]
        },
        options: { responsive: true, maintainAspectRatio: false }
     });
  }

  searchIcd(q: string) { 
    if (q.length < 2) {
      this.icdSuggestions = [];
      return;
    }
    this.medicalApi.searchIcdLocal(q).subscribe(s => this.icdSuggestions = s); 
  }
  selectIcd(c: string) { this.visitForm.patchValue({ diagnosisCode: c }); }
  
  createVisit(): void {
    if (!this.activePatient || this.visitForm.invalid) return;
    this.savingVisit = true;
    this.medicalApi.createVisit({
      patientId: Number(this.activePatient.id),
      doctorId: Number(this.auth.getUserId()) || 1,
      visitDate: new Date().toISOString().slice(0,10),
      ...this.visitForm.getRawValue()
    }).subscribe(() => {
      this.savingVisit = false;
      this.visitForm.reset();
      this.loadRecords();
      this.toastSuccess('Session Signed');
    });
  }

  private toastSuccess(m: string) { this.successMessage = m; this.toast.success('Clinical Entry', m); }

  getTestName(testId: number): string {
    const test = this.labCatalog.find(t => t.id === testId);
    return test ? test.testName : `Test ID: ${testId}`;
  }
  
  // Tab change detection to ensure data loads
  onTabChange(tab: RecordsTab): void {
    this.activeTab = tab;
    if (tab === 'pharmacy') {
      this.loadPrescriptions();
    } else if (tab === 'lab') {
      this.loadLabReports();
    }
  }

  // Direct loading methods
  
  
  // Pharmacy Logic
  searchMeds(q: string) { 
    if (q.length < 2) {
      this.medSuggestions = [];
      return;
    }
      this.pharmacyApi.searchMedications(q).subscribe((ms: any[]) => this.medSuggestions = ms.map((m: any) => m.medicationName));
  }
  addMedToPrescription(name: string) {
     this.currentPrescItems.push({ medicationName: name, dose: '500mg', frequency: '1-0-1', duration: '5 Days' });
  }
  issuePrescription() {
     if (!this.activePatient || this.currentPrescItems.length === 0) return;
     const payload: Prescription = {
        patientId: Number(this.activePatient.id),
        doctorId: Number(this.auth.getUserId()) || 1,
        items: this.currentPrescItems,
        status: 'ACTIVE'
     };
     this.pharmacyApi.issuePrescription(payload).subscribe(() => {
        this.toast.success('e-Prescription', 'Order signed and routed to pharmacy queue.');
        this.currentPrescItems = [];
        this.activeTab = 'history';
     });
  }

  // Lab Logic
  loadLabCatalog() { this.labApi.getTestsCatalog().subscribe((c: any[]) => this.labCatalog = c); }
  placeLabOrder(test: LabTest) {
     if (!this.activePatient) return;
     const payload: LabOrder = {
        patientId: Number(this.activePatient.id),
        doctorId: Number(this.auth.getUserId()) || 1,
        testId: test.id!,
        status: 'ORDERED'
     };
     this.labApi.placeOrder(payload).subscribe(() => {
        this.toast.success('Lab Order', `${test.testName} requisition created successfully.`);
     });
  }

  addAllergy(): void {
    if (!this.activePatient || this.allergyForm.invalid) return;
    const payload: AllergyRecord = {
      patientId: Number(this.activePatient.id),
      ...this.allergyForm.getRawValue(),
      status: 'ACTIVE',
      notedDate: new Date().toISOString()
    };
    this.medicalApi.addAllergy(Number(this.activePatient.id), payload).subscribe(() => {
      this.toastSuccess('Allergy logged successfully');
      this.allergyForm.reset({ severity: 'MILD' });
      this.medicalApi.getAllergies(Number(this.activePatient.id)).subscribe(items => this.allergies = items);
    });
  }

  downloadLabReportPDF(order: any): void {
    const reportDate = order.reportDate || new Date().toLocaleDateString();
    const patientName = this.activePatient?.name || 'Patient';
    const doctorName = order.doctorName || 'Authorized Physician';
    const testName = this.getTestName(order.testId);

    const reportHtml = `
      <html>
        <head>
          <title>Laboratory Report - #${order.id}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap');
            body { font-family: 'Inter', sans-serif; padding: 40px; color: #1E293B; line-height: 1.6; background: #f8fafc; }
            .card { background: white; border: 1px solid #e2e8f0; padding: 50px; border-radius: 16px; max-width: 850px; margin: 0 auto; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); position: relative; overflow: hidden; }
            .card::before { content: ''; position: absolute; top: 0; left: 0; width: 100%; height: 8px; background: linear-gradient(90deg, #1A3C6E, #10b981); }
            .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 2px solid #f1f5f9; }
            .hospital-info h1 { margin: 0; font-size: 28px; font-weight: 800; color: #1A3C6E; letter-spacing: -0.025em; }
            .hospital-info p { margin: 4px 0; font-size: 13px; color: #64748B; font-weight: 500; }
            .report-meta { text-align: right; }
            .report-id { font-size: 14px; font-weight: 700; color: #1A3C6E; background: #f1f5f9; padding: 4px 12px; border-radius: 6px; }
            .report-date { font-size: 13px; color: #64748B; margin-top: 8px; }
            .patient-box { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; background: #f8fafc; padding: 20px; border-radius: 12px; margin-bottom: 30px; border: 1px solid #f1f5f9; }
            .info-item label { display: block; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #94a3b8; letter-spacing: 0.05em; margin-bottom: 4px; }
            .info-item span { font-size: 15px; font-weight: 600; color: #334155; }
            table { width: 100%; border-collapse: collapse; margin: 30px 0; }
            th { text-align: left; padding: 12px 15px; background: #f1f5f9; color: #475569; font-size: 12px; font-weight: 700; text-transform: uppercase; }
            td { padding: 16px 15px; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
            .res-value { font-size: 16px; font-weight: 800; color: #1A3C6E; }
            .status-final { color: #10b981; font-weight: 700; font-size: 12px; display: flex; align-items: center; gap: 6px; }
            .status-final::before { content: '●'; font-size: 14px; }
            .footer { margin-top: 60px; display: flex; justify-content: space-between; align-items: flex-end; }
            .signature { border-top: 2px solid #e2e8f0; width: 200px; padding-top: 8px; font-size: 13px; font-weight: 700; color: #475569; text-align: right; position: relative; }
            .official-stamp { position: absolute; top: -50px; right: 20px; width: 80px; height: 80px; border: 3px double #ef4444; border-radius: 50%; display: flex; align-items: center; justify-content: center; transform: rotate(-15deg); opacity: 0.7; color: #ef4444; font-weight: 900; font-size: 10px; text-transform: uppercase; text-align: center; line-height: 1; pointer-events: none; }
            .official-stamp span { border-top: 1px solid #ef4444; border-bottom: 1px solid #ef4444; padding: 2px 0; }
            .disclaimer { font-size: 10px; color: #94a3b8; margin-top: 40px; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 20px; }
            @media print { .no-print { display: none; } body { background: white; padding: 0; } .card { border: none; box-shadow: none; padding: 20px; } }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <div class="hospital-info"><h1>HMS CORE SERVICES</h1><p>NABL ACCREDITED DIAGNOSTIC CENTER</p></div>
              <div class="report-meta"><div class="report-id">REF: #LAB-${order.id}</div><div class="report-date">Generated: ${reportDate}</div></div>
            </div>
            <div class="patient-box">
              <div class="info-item"><label>Patient Name</label><span>${patientName}</span></div>
              <div class="info-item"><label>Referring Physician</label><span>${doctorName}</span></div>
              <div class="info-item"><label>Report Status</label><span class="status-final">FINAL / AUTHORIZED</span></div>
            </div>
            <table>
              <thead><tr><th>Investigation</th><th>Clinical Result</th><th>Reference Range</th></tr></thead>
              <tbody>
                <tr>
                  <td><strong>${testName}</strong><br><small>Method: Automated Flow Cytometry</small></td>
                  <td><div class="res-value">${order.result || 'Normal'}</div></td>
                  <td><div class="res-ref">${order.referenceRange || 'N/A'}</div></td>
                </tr>
              </tbody>
            </table>
            <div class="footer">
              <div style="flex: 1;"><div style="font-size: 11px; color: #94a3b8; font-style: italic;">End of Report</div></div>
              <div>
                <div style="font-size: 11px; color: #94a3b8; margin-bottom: 40px; text-align: right;">Clinically Validated by</div>
                <div class="signature"><div class="official-stamp"><div>HMS LABS<br><span>CERTIFIED</span><br>2026</div></div>Authorized Pathologist</div>
              </div>
            </div>
            <div class="disclaimer">This is a computer-generated authorized clinical report. © 2026 HMS Health Systems</div>
            <button class="no-print" onclick="window.print()" style="margin-top:40px; width: 100%; padding:14px; background:#1A3C6E; color:white; border:none; border-radius:8px; cursor:pointer; font-weight: 700; font-size: 15px;">Print Official Authorized Report</button>
          </div>
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    if (win) {
      win.document.write(reportHtml);
      win.document.close();
    } else {
      this.toast.error('Pop-up Blocked', 'Please allow pop-ups for this site to view the lab report.');
    }
  }

  downloadPrescriptionPDF(p: any): void {
    const issueDate = p.issuedDate || new Date().toLocaleDateString();
    const patientName = this.activePatient?.name || 'Patient';
    const doctorName = p.doctorName || 'Dr. Smith';
    const items = p.items || [];

    const prescHtml = `
      <html>
        <head>
          <title>Clinical Prescription - #${p.id}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap');
            body { font-family: 'Inter', sans-serif; padding: 40px; color: #1E293B; line-height: 1.5; }
            .card { border: 2px solid #6366f1; padding: 40px; border-radius: 12px; max-width: 800px; margin: 0 auto; position: relative; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #F1F5F9; padding-bottom: 20px; margin-bottom: 20px; }
            .logo { font-size: 24px; font-weight: 800; color: #6366f1; }
            .rx { font-size: 40px; color: #6366f1; margin: 20px 0; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th { text-align: left; padding: 10px; background: #F8FAFC; border-bottom: 2px solid #E2E8F0; }
            td { padding: 12px 10px; border-bottom: 1px solid #F1F5F9; }
            .footer { margin-top: 50px; font-size: 12px; color: #64748B; text-align: center; }
            @media print { .no-print { display: none; } }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <div class="logo">HMS CLINICAL OS</div>
              <div>ID: #RX-${p.id}<br>Date: ${issueDate}</div>
            </div>
            <div><strong>Patient:</strong> ${patientName}</div>
            <div><strong>Physician:</strong> ${doctorName}</div>
            <div class="rx">℞</div>
            <table>
              <thead><tr><th>Medication</th><th>Dose</th><th>Frequency</th><th>Duration</th></tr></thead>
              <tbody>
                ${items.map((i: any) => `
                  <tr>
                    <td><strong>${i.medicationName}</strong><br><small>${i.instructions || ''}</small></td>
                    <td>${i.dose}</td>
                    <td>${i.frequency}</td>
                    <td>${i.duration}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <div class="footer">This document is a live clinical export generated from HMS Core Services.</div>
            <button class="no-print" onclick="window.print()" style="margin-top:20px; padding:10px 20px; background:#6366f1; color:white; border:none; border-radius:6px; cursor:pointer;">Print Official Copy</button>
          </div>
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    if (win) {
      win.document.write(prescHtml);
      win.document.close();
    } else {
      this.toast.error('Pop-up Blocked', 'Please allow pop-ups for this site to view the prescription.');
    }
  }
}
