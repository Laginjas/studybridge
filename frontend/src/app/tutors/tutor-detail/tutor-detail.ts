import { Component, inject, input, OnInit, signal, computed, effect } from '@angular/core';
import { TutorService, TutorDetailRes, Subject, OpenSlot } from '../tutor-service';
import { Navigation } from '../../navigation/navigation';
import { RouterLink, Router } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { BookingService } from '../../bookings/booking-service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../auth/auth-service';
import { SocketService } from '../../socket/socket-service';
import { CostPreview } from '../../cost/cost-preview/cost-preview';

@Component({
  imports: [Navigation, RouterLink, DatePipe, DecimalPipe, ReactiveFormsModule, CostPreview],
  selector: 'app-tutor-detail',
  styleUrl: './tutor-detail.css',
  templateUrl: './tutor-detail.html',
})
export class TutorDetail implements OnInit{
  private tutors = inject(TutorService)
  private bookings = inject(BookingService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private auth = inject(AuthService);
  private socketService = inject(SocketService);

  userId = input.required<string>();
  detail = signal<TutorDetailRes | null>(null);
  errorMessage = signal<string | null>(null);
  bookingError = signal<string | null>(null);
  isLearner = computed(() => this.auth.currentUser()?.role === 'learner');
  subjects = signal<Subject[]>([]);

  bookingForm = this.fb.nonNullable.group({
    slotId : ['', Validators.required],
    subjectName : ['', Validators.required],
  })

  constructor() {
    effect(() => {
      const booked = this.socketService.SlotBooked();
      if(!booked || booked.tutorId !== this.userId()) return;

      this.detail.update((d) => 
        d? {...d, availableSlots: d.availableSlots.filter((s)=> s._id !== booked.slotId) } : d, );

      if (this.bookingForm.controls.slotId.value === booked.slotId){
        this.bookingForm.controls.slotId.reset();
        this.bookingError.set("Someone just booked that slot. Please pick another time.")
      }
    });

    effect(() => {
      const freed = this.socketService.SlotFreed();
      if (!freed || freed.tutorId !== this.userId()) return;
      this.loadTutor();
    })

  }

  ngOnInit(): void {
    this.tutors.getSubject().subscribe({
      next: (r) => this.subjects.set(r.subjects),
      error: () => this.bookingError.set('Could not load subject catalogue.'),
    });
    this.loadTutor();
  }

  loadTutor(): void{
    this.tutors.getTutor(this.userId()).subscribe({
      next: (d) => {
        this.detail.set(d);
      },
      error : (err) => this.errorMessage.set(err.error?.error?? "Could not load this tutor." )
    });
  }

  bookSlot(): void{
    if (this.bookingForm.invalid){
      this.bookingForm.markAllAsTouched();
      return;
    }
    const { slotId, subjectName } = this.bookingForm.getRawValue();

    const subject = this.subjects().find((c) => c.name === subjectName );
    if(!subject){
      this.bookingError.set("Could not match subject. Please reload the page.");
      return;
    }

    const body = { slotId, subjectId : subject._id};
    this.bookingError.set(null);

    this.bookings.book(body).subscribe({
      next: () => this.router.navigate(['/my-bookings'], {queryParams : {booked : 'true'}}),
      error : (err : HttpErrorResponse) => {
        if (err.status === 409){
          this.bookingError.set('Someone just booked that slot. Please pick another time.');
          this.bookingForm.controls.slotId.reset();
          this.loadTutor();
        } else {
          this.bookingError.set(err.error?.error?? "Could not book this slot.");
        }
      },
    });
  }

  selectedSlot(d : TutorDetailRes): OpenSlot | undefined{
    return d.availableSlots.find((s) => s._id === this.bookingForm.controls.slotId.value);
  }

}
