import { Injectable, inject } from '@angular/core';
import { Firestore, collection, addDoc, query, orderBy, onSnapshot, Timestamp, where, limit } from '@angular/fire/firestore';
import { AuthService } from './auth.service';
import { Observable, BehaviorSubject } from 'rxjs';

/**
 * Interface for chat message structure
 */
export interface ChatMessage {
  id?: string;
  text: string;
  userId: string;
  userEmail: string;
  userDisplayName: string;
  userPhotoURL?: string;
  timestamp: Timestamp;
  createdAt?: Date;
}

/**
 * Interface for online user structure
 */
export interface OnlineUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  lastSeen: Timestamp;
  isOnline: boolean;
}

/**
 * Chat service for handling real-time messaging with Firestore
 */
@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);
  
  private messagesSubject = new BehaviorSubject<ChatMessage[]>([]);
  private onlineUsersSubject = new BehaviorSubject<OnlineUser[]>([]);
  
  messages$ = this.messagesSubject.asObservable();
  onlineUsers$ = this.onlineUsersSubject.asObservable();
  
  private unsubscribeMessages?: () => void;
  private unsubscribeUsers?: () => void;

  /**
   * Start listening to real-time chat messages
   */
  startListeningToMessages() {
    const messagesRef = collection(this.firestore, 'messages');
    const messagesQuery = query(
      messagesRef,
      orderBy('timestamp', 'asc'),
      limit(100) // Limit to last 100 messages for performance
    );

    this.unsubscribeMessages = onSnapshot(messagesQuery, (snapshot) => {
      const messages: ChatMessage[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data() as ChatMessage;
        messages.push({
          id: doc.id,
          ...data,
          createdAt: data.timestamp.toDate()
        });
      });
      this.messagesSubject.next(messages);
    });
  }

  /**
   * Start listening to online users
   */
  startListeningToOnlineUsers() {
    const usersRef = collection(this.firestore, 'onlineUsers');
    const usersQuery = query(
      usersRef,
      where('isOnline', '==', true),
      orderBy('lastSeen', 'desc')
    );

    this.unsubscribeUsers = onSnapshot(usersQuery, (snapshot) => {
      const users: OnlineUser[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data() as OnlineUser;
        users.push({
          uid: doc.id,
          ...data
        });
      });
      this.onlineUsersSubject.next(users);
    });
  }

  /**
   * Send a new message to the chat
   * @param text Message text content
   * @returns Promise indicating success or failure
   */
  async sendMessage(text: string) {
    const currentUser = this.authService.currentUser();
    
    if (!currentUser) {
      return { success: false, error: 'User not authenticated' };
    }

    // Validate and sanitize input
    const sanitizedText = this.sanitizeInput(text);
    if (!sanitizedText.trim()) {
      return { success: false, error: 'Message cannot be empty' };
    }

    if (sanitizedText.length > 1000) {
      return { success: false, error: 'Message too long (max 1000 characters)' };
    }

    try {
      const messagesRef = collection(this.firestore, 'messages');
      const messageData: Omit<ChatMessage, 'id' | 'createdAt'> = {
        text: sanitizedText,
        userId: currentUser.uid,
        userEmail: currentUser.email || '',
        userDisplayName: currentUser.displayName || 'Anonymous',
        userPhotoURL: currentUser.photoURL || undefined,
        timestamp: Timestamp.now()
      };

      await addDoc(messagesRef, messageData);
      return { success: true };
    } catch (error) {
      console.error('Error sending message:', error);
      return { success: false, error: 'Failed to send message' };
    }
  }

  /**
   * Update user's online status
   * @param isOnline Whether user is online
   */
  async updateUserStatus(isOnline: boolean) {
    const currentUser = this.authService.currentUser();
    
    if (!currentUser) return;

    try {
      const usersRef = collection(this.firestore, 'onlineUsers');
      const userData: OnlineUser = {
        uid: currentUser.uid,
        email: currentUser.email || '',
        displayName: currentUser.displayName || 'Anonymous',
        photoURL: currentUser.photoURL || undefined,
        lastSeen: Timestamp.now(),
        isOnline
      };

      await addDoc(usersRef, userData);
    } catch (error) {
      console.error('Error updating user status:', error);
    }
  }

  /**
   * Sanitize user input to prevent XSS attacks
   * @param input Raw user input
   * @returns Sanitized input
   */
  private sanitizeInput(input: string): string {
    return input
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;')
      .trim();
  }

  /**
   * Stop listening to real-time updates
   */
  stopListening() {
    if (this.unsubscribeMessages) {
      this.unsubscribeMessages();
    }
    if (this.unsubscribeUsers) {
      this.unsubscribeUsers();
    }
  }

  /**
   * Clean up when service is destroyed
   */
  ngOnDestroy() {
    this.stopListening();
  }
}
