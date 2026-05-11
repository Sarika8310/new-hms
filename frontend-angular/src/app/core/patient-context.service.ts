import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface PatientContext {
  id: number;
  name: string;
  role: string;
}

@Injectable({ providedIn: 'root' })
export class PatientContextService {
  private activePatientSubject = new BehaviorSubject<PatientContext | null>(null);
  activePatient$ = this.activePatientSubject.asObservable();

  constructor() {
    const saved = sessionStorage.getItem('hms_active_patient');
    if (saved) {
      try {
        this.activePatientSubject.next(JSON.parse(saved));
      } catch (e) {
        sessionStorage.removeItem('hms_active_patient');
      }
    }
  }

  setPatient(patient: PatientContext | null): void {
    if (patient) {
      sessionStorage.setItem('hms_active_patient', JSON.stringify(patient));
    } else {
      sessionStorage.removeItem('hms_active_patient');
    }
    this.activePatientSubject.next(patient);
  }

  getActivePatient(): PatientContext | null {
    return this.activePatientSubject.value;
  }

  clear(): void {
    sessionStorage.removeItem('hms_active_patient');
    this.activePatientSubject.next(null);
  }
}
