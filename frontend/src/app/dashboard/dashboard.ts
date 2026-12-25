import { Component, inject, OnInit, signal, computed, OnDestroy } from '@angular/core';
import { AuthService } from '../auth/auth-service';
import { Router } from '@angular/router';
import { DashboardService, Booking, Analytics } from './dashboard-service';
import { Observable, tap, of, timer, Subscription, switchMap, catchError, forkJoin } from 'rxjs';
import { Navigation } from '../navigation/navigation';
import { DecimalPipe, TitleCasePipe } from '@angular/common';

const STATUSES = ['requested', 'completed', 'confirmed', 'cancelled'];
const REFRESH_MS = 30_000;

@Component({
  imports: [Navigation, DecimalPipe, TitleCasePipe],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit, OnDestroy{
  protected auth = inject(AuthService);
  private router = inject(Router);
  private data = inject(DashboardService);

  private refresh?: Subscription;

  protected user = this.auth.currentUser;
  bookings = signal<Booking[]>([]);
  openSlots = signal(0)
  subjectCount = signal(0);
  analytics = signal<Analytics | null>(null);
  loaded = signal(false);
  loadFailed = signal(false);

  ngOnInit(): void {
    this.refresh = timer(0, REFRESH_MS)
      .pipe(
        switchMap(() => 
          this.load().pipe(
            tap(() => { this.loaded.set(true); this.loadFailed.set(false); }),
            catchError(() => { this.loadFailed.set(true); return of(null); }),
        ),
      ),
    )
    .subscribe();
  }

  ngOnDestroy() : void{
    this.refresh?.unsubscribe();
  }

  statusCount = computed(() => STATUSES.map((status) => ({
    status,
    count : this.bookings().filter((b) => b.status === status).length,
  })),
);

  private load(): Observable<unknown>{
    switch(this.auth.currentUser()?.role){
      case 'learner':
        return this.data.getMyBookings().pipe(
          tap((r) => this.bookings.set(r.bookings)),
      );
      case 'tutor':
        return forkJoin([this.data.getMyBookings(), this.data.getMySlots()])
          .pipe(tap(([b,s]) => {
            this.bookings.set(b.bookings);
            this.openSlots.set(s.slot.filter((x) => !x.isBooked).length);
          }),
        );
      case 'admin':
        return forkJoin([this.data.getSubjects(), this.data.getAnalytics().pipe(catchError( () => of(null))),
        ]).pipe(
          tap(([s,a]) => {
            this.subjectCount.set(s.subjects.length);
            this.analytics.set(a ? a.result : null);
          })
        )
      default:
        return of(null);
    }
  }

}
