import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatService, OnlineUser } from '../../services/chat.service';

/**
 * User list component to display online users
 * Shows user avatars, names, and online status
 */
@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="user-list-container">
      <div class="user-list-header">
        <h3>Online Users</h3>
        <span class="user-count">{{ onlineUsers().length }}</span>
      </div>

      @if (onlineUsers().length === 0) {
        <div class="empty-list">
          <p>No users online</p>
        </div>
      } @else {
        <div class="users-grid">
          @for (user of onlineUsers(); track user.uid) {
            <div class="user-card">
              <div class="user-avatar-container">
                <img 
                  [src]="user.photoURL || '/assets/default-avatar.png'" 
                  [alt]="user.displayName"
                  class="user-avatar"
                  (error)="onImageError($event)"
                />
                <div class="online-indicator"></div>
              </div>
              <div class="user-info">
                <div class="user-name" [title]="user.displayName">
                  {{ user.displayName }}
                </div>
                <div class="user-email" [title]="user.email">
                  {{ user.email }}
                </div>
                <div class="last-seen">
                  {{ formatLastSeen(user.lastSeen) }}
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .user-list-container {
      background: white;
      border-radius: 12px;
      padding: 20px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      height: fit-content;
      min-width: 280px;
      max-height: 80vh;
      overflow-y: auto;
    }

    .user-list-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      padding-bottom: 12px;
      border-bottom: 2px solid #f0f0f0;
    }

    .user-list-header h3 {
      margin: 0;
      color: #333;
      font-size: 18px;
      font-weight: 600;
    }

    .user-count {
      background: #28a745;
      color: white;
      padding: 4px 8px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
    }

    .empty-list {
      text-align: center;
      color: #666;
      font-style: italic;
      padding: 40px 20px;
    }

    .users-grid {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .user-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      border: 1px solid #e1e5e9;
      border-radius: 8px;
      transition: all 0.2s;
      cursor: pointer;
    }

    .user-card:hover {
      background: #f8f9fa;
      border-color: #667eea;
      transform: translateY(-1px);
    }

    .user-avatar-container {
      position: relative;
      flex-shrink: 0;
    }

    .user-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid #e1e5e9;
    }

    .online-indicator {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 12px;
      height: 12px;
      background: #28a745;
      border: 2px solid white;
      border-radius: 50%;
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0% {
        box-shadow: 0 0 0 0 rgba(40, 167, 69, 0.4);
      }
      70% {
        box-shadow: 0 0 0 6px rgba(40, 167, 69, 0);
      }
      100% {
        box-shadow: 0 0 0 0 rgba(40, 167, 69, 0);
      }
    }

    .user-info {
      flex: 1;
      min-width: 0;
    }

    .user-name {
      font-weight: 600;
      color: #333;
      font-size: 14px;
      margin-bottom: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-email {
      color: #666;
      font-size: 12px;
      margin-bottom: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .last-seen {
      color: #28a745;
      font-size: 11px;
      font-weight: 500;
    }

    /* Responsive design */
    @media (max-width: 768px) {
      .user-list-container {
        min-width: auto;
        width: 100%;
        max-height: 300px;
        margin-bottom: 20px;
      }

      .users-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
        gap: 12px;
      }

      .user-card {
        flex-direction: column;
        text-align: center;
        padding: 16px 12px;
      }

      .user-info {
        width: 100%;
      }
    }

    @media (max-width: 480px) {
      .users-grid {
        grid-template-columns: 1fr;
      }
      
      .user-card {
        flex-direction: row;
        text-align: left;
      }
    }

    /* Custom scrollbar */
    .user-list-container::-webkit-scrollbar {
      width: 6px;
    }

    .user-list-container::-webkit-scrollbar-track {
      background: #f1f1f1;
      border-radius: 3px;
    }

    .user-list-container::-webkit-scrollbar-thumb {
      background: #ccc;
      border-radius: 3px;
    }

    .user-list-container::-webkit-scrollbar-thumb:hover {
      background: #999;
    }
  `]
})
export class UserListComponent implements OnInit, OnDestroy {
  private chatService = inject(ChatService);

  onlineUsers = signal<OnlineUser[]>([]);

  ngOnInit() {
    // Subscribe to online users
    this.chatService.onlineUsers$.subscribe(users => {
      this.onlineUsers.set(users);
    });
  }

  ngOnDestroy() {
    // Cleanup is handled by the chat service
  }

  /**
   * Format last seen timestamp
   */
  formatLastSeen(timestamp: any): string {
    if (!timestamp) return 'Just now';
    
    try {
      const lastSeen = timestamp.toDate();
      const now = new Date();
      const diffInMinutes = Math.floor((now.getTime() - lastSeen.getTime()) / (1000 * 60));

      if (diffInMinutes < 1) {
        return 'Just now';
      } else if (diffInMinutes < 60) {
        return `${diffInMinutes}m ago`;
      } else if (diffInMinutes < 1440) {
        const hours = Math.floor(diffInMinutes / 60);
        return `${hours}h ago`;
      } else {
        const days = Math.floor(diffInMinutes / 1440);
        return `${days}d ago`;
      }
    } catch (error) {
      return 'Just now';
    }
  }

  /**
   * Handle avatar image load errors
   */
  onImageError(event: any) {
    event.target.src = '/assets/default-avatar.png';
  }
}
