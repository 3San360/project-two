import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * Main application component
 * Provides router outlet for navigation between components
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <router-outlet />
  `,
  styles: [`
    :host {
      display: block;
      height: 100vh;
    }
  `]
})
export class App {
  title = 'Angular Firebase Chat';
}
