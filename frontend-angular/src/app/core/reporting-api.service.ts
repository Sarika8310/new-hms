import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DashboardSummary {
  totalPatients: number;
  activeDoctors: number;
  todayAppointments: number;
  todayRevenue: number;
  completedAppointments?: number;
  pendingAppointments?: number;
  cancelledAppointments?: number;
}

@Injectable({
  providedIn: 'root'
})
export class ReportingApiService {
  private apiUrl = 'http://localhost:8080/reporting';

  constructor(private http: HttpClient) { }

  getSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${this.apiUrl}/summary`);
  }

  getDepartmentLoad(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/departments/load`);
  }

  getAppointmentVolume(range: string = '30d'): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/appointments/volume?range=${range}`);
  }

  // Alias for getAppointmentVolume if component calls it with plural
  getAppointmentsVolume(range: string = '30d'): Observable<any> {
    return this.getAppointmentVolume(range);
  }

  getRevenueByDepartment(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/revenue?groupBy=department`);
  }

  // Alias for getRevenue
  getRevenue(): Observable<any> {
    return this.getRevenueByDepartment();
  }

  downloadDischargeSummaryPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/discharge-summary/${id}`, { responseType: 'blob' });
  }
}
