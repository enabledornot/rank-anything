import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { HttpClient } from '@angular/common/http';

interface ModifyUserResponse {
  success: boolean
}

@Component({
  imports: [RouterLink],
  selector: 'app-navbar',
  styleUrl: './navbar.scss',
  templateUrl: './navbar.html',
})
export class Navbar {
  readonly auth = inject(AuthService);
  private http = inject(HttpClient);

  showEditor = signal<boolean>(false);
  username = signal<string | null>(null);
  error = signal<string | null>(null);
  usernameInvalid = computed(() => /\s/.test(this.username() ?? ''));


  openEditor() {
    this.username.set(this.auth.user()?.username ?? null);
    this.showEditor.set(true);
    this.error.set(null);
  }

  updateUsername(value: string) {
    this.username.set(value);
    this.error.set(null);
  }

  closeEditor() {
    this.showEditor.set(false);
  }

  saveEditor() {
    if (this.usernameInvalid()) return;

    this.http.patch<ModifyUserResponse>('/api/auth/me', { username: this.username() })
      .subscribe({
        next: () => {
          this.showEditor.set(false);
          this.auth.refresh();
        },
        error: (e) => {
          this.error.set(e.error?.error ?? 'Could not save username')
        }
      });
  }
  logout() {
    this.http.post('/api/auth/logout', {}).subscribe({
      next: () => {
        this.auth.refresh();
        this.showEditor.set(false);
      }
    })
  }
}
