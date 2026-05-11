import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface Medication {
  id?: number;
  medicationName: string;
  genericName?: string;
  strength?: string;
  stockQuantity?: number;
}

export interface PrescriptionItem {
  id?: number;
  medicationName: string;
  dose: string;
  frequency: string;
  duration: string;
  route?: string;
  instructions?: string;
}

export interface Prescription {
  id?: number;
  patientId: number;
  doctorId: number;
  items: PrescriptionItem[];
  issuedDate?: string;
  status?: string;
  note?: string;
}

@Injectable({ providedIn: 'root' })
export class PharmacyApiService {
  constructor(private http: HttpClient) {}

  searchMedications(search = ''): Observable<Medication[]> {
    return this.http.get<Medication[]>(`${environment.apiBaseUrl}/medications?search=${encodeURIComponent(search)}`).pipe(
      catchError(() => of([]))
    );
  }

  issuePrescription(payload: Prescription): Observable<Prescription> {
    return this.http.post<Prescription>(`${environment.apiBaseUrl}/prescriptions`, payload);
  }

  getPatientPrescriptions(patientId: number): Observable<Prescription[]> {
    return this.http.get<Prescription[]>(`${environment.apiBaseUrl}/prescriptions/patient/${patientId}`).pipe(
      catchError(() => of([]))
    );
  }

  getAllPrescriptions(): Observable<Prescription[]> {
    return this.http.get<Prescription[]>(`${environment.apiBaseUrl}/prescriptions`).pipe(
      catchError(() => of([]))
    );
  }

  downloadPrescriptionPDF(prescriptionId: number): Observable<Blob> {
    return this.http.get(`${environment.apiBaseUrl}/reporting/prescriptions/${prescriptionId}/pdf`, {
      responseType: 'blob'
    });
  }
}
