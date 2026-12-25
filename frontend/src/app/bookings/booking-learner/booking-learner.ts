import { Component, inject, OnInit, signal, input } from '@angular/core';
import { BookingService, SessionBooking } from '../booking-service';
import { Navigation } from '../../navigation/navigation';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

type ReviewOutcome = { kind: 'submitted'; rating: number; comment: string } | 
  { kind: 'already'; message: string };


@Component({
  imports: [Navigation, DatePipe, ReactiveFormsModule],
  selector: 'app-booking-learner',
  styleUrl: './booking-learner.css',
  templateUrl: './booking-learner.html',
})
export class BookingLearner implements OnInit{
  private bookingService = inject(BookingService);
  private fb = inject(FormBuilder);

  ratings = [1,2,3,4,5]
  booked = input<string>();
  bookings = signal<SessionBooking[]>([]);
  errorMessage = signal<string | null>(null);
  reviewError = signal<string | null>(null);
  reviewing = signal<string | null>(null);
  outcomes = signal<Record<string, ReviewOutcome>>({});
  
  reviewForm = this.fb.nonNullable.group({
    rating: [null as number | null, [Validators.required, Validators.max(5), Validators.min(1)]],
    comment : ['', Validators.maxLength(500)],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.bookingService.getMine().subscribe({
      next : (r) => {
        this.bookings.set([...r.bookings].sort((a,b) => b.createdDate.localeCompare(a.createdDate)));
        const ts = new Date().toLocaleString();
        localStorage.setItem('lastFetchTime', ts);
      },
      error : (err) => {
        this.errorMessage.set(err.error?.error?? "Could not load bookings.")
      }
    })
  }

  cancel(booking : SessionBooking): void{
    this.errorMessage.set(null);
    this.bookingService.cancel(booking._id).subscribe({
      next: ()=> {
        this.load();
      },
      error: (err) => {
        this.errorMessage.set(err.error?.error?? "Could not cancel this booking.");
        this.load();
      },
    });
  }

  canCancel(b : SessionBooking): boolean{
    return b.status === 'requested' || b.status === 'confirmed';
  }
  
  canReview(b : SessionBooking): boolean {
    return b.status === 'completed';
  }

  openReview(b : SessionBooking): void{
    this.reviewForm.reset();
    this.reviewError.set(null);
    this.reviewing.set(b._id);
  }

  closeReview() : void{
    this.reviewing.set(null);
  }

  submitReview(b: SessionBooking) : void{
    if (this.reviewForm.invalid){
      this.reviewForm.markAllAsTouched();
      return;
    }

    const { rating , comment } = this.reviewForm.getRawValue();
    const body = {
      rating : Number(rating),
      comment : comment
    };
    this.reviewError.set(null);

    this.bookingService.review(b._id, body).subscribe({
      next: () => {
        this.setOutcome(b._id, {kind : 'submitted', rating : rating as number, comment});
        this.reviewing.set(null);
      },
      error: (err : HttpErrorResponse) => {
        const message = err.error?.error?? "Could not submit review.";
        if (err.status === 409){
          this.setOutcome(b._id, {kind : 'already', message});
          this.reviewing.set(null);
        } else {
          this.reviewError.set(message);
        }
      },
    });
  }

  private setOutcome(id: string, outcome: ReviewOutcome): void {
  this.outcomes.update((o) => ({ ...o, [id]: outcome }));
}


}
