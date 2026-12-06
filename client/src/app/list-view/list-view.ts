import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { List } from '../lists/lists';
import { RouterLink } from '@angular/router';

interface RankingInfo {
  rankerId: string,
  rankerUsername: string,
  rankedItems: string[]
}



interface FullListResponse {
  list: List,
  rankings: RankingInfo[],
  yourRanking: RankingInfo,
  hasRanking: boolean
}

interface deleteResponse {
  success: boolean
}

@Component({
  imports: [RouterLink],
  selector: 'app-list-view',
  styleUrl: './list-view.scss',
  templateUrl: './list-view.html',
})



export class ListView {
  private route = inject(ActivatedRoute);

  private http = inject(HttpClient);

  listId = this.route.snapshot.paramMap.get('listId');
  list = signal<List | null>(null);
  error = signal<string | null>(null);
  loading = signal(true);
  rankingsSignal = signal<RankingInfo[] | null>(null);
  yourRankingSignal = signal<RankingInfo | null>(null);
  hasRankingSignal = signal<boolean>(false);

  constructor() {
    this.loadList();
  }

  loadList(): void {
    this.http.get<FullListResponse>(`/api/lists/${this.listId}?include=ranking`).subscribe({
      next: ({ list, rankings, yourRanking, hasRanking }) => {
        this.list.set(list);
        this.loading.set(false);
        this.hasRankingSignal.set(hasRanking ?? false);
        const userRankings: RankingInfo[] = [];
        if (rankings) {
          for (const ranking of rankings) {
            const names = ranking.rankedItems.map((rankId) => list.items.find((item) => item._id === rankId)?.text ?? '');
            userRankings.push({
              rankerUsername: ranking.rankerUsername,
              rankerId: ranking.rankerId,
              rankedItems: names
            })
          }
          this.rankingsSignal.set(userRankings);
        }
        else {
          this.rankingsSignal.set(null);
        }
        if (yourRanking) {
          const names = yourRanking.rankedItems.map((rankId) => list.items.find((item) => item._id === rankId)?.text ?? '');
          this.yourRankingSignal.set({
            rankerUsername: yourRanking.rankerUsername,
            rankerId: yourRanking.rankerId,
            rankedItems: names
          })
        }
        else {
          this.yourRankingSignal.set(null);
        }
      },
      error: () => { this.error.set('List not found'); this.loading.set(false); }
    });
  }

  resetMyRanking() {
    this.http.delete<deleteResponse>(`/api/rank/${this.listId}`).subscribe({
      next: ({ success }) => {
        this.loadList();
      },
      error: (e) => { this.error.set(e.error?.error ?? 'Delete Failed'); this.loading.set(false); }
    })
  }
}

