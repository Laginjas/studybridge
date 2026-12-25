import { Component, inject, OnInit, signal } from '@angular/core';
import { BookingService, SessionBooking } from '../booking-service';
import { Navigation } from '../../navigation/navigation';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { finalize } from 'rxjs';

@Component({
  imports: [Navigation, DatePipe, TitleCasePipe],
  selector: 'app-booking-tutor',
  styleUrl: './booking-tutor.css',
  templateUrl: './booking-tutor.html',
})
export class BookingTutor implements OnInit{
  private bookingService = inject(BookingService);

  bookings = signal<SessionBooking[]>([]);
  errorMessage = signal<string | null>(null);
  openNotes = signal(false);
  selectedBooking = signal<SessionBooking | null>(null);
  noteError = signal<string | null>(null);
  loading = signal(false);
  recap = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load() : void{
    this.bookingService.getMine().subscribe({
      next: ((r) => this.bookings.set(r.bookings)),
      error: (err) => this.errorMessage.set(err.error?.error?? 'Could not load sessions.'),
    });
  }

  canConfirm(b : SessionBooking): boolean{
    return b.status === 'requested';
  }
  confirm(b : SessionBooking) : void{
    this.errorMessage.set(null);
    this.bookingService.confirm(b._id).subscribe({
      next: () => this.load(),
      error : (err) => {
        this.errorMessage.set(err.error?.error?? 'Could not confirm this session.');
        this.load();
      },
    });
  }

  canComplete(b: SessionBooking): boolean{
    return b.status === 'confirmed';
  }

  complete(b : SessionBooking) : void{
    this.errorMessage.set(null);
    this.bookingService.complete(b._id).subscribe({
      next: () => this.load(),
      error : (err) => {
        this.errorMessage.set(err.error?.error?? 'Could not complete this session.');
        this.load();
      },
    });
  }

  canCancel(b: SessionBooking): boolean{
    return b.status === 'requested' || b.status === 'confirmed';
  }

  cancel(b : SessionBooking) : void{
    this.errorMessage.set(null);
    this.bookingService.cancel(b._id).subscribe({
      next: () => this.load(),
      error : (err) => {
        this.errorMessage.set(err.error?.error?? 'Could not cancel this session.');
        this.load();
      },
    });
  }

  generateRecap(b : SessionBooking){
    this.openNotes.set(true);
    this.selectedBooking.set(b);
  }

  submitRecap(b : SessionBooking, note : string){
    if (!note.trim()){
      this.noteError.set("Invalid note.")
      return;
    }

    this.noteError.set(null);
    this.loading.set(true);
    this.recap.set(null);

    this.bookingService.generateRecap(b, note).pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next : (res) => this.recap.set(res.recap),
        error: (err) => this.noteError.set(err.error?.error?? "Something went wrong."),
      });
  }





}
