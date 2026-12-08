import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

export interface List {
  _id: string;
  title: string;
  description: string;
  isPublic: boolean;
  items: { _id?: string; text: string }[];
}

interface ListsResponse {
  lists: List[];
}

interface ModifyListsResponse {
  list: List;
}

@Component({
  imports: [RouterLink, FormsModule],
  selector: 'app-lists',
  styleUrl: './lists.scss',
  templateUrl: './lists.html',
})

export class Lists implements OnInit {
  private http = inject(HttpClient);

  lists = signal<List[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  editorVisible = signal(false);
  editedList = signal<List | null>(null);
  isNewList = signal(false);

  deleteConfirmVisible = signal(false);
  deleteConfirmListId = signal<string | null>(null);
  deleteConfirmListName = signal<string | null>(null);

  // indexes of items whose text matches another item (ignores case and extra spaces)
  duplicateIndexes = computed(() => {
    const items = this.editedList()?.items ?? [];
    const byKey = new Map<string, number[]>();
    items.forEach((item, i) => {
      const key = item.text.trim().toLowerCase();
      if (key) byKey.set(key, [...(byKey.get(key) ?? []), i]);
    });
    const dupes = new Set<number>();
    for (const indexes of byKey.values()) {
      if (indexes.length > 1) indexes.forEach((i) => dupes.add(i));
    }
    return dupes;
  });

  hasDuplicates = computed(() => this.duplicateIndexes().size > 0);

  itemCount = computed(() => this.editedList()?.items.length ?? 0);
  canBePublic = computed(() => this.itemCount() >= 2);
  titleMissing = computed(() => !(this.editedList()?.title ?? '').trim());
  publicNeedsItems = computed(() => !!this.editedList()?.isPublic && !this.canBePublic());
  canSave = computed(() => !this.hasDuplicates() && !this.titleMissing() && !this.publicNeedsItems());

  openEditor(listId?: string): void {
    if (listId) {
      this.http.get<ModifyListsResponse>(`/api/lists/${listId}`).subscribe({
        next: ({ list }) => {
          this.isNewList.set(false);
          this.editedList.set(list);
          this.editorVisible.set(true);
        },
        error: () => {
          console.log('fetch error');
        }
      })
    }
    else {
      this.http.post<ModifyListsResponse>('/api/lists', {}).subscribe({
        next: ({ list }) => {
          this.isNewList.set(true);
          this.editedList.set(list);
          this.editorVisible.set(true);
        },
        error: () => {
          console.log('edit error');
        }
      })
    }
  }

  closeEditor(): void {
    this.editorVisible.set(false);
    this.editedList.set(null);
    this.loadLists();
  }

  updateEditor(field: 'title' | 'description', value: string): void {
    const list = this.editedList();
    if (!list) return;
    this.editedList.set({ ...list, [field]: value });
  }

  setPublic(value: boolean): void {
    const list = this.editedList();
    if (!list) return;
    if (value && !this.canBePublic()) return;
    this.editedList.set({ ...list, isPublic: value });
  }

  updateList(index: number, value?: string): void {
    const list = this.editedList();
    if (!list) return;

    let items = [...list.items];
    if (index === items.length) {
      if (value) {
        items.push({ text: value });
      }
    }
    // changing string resets element id
    else if (value) {
      items[index] = { text: value };
    }
    else {
      items = items.filter((_, i) => i !== index);
    }
    this.editedList.set({ ...list, items });

  }

  saveEditor(): void {
    if (this.hasDuplicates()) return;
    if (!this.canSave()) return;
    const list = this.editedList();
    if (list) {
      this.http.patch<ListsResponse>(`/api/lists/${list._id}`, this.editedList()).subscribe({
        next: ({ }) => {

        },
        error: () => {
          console.log('list save error');
        }
      })
    }
    this.closeEditor();
    this.loadLists();
  }

  deleteList(listId: string, listName: string): void {
    this.deleteConfirmListId.set(listId);
    this.deleteConfirmListName.set(listName);
    this.deleteConfirmVisible.set(true);
  }

  viewList(listId: string): void {

  }

  deleteConfirm(listId: string) {
    this.http.delete<ListsResponse>(`/api/lists/${listId}`).subscribe({
      next: ({ }) => {
        this.closeDeleteConfirm();
        this.loadLists();
      },
      error: () => {
        console.log('list delete error');
        this.closeDeleteConfirm();
      }
    })
  }

  closeDeleteConfirm(): void {
    this.deleteConfirmVisible.set(false);
    this.deleteConfirmListId.set(null);
    this.deleteConfirmListName.set(null);
  }

  loadLists(): void {
    this.loading.set(true);
    this.http.get<ListsResponse>('/api/lists/user').subscribe({
      next: ({ lists }) => {
        this.lists.set(lists);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load lists');
        this.loading.set(false);
      },
    });

  }

  ngOnInit(): void {
    this.loadLists();
  }
  
  cancel(): void {
    const list = this.editedList();
    if (!list) return;

    // existing lists: just close, never delete
    if (!this.isNewList()) {
      this.closeEditor();
      return;
    }

    // new lists: remove the placeholder that was created when the editor opened
    this.http.delete(`/api/lists/${list._id}`).subscribe({
      next: () => {
        this.closeEditor();
      },
      error: () => {
        console.log('list removal error');
      }
    })
  }
}