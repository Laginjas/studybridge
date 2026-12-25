import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

export interface Slot{
    _id : string;
    tutorName : string;
    date : string;
    startTime : string;
    durationMinutes : number;
    isBooked : boolean;
    createdDate : string;
}

export interface SlotPayload{
    date : string;
    startTime : string;
    durationMinutes : number;
}

@Service()
export class SlotService {
    private http = inject(HttpClient);

    getMine(){
        return this.http.get<{slot : Slot[]}>(`${environment.apiBaseUrl}/slots/mine`);
    }

    createSlot(body : SlotPayload){
        return this.http.post(`${environment.apiBaseUrl}/slots`, body);
    }

    removeSlot(slotId : string){
        return this.http.delete(`${environment.apiBaseUrl}/slots/${slotId}`);
    }
}
