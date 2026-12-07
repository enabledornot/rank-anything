import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface PublicList {
    _id: string;
    title: string;
    description: string;
    itemCount: number;
    creatorUsername: string;
}

interface PublicListsResponse {
    lists: PublicList[];
}

@Component({
    imports: [RouterLink],
    selector: 'app-explore',
    styleUrl: './explore.scss',
    templateUrl: './explore.html',
})
export class Explore implements OnInit {
    private http = inject(HttpClient);

    lists = signal<PublicList[]>([]);
    loading = signal(true);
    error = signal<string | null>(null);

    ngOnInit(): void {
        this.http.get<PublicListsResponse>('/api/lists/public').subscribe({
            next: ({ lists }) => {
                this.lists.set(lists);
                this.loading.set(false);
            },
            error: () => {
                this.error.set('Could not load public lists');
                this.loading.set(false);
            },
        });
    }
}