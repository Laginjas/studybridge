import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { TutorService, TutorProfile, Subject } from '../tutor-service';
import { HttpParams } from '@angular/common/http';
import { Navigation } from '../../navigation/navigation';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
@Component({
  imports: [ReactiveFormsModule, Navigation, RouterLink, DecimalPipe],
  selector: 'app-tutor-search',
  styleUrl: './tutor-search.css',
  templateUrl: './tutor-search.html',
})
export class TutorSearch implements OnInit {
  private form = inject(FormBuilder);
  private tutorService = inject(TutorService);

  results = signal<TutorProfile[]>([]);
  subjects = signal<Subject[]>([]);

  errorMessage = signal<string | null>(null);

  filterForm = this.form.nonNullable.group({
    subject: [''],
    minPrice: [null as number | null],
    maxPrice: [null as number | null],
    minRating: [null as number | null],
    availableThisWeek: [false],
  });

  ngOnInit(): void {
    this.tutorService.getSubject().subscribe({
      next: (r) => this.subjects.set(r.subjects),
      error: () => this.errorMessage.set('Could not load subject list.'),
    });
    this.search();
  }

  search(): void {
    const formValue = this.filterForm.getRawValue();
    let params = new HttpParams();

    if (formValue.subject) params = params.set('subject', formValue.subject);
    if (formValue.minPrice !== null) params = params.set('minPrice', formValue.minPrice);
    if (formValue.maxPrice !== null) params = params.set('maxPrice', formValue.maxPrice);
    if (formValue.minRating !== null) params = params.set('minRating', formValue.minRating);
    if (formValue.availableThisWeek) params = params.set('availableThisWeek', 'true');

    this.errorMessage.set(null);
    this.tutorService.searchTutors(params).subscribe({
      next: (r) => {
        this.results.set(r.result);
        const ts = new Date().toLocaleString();
        localStorage.setItem('lastFetchTime', ts);
      },
      error: (err) => this.errorMessage.set(err.error?.error ?? 'Search failed. Please try again.'),
    });
  }

  clear(): void {
    this.filterForm.reset();
    this.search();
  }
}
