import { Component, inject,signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../auth/auth-service';
import { NavigatorOnline } from '../navigator-online/navigator-online';

@Component({
  imports: [RouterLink, RouterLinkActive, NavigatorOnline],
  selector: 'app-navigation',
  styleUrl: './navigation.css',
  templateUrl: './navigation.html',
})
export class Navigation {
  protected auth = inject(AuthService)
  private router = inject(Router);
  test = signal(navigator.onLine);

  onLogout(): void {
    this.auth.logout().subscribe({
      next: () => this.router.navigate(['/login']),
      error: () => this.router.navigate(['/login']),
    });
  }
}
