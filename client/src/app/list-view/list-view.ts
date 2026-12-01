import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {ActivatedRoute } from '@angular/router';
import {List} from '../lists/lists';

@Component({
  imports: [],
  selector: 'app-list-view',
  styleUrl: './list-view.scss',
  templateUrl: './list-view.html',
})
export class ListView {
  private route = inject(ActivatedRoute);

  private http = inject (HttpClient);

  listId = this.route.snapshot.paramMap.get('listId');
  list = signal<List | null>(null);
  error = signal<string | null>(null);
  loading = signal(true);

  constructor() {
    this.http.get<{list: List}>(`/api/lists/${this.listId}`).subscribe({
      next: ({ list }) => { this.list.set(list); this.loading.set(false); },
      error: () => {this.error.set('List not found'); this.loading.set(false);}
    })
  }
}
