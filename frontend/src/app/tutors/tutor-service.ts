import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { environment } from '../../environments/environment';

export interface Subject {
    _id : string;
    name : string;
    category : string;
    description : string;
}

export interface TutorProfile {
    _id : string;
    userId : { _id : string; fullName : string };
    bio : string;
    hourlyRate : number;
    subjects : string[];
    photoUrl : string;
    averageRating : number | null;
    reviewCount : number;
    reliabilityScore : number;
}

export interface OpenSlot {
  _id: string;
  date: string;
  startTime: string;
  durationMinutes: number;
}

export interface TutorReview {
  rating: number;
  comment: string;
  createdDate: string;
}

export interface TutorDetailRes{
    profile : {
        _id : string;
        userId : { _id : string; fullName : string }
        bio : string;
        hourlyRate : number;
        subjects : Subject[];
        photoUrl : string;
    };

    rating : { averageRating : number | null; reviewCount : number };
    availableSlots : OpenSlot[];
    reviews : TutorReview[]; 
}

export interface ProfilePayload{
    bio: string;
    hourlyRate: number;
    subjects: string[];
    photoUrl? : string;
}

@Service()
export class TutorService {
    private http = inject(HttpClient)
    
    getSubject() {
        return this.http.get<{ subjects : Subject[]}>(`${environment.apiBaseUrl}/subjects`);
    }

    searchTutors(params : HttpParams) {
        return this.http.get<{ result : TutorProfile[] }>(`${environment.apiBaseUrl}/tutors/search`, { params });
    }

    getTutor(userId : string){
        return this.http.get<TutorDetailRes>(`${environment.apiBaseUrl}/tutors/${userId}`);
    }

    createProfile(body : ProfilePayload){
        return this.http.post(`${environment.apiBaseUrl}/tutors/profile`, body);
    }

    updateProfile(body : ProfilePayload){
        return this.http.put(`${environment.apiBaseUrl}/tutors/profile`, body);
    }

    getPhotoUrl(file : File){
        const formData = new FormData();

        formData.append('photo', file);

        return this.http.post<{ url : string}>(`${environment.photoUrl}/upload`, formData);
    }

}