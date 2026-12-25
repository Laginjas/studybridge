import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

export interface Booking{
    _id : string;
    learnerId : { _id : string; fullName : string };
    tutorId : { _id : string; fullName : string };
    subjectId : { _id : string, name : string };
    status : 'requested' | 'completed' | 'cancelled' | 'confirmed';
    agreedRate : number;
    createdDate : string;
}

export interface Slot{
    _id : string;
    isBooked : boolean;
}

export interface Analytics {
    completionRate : number;
    cancellationRate : number;
    revenue : number;
}

@Service()
export class DashboardService {
    private http = inject(HttpClient);

    getMyBookings() {
        return this.http.
            get<{ bookings : Booking[]}>(`${environment.apiBaseUrl}/bookings/mine`);
    }
    getMySlots() {
        return this.http.get<{ slot: Slot[] }>(`${environment.apiBaseUrl}/slots/mine`);
    }
    getSubjects() {
        return this.http.get<{ subjects: unknown[]}>(`${environment.apiBaseUrl}/subjects`);
    }
    getAnalytics() {
        return this.http.get<{ result : Analytics }>(`${environment.apiBaseUrl}/admin/analytics`);
    }
}
