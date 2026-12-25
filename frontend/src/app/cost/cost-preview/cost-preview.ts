import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, effect, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface CostBreakdown{
  subtotal : number;
  platformFee : number;
  total : number;
}

@Component({
  imports: [],
  selector: 'app-cost-preview',
  styleUrl: './cost-preview.css',
  templateUrl: './cost-preview.html',
})
export class CostPreview {
  private http = inject(HttpClient);

  agreedRate = input.required<number>();
  durationMinutes = input.required<number>();
  breakdown = signal<CostBreakdown | null>(null);
  errorMessage = signal<string | null>(null);

  constructor() {
    effect (() => {
      this.agreedRate();
      this.durationMinutes();
      this.breakdown.set(null);
    });
  }

  calculate(): void{
    this.http.post<CostBreakdown>(`${environment.costServiceUrl}/calculate-cost`, {
      agreedRate : this.agreedRate(),
      durationMinutes : this.durationMinutes(),
    }).subscribe({
      next: (result) => {
        this.breakdown.set(result);
      },
      error: (err : HttpErrorResponse) => this.errorMessage.set(err.error?.error?? "Could not calculate the cost.")
    })
  }

}
