import { Component, inject, signal, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { ChatService, ChatMessage } from '../../services/chat.service';

/**
 * Chat component for real-time messaging
 * Displays messages and provides interface for sending new messages
 */
@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="chat-container">
      <!-- Chat Header -->
      <div class="chat-header">
        <div class="header-left">
          <h1>Chat Room</h1>
          <span class="online-count">{{ onlineUsersCount() }} online</span>
        </div>
        <div class="header-right">
          <div class="user-info">
            <img 
              [src]="currentUser()?.photoURL || '/assets/default-avatar.png'" 
              [alt]="currentUser()?.displayName"
              class="user-avatar"
              (error)="onImageError($event)"
            />
            <span class="user-name">{{ currentUser()?.displayName }}</span>
          </div>
          <button (click)="onSignOut()" class="sign-out-btn">
            Sign Out
          </button>
        </div>
      </div>

      <!-- Messages Container -->
      <div class="messages-container" #messagesContainer>
        @if (messages().length === 0) {
          <div class="empty-chat">
            <p>No messages yet. Start the conversation!</p>
          </div>
        } @else {
          @for (message of messages(); track message.id) {
            <div class="message" [class.own-message]="message.userId === currentUser()?.uid">
              <div class="message-avatar">
                <img 
                  [src]="message.userPhotoURL || '/assets/default-avatar.png'" 
                  [alt]="message.userDisplayName"
                  (error)="onImageError($event)"
                />
              </div>
              <div class="message-content">
                <div class="message-header">
                  <span class="message-author">{{ message.userDisplayName }}</span>
                  <span class="message-time">{{ formatTime(message.createdAt) }}</span>
                </div>
                <div class="message-text" [innerHTML]="formatMessageText(message.text)"></div>
              </div>
            </div>
          }
        }
      </div>

      <!-- Message Input -->
      <div class="message-input-container">
        @if (errorMessage()) {
          <div class="input-error">
            {{ errorMessage() }}
          </div>
        }
        
        <form (ngSubmit)="onSendMessage()" class="message-form">
          <div class="input-group">
            <input
              type="text"
              [(ngModel)]="newMessage"
              name="newMessage"
              placeholder="Type your message..."
              class="message-input"
              [disabled]="isSending()"
              maxlength="1000"
              #messageInput
            />
            <button 
              type="submit" 
              class="send-btn"
              [disabled]="!newMessage.trim() || isSending()"
            >
              @if (isSending()) {
                <span class="loading-spinner"></span>
              } @else {
                <svg class="send-icon" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                </svg>
              }
            </button>
          </div>
          <div class="char-count">
            {{ newMessage.length }}/1000
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .chat-container {
      height: 100vh;
      display: flex;
      flex-direction: column;
      background: #f5f5f5;
    }

    .chat-header {
      background: white;
      padding: 16px 24px;
      border-bottom: 1px solid #e1e5e9;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .header-left h1 {
      margin: 0 0 4px 0;
      color: #333;
      font-size: 24px;
      font-weight: 700;
    }

    .online-count {
      color: #28a745;
      font-size: 14px;
      font-weight: 500;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .user-info {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .user-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid #e1e5e9;
    }

    .user-name {
      font-weight: 500;
      color: #333;
    }

    .sign-out-btn {
      background: #dc3545;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 0.2s;
    }

    .sign-out-btn:hover {
      background: #c82333;
    }

    .messages-container {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .empty-chat {
      text-align: center;
      color: #666;
      font-style: italic;
      margin-top: 40px;
    }

    .message {
      display: flex;
      gap: 12px;
      max-width: 70%;
    }

    .message.own-message {
      align-self: flex-end;
      flex-direction: row-reverse;
    }

    .message.own-message .message-content {
      background: #667eea;
      color: white;
    }

    .message.own-message .message-header {
      text-align: right;
    }

    .message-avatar img {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid #e1e5e9;
    }

    .message-content {
      background: white;
      border-radius: 12px;
      padding: 12px 16px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      flex: 1;
    }

    .message-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
      gap: 12px;
    }

    .message-author {
      font-weight: 600;
      font-size: 14px;
    }

    .message-time {
      font-size: 12px;
      opacity: 0.7;
      white-space: nowrap;
    }

    .message-text {
      font-size: 16px;
      line-height: 1.4;
      word-break: break-word;
    }

    .message-input-container {
      background: white;
      border-top: 1px solid #e1e5e9;
      padding: 16px 24px;
    }

    .input-error {
      background: #fee;
      border: 1px solid #fcc;
      color: #c33;
      padding: 8px 12px;
      border-radius: 6px;
      margin-bottom: 12px;
      font-size: 14px;
    }

    .message-form {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .input-group {
      display: flex;
      gap: 12px;
      align-items: flex-end;
    }

    .message-input {
      flex: 1;
      padding: 12px 16px;
      border: 2px solid #e1e5e9;
      border-radius: 25px;
      font-size: 16px;
      outline: none;
      transition: border-color 0.2s;
      resize: none;
    }

    .message-input:focus {
      border-color: #667eea;
    }

    .message-input:disabled {
      background-color: #f5f5f5;
      cursor: not-allowed;
    }

    .send-btn {
      width: 48px;
      height: 48px;
      background: #667eea;
      color: white;
      border: none;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
      flex-shrink: 0;
    }

    .send-btn:hover:not(:disabled) {
      background: #5a6fd8;
      transform: scale(1.05);
    }

    .send-btn:disabled {
      background: #ccc;
      cursor: not-allowed;
      transform: none;
    }

    .send-icon {
      width: 20px;
      height: 20px;
    }

    .loading-spinner {
      width: 16px;
      height: 16px;
      border: 2px solid transparent;
      border-top: 2px solid currentColor;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }

    .char-count {
      font-size: 12px;
      color: #666;
      text-align: right;
    }

    /* Responsive design */
    @media (max-width: 768px) {
      .chat-header {
        padding: 12px 16px;
        flex-wrap: wrap;
        gap: 12px;
      }

      .header-left h1 {
        font-size: 20px;
      }

      .user-name {
        display: none;
      }

      .message {
        max-width: 85%;
      }

      .messages-container {
        padding: 16px;
      }

      .message-input-container {
        padding: 12px 16px;
      }
    }

    @media (max-width: 480px) {
      .message {
        max-width: 95%;
      }
      
      .message-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
      }
      
      .message.own-message .message-header {
        align-items: flex-end;
      }
    }
  `]
})
export class ChatComponent implements OnInit, OnDestroy, AfterViewChecked {
  private authService = inject(AuthService);
  private chatService = inject(ChatService);

  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  @ViewChild('messageInput') messageInput!: ElementRef;

  // State
  currentUser = this.authService.currentUser;
  messages = signal<ChatMessage[]>([]);
  onlineUsersCount = signal(0);
  newMessage = '';
  isSending = signal(false);
  errorMessage = signal('');
  
  private shouldScrollToBottom = true;

  ngOnInit() {
    // Start listening to messages and users
    this.chatService.startListeningToMessages();
    this.chatService.startListeningToOnlineUsers();

    // Subscribe to messages
    this.chatService.messages$.subscribe(messages => {
      this.messages.set(messages);
      this.shouldScrollToBottom = true;
    });

    // Subscribe to online users
    this.chatService.onlineUsers$.subscribe(users => {
      this.onlineUsersCount.set(users.length);
    });

    // Update user status to online
    this.chatService.updateUserStatus(true);
  }

  ngAfterViewChecked() {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy() {
    // Update user status to offline
    this.chatService.updateUserStatus(false);
    this.chatService.stopListening();
  }

  /**
   * Send a new message
   */
  async onSendMessage() {
    if (!this.newMessage.trim() || this.isSending()) {
      return;
    }

    const messageText = this.newMessage.trim();
    this.newMessage = '';
    this.errorMessage.set('');
    this.isSending.set(true);

    const result = await this.chatService.sendMessage(messageText);
    
    if (!result.success) {
      this.errorMessage.set(result.error || 'Failed to send message');
      this.newMessage = messageText; // Restore message on error
    }

    this.isSending.set(false);
    
    // Focus back to input
    if (this.messageInput) {
      this.messageInput.nativeElement.focus();
    }
  }

  /**
   * Sign out user
   */
  async onSignOut() {
    await this.authService.signOut();
  }

  /**
   * Format message time for display
   */
  formatTime(date: Date | undefined): string {
    if (!date) return '';
    
    const now = new Date();
    const messageDate = new Date(date);
    const diffInHours = (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      // Show time if message is from today
      return messageDate.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else {
      // Show date if message is older
      return messageDate.toLocaleDateString([], { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  }

  /**
   * Format message text to handle line breaks and basic formatting
   */
  formatMessageText(text: string): string {
    return text
      .replace(/\n/g, '<br>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>');
  }

  /**
   * Handle avatar image load errors
   */
  onImageError(event: any) {
    event.target.src = '/assets/default-avatar.png';
  }

  /**
   * Scroll messages container to bottom
   */
  private scrollToBottom() {
    if (this.messagesContainer) {
      const container = this.messagesContainer.nativeElement;
      container.scrollTop = container.scrollHeight;
    }
  }
}
