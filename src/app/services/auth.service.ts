import { Injectable, inject, signal } from '@angular/core';
import { Auth, User, authState, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, GoogleAuthProvider, signInWithPopup, updateProfile } from '@angular/fire/auth';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';

/**
 * Authentication service for handling user authentication with Firebase
 * Supports email/password and Google sign-in
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private auth = inject(Auth);
  private router = inject(Router);
  
  // Signal to track current user
  user$ = authState(this.auth);
  isAuthenticated$ = this.user$.pipe(map(user => !!user));
  
  // Current user signal
  currentUser = signal<User | null>(null);
  
  constructor() {
    // Update current user signal when auth state changes
    this.user$.subscribe(user => {
      this.currentUser.set(user);
    });
  }

  /**
   * Sign in with email and password
   * @param email User email
   * @param password User password
   * @returns Promise with user credential or error
   */
  async signInWithEmail(email: string, password: string) {
    try {
      const credential = await signInWithEmailAndPassword(this.auth, email, password);
      this.router.navigate(['/chat']);
      return { success: true, user: credential.user };
    } catch (error: any) {
      return { success: false, error: this.getErrorMessage(error.code) };
    }
  }

  /**
   * Sign up with email and password
   * @param email User email
   * @param password User password
   * @param displayName User display name
   * @returns Promise with user credential or error
   */
  async signUpWithEmail(email: string, password: string, displayName: string) {
    try {
      const credential = await createUserWithEmailAndPassword(this.auth, email, password);
      
      // Update user profile with display name
      await updateProfile(credential.user, { displayName });
      
      this.router.navigate(['/chat']);
      return { success: true, user: credential.user };
    } catch (error: any) {
      return { success: false, error: this.getErrorMessage(error.code) };
    }
  }

  /**
   * Sign in with Google
   * @returns Promise with user credential or error
   */
  async signInWithGoogle() {
    try {
      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(this.auth, provider);
      this.router.navigate(['/chat']);
      return { success: true, user: credential.user };
    } catch (error: any) {
      return { success: false, error: this.getErrorMessage(error.code) };
    }
  }

  /**
   * Sign out current user
   */
  async signOut() {
    try {
      await signOut(this.auth);
      this.router.navigate(['/login']);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: 'Failed to sign out' };
    }
  }

  /**
   * Get user-friendly error messages
   * @param errorCode Firebase error code
   * @returns User-friendly error message
   */
  private getErrorMessage(errorCode: string): string {
    switch (errorCode) {
      case 'auth/user-not-found':
        return 'No user found with this email address.';
      case 'auth/wrong-password':
        return 'Incorrect password.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists.';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters.';
      case 'auth/invalid-email':
        return 'Invalid email address.';
      case 'auth/popup-closed-by-user':
        return 'Sign-in popup was closed.';
      case 'auth/cancelled-popup-request':
        return 'Sign-in was cancelled.';
      default:
        return 'An error occurred. Please try again.';
    }
  }
}
