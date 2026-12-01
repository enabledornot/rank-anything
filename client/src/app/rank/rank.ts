import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';

import {ActivatedRoute } from '@angular/router';

interface RankItem {
  id: string;
  text: string;
}

@Component({
  imports: [],
  selector: 'app-rank',
  styleUrl: './rank.scss',
  templateUrl: './rank.html',
})
export class Rank implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  pair = signal<RankItem[] | null>(null);

  listId = this.route.snapshot.paramMap.get('listId');

  loadRank(): void {
    this.pair.set(null);
    this.http.get<RankItem[]>(`/api/rank/${this.listId}`).subscribe({
      next: ( x ) => {
        this.pair.set(x);
      },
      error: () => {
        console.log('error');
      },
    });
  }

  choose(choice: string) {
    
  }

  ngOnInit(): void {
    this.loadRank();
  }
}
