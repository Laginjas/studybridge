import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { environment } from '../../environments/environment';

export type BookingStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled';

export interface SessionBooking{
    _id : string;
    learnerId : {_id : string; fullName : string };
    tutorId : {_id : string; fullName : string };
    subjectId : { _id : string; name : string };
    slotId : string;
    agreedRate : number;
    status : BookingStatus;
    createdDate : string;
}

export interface BookingPayload {
    slotId : string;
    subjectId : string;
}

export interface ReviewPayload {
    rating : number;
    comment : string;
}

@Service()
export class BookingService {
    private http = inject(HttpClient);

    book(body : BookingPayload){
        return this.http.post(`${environment.apiBaseUrl}/bookings`, body);
    }

    getMine(){
        return this.http.get<{bookings : SessionBooking[]}>(`${environment.apiBaseUrl}/bookings/mine`);
    }

    cancel(id : string){
        return this.http.patch<{ booking : SessionBooking }>(`${environment.apiBaseUrl}/bookings/${id}/cancel`, {});
    }

    confirm(id :string){
        return this.http.patch<{ booking : SessionBooking }>(`${environment.apiBaseUrl}/bookings/${id}/confirm`, {});
    }

    complete(id :string){
        return this.http.patch<{ booking : SessionBooking }>(`${environment.apiBaseUrl}/bookings/${id}/complete`, {});
    }

    review(id : string, body : ReviewPayload){
        return this.http.post(`${environment.apiBaseUrl}/bookings/${id}/review`, body);
    }

    generateRecap(b : SessionBooking, note : string){
        return this.http.post<{ recap : string }>(`${environment.apiBaseUrl}/bookings/${b._id}/recap`, {notes : note});
    }

}
