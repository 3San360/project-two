import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatComponent } from '../chat/chat.component';
import { UserListComponent } from '../user-list/user-list.component';

/**
 * Chat layout component that combines chat and user list
 * Provides responsive layout for the main chat interface
 */
@Component({
  selector: 'app-chat-layout',
  standalone: true,
  imports: [CommonModule, ChatComponent, UserListComponent],
  template: `
    <div class="chat-layout">
      <div class="chat-main">
        <app-chat></app-chat>
      </div>
      <div class="chat-sidebar">
        <app-user-list></app-user-list>
      </div>
    </div>
  `,
  styles: [`
    .chat-layout {
      display: flex;
      height: 100vh;
      background: #f5f5f5;
      gap: 20px;
      padding: 20px;
      box-sizing: border-box;
    }

    .chat-main {
      flex: 1;
      display: flex;
      min-width: 0;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }

    .chat-sidebar {
      width: 320px;
      flex-shrink: 0;
    }

    /* Responsive design */
    @media (max-width: 1024px) {
      .chat-sidebar {
        width: 280px;
      }
    }

    @media (max-width: 768px) {
      .chat-layout {
        flex-direction: column;
        padding: 10px;
        gap: 10px;
      }

      .chat-main {
        flex: 1;
        min-height: 0;
      }

      .chat-sidebar {
        width: 100%;
        order: -1;
      }
    }

    @media (max-width: 480px) {
      .chat-layout {
        padding: 0;
        gap: 0;
      }

      .chat-main {
        border-radius: 0;
      }
    }
  `]
})
export class ChatLayoutComponent {
}
