import { Component, signal, effect } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-navigator-online',
  styleUrl: './navigator-online.css',
  templateUrl: './navigator-online.html',
})
export class NavigatorOnline {
  readonly online = signal(navigator.onLine);
  readonly lastFetchTime = signal(localStorage.getItem('lastFetchTime') ?? '');

  constructor() {
    window.addEventListener('online', () => this.online.set(true));
    window.addEventListener('offline', () => this.online.set(false));
  }
}
