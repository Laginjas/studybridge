import { Component, inject, OnInit, signal, viewChild, ElementRef } from '@angular/core';
import { SlotService, Slot } from '../slot-service';
import { HttpErrorResponse } from '@angular/common/http';
import { Navigation } from '../../navigation/navigation';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  imports: [Navigation, DatePipe, ReactiveFormsModule, RouterLink],
  selector: 'app-tutor-slot',
  styleUrl: './tutor-slot.css',
  templateUrl: './tutor-slot.html',
})
export class TutorSlot implements OnInit{
  private slotService = inject(SlotService);
  private fb = inject(FormBuilder);
  private deleteDialog = viewChild.required<ElementRef<HTMLDialogElement>>('deleteDialog');

  slots = signal<Slot[]>([])
  selectedSlot = signal<Slot | null>(null);
  errorMessage = signal<string | null>(null);
  needsProfile = signal(false);

  form = this.fb.nonNullable.group({
    date: ['', Validators.required],
    startTime: ['', Validators.required],
    durationMinutes: [null as number | null, [Validators.required, Validators.min(30), Validators.max(180)]],
  });


  ngOnInit(): void {
    this.loadSlots();
  }

  loadSlots(): void{
    this.slotService.getMine().subscribe({
      next: (r) => {
        this.slots.set([...r.slot].sort((a,b) => a.date.localeCompare(b.date)))
      },
      error: (err : HttpErrorResponse) => 
        this.errorMessage.set(err.error?.error?? "Could not load slots."),
    });
  }

  askSlot(slot : Slot): void{
    this.errorMessage.set(null);
    this.selectedSlot.set(slot);
    this.deleteDialog().nativeElement.showModal()
  }

  deleteSlot(): void{
    const slot = this.selectedSlot();
    if (!slot) return;

    this.deleteDialog().nativeElement.close();

    this.slotService.removeSlot(slot._id).subscribe({
      next: () =>{
        this.loadSlots();
      },
      error: (err : HttpErrorResponse) => {
        this.errorMessage.set(err.error?.error?? "Could not delete slot.");
        this.loadSlots();
      },
    });
  }

  createSlot(): void{
    if (this.form.invalid){
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.errorMessage.set(null);

    this.slotService.createSlot({
      date : value.date,
      startTime : value.startTime,
      durationMinutes : value.durationMinutes as number,
    }).subscribe({
      next: () => {
        this.form.reset();
        this.loadSlots();
      },
      error: (err : HttpErrorResponse) =>{
        const message = err.error?.error?? "Could not create new slot.";
        this.errorMessage.set(message);
        this.needsProfile.set(err.status === 409 && message.includes('No tutor profile'));
      },
    });
  }


}
