import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface LabTest {
  id?: number;
  testName: string;
  description?: string;
  loincCode?: string;
  referenceRange?: string;
  unit?: string;
  price?: number;
}

export interface LabOrder {
  id?: number;
  patientId: number;
  doctorId: number;
  testId: number;
  status?: string;
  orderDate?: string;
}

export interface LabReport {
  id?: number;
  labOrderId: number;
  testId: number;
  patientId: number;
  result?: string;
  numericResult?: number;
  unit?: string;
  referenceRange?: string;
  isCritical?: boolean;
  status?: string;
  reportDate: string;
  verificationStatus?: string;
  verifiedBy?: string;
}

export interface LabReportArtifact {
  reportId: number;
  artifactUrl: string;
  generatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class LabApiService {
  constructor(private http: HttpClient) {}

  getTestsCatalog(): Observable<LabTest[]> {
    return this.http.get<LabTest[]>(`${environment.apiBaseUrl}/lab/tests`).pipe(
      catchError(() => of([]))
    );
  }

  placeOrder(payload: LabOrder): Observable<LabOrder> {
    return this.http.post<LabOrder>(`${environment.apiBaseUrl}/lab/orders`, payload);
  }

  getPatientResults(patientId: number): Observable<LabReport[]> {
    return this.http.get<LabReport[]>(`${environment.apiBaseUrl}/lab/reports/patient/${patientId}`).pipe(
      catchError(() => of([]))
    );
  }

  getPatientLabOrders(patientId: number): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiBaseUrl}/lab/orders/patient/${patientId}`).pipe(
      catchError(() => of([]))
    );
  }

  enterResults(orderId: number, results: any): Observable<LabReport> {
    return this.http.put<LabReport>(`${environment.apiBaseUrl}/labs/orders/${orderId}/results`, results);
  }

  verifyReport(reportId: number): Observable<any> {
    return this.http.put<any>(`${environment.apiBaseUrl}/lab-results/${reportId}/verify`, {});
  }

  getReportArtifact(orderId: number): Observable<LabReportArtifact> {
    return this.http.get<LabReportArtifact>(`${environment.apiBaseUrl}/labs/orders/${orderId}/artifact`).pipe(
      catchError(() => of({ reportId: 0, artifactUrl: '', generatedAt: '' } as LabReportArtifact))
    );
  }

  downloadLabReportPDF(orderId: number): Observable<any> {
    return this.http.get<any>(`${environment.apiBaseUrl}/labs/orders/${orderId}/pdf`);
  }

  getAllOrders(): Observable<LabOrder[]> {
    return this.http.get<LabOrder[]>(`${environment.apiBaseUrl}/lab/orders`).pipe(
      catchError(() => of([]))
    );
  }

  getAllReports(): Observable<LabReport[]> {
    return this.http.get<LabReport[]>(`${environment.apiBaseUrl}/lab/reports`).pipe(
      catchError(() => of([]))
    );
  }
}
