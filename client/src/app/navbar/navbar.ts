import { Component, inject, signal } from '@angular/core';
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


  openEditor() {
    this.username.set(this.auth.user()?.username ?? null);
    this.showEditor.set(true);
  }

  updateUsername(value: string) {
    this.username.set(value);
  }

  closeEditor() {
    this.showEditor.set(false);
  }

  saveEditor() {
    this.http.patch<ModifyUserResponse>(`/api/auth/me`,{
      username: this.username()
    }).subscribe({
        next: ({ success }) => {
          this.showEditor.set(false);
          this.auth.refresh();
        },
        error: () => {
          console.log('fetch error');
        }
      })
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
