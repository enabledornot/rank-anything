import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {ActivatedRoute } from '@angular/router';
import { HostListener } from '@angular/core';

interface RankItem {
  id: string;
  text: string;
}

interface RankResponse {
  done: boolean;
  pair?: RankItem[];
}

@Component({
  imports: [RouterLink],
  selector: 'app-rank',
  styleUrl: './rank.scss',
  templateUrl: './rank.html',
})
export class Rank implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private http = inject(HttpClient);

  pair = signal<RankItem[] | null>(null);
  done = signal<boolean>(false);

  listId = this.route.snapshot.paramMap.get('listId');

  loadRank(): void {
    this.pair.set(null);
    this.http.get<RankResponse>(`/api/rank/${this.listId}`).subscribe({
      next: ( {done, pair} ) => {
        if (!done && pair) {
          this.pair.set(pair); 
        }
        else if (done) {
          this.pair.set(null);
          this.done.set(true);
          // redirect here
          
        }
        else {
          console.log('something went wrong');
        }
      },
      error: () => {
        console.log('error');
      },
    });
  }

  updateRank(choice: string) {
    this.pair.set(null);
    this.http.post<RankResponse>(`/api/rank/${this.listId}`, {winner: choice}).subscribe({
      next: ( {done, pair} ) => {
        if (!done && pair) {
          this.pair.set(pair); 
        }
        else if (done) {
          this.pair.set(null);
          this.done.set(true);
          this.router.navigate(['/lists', this.listId])
          
        }
        else {
          console.log('something went wrong');
        }
      },
      error: () => {
        console.log('error');
      },
    });
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboard(event: KeyboardEvent): void {
    if (!this.pair()) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.updateRank(this.pair()![0].id);
    }
    else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.updateRank(this.pair()![1].id);
    }
  }

  ngOnInit(): void {
    this.loadRank();
  }
}
