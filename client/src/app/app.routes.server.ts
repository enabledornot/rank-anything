import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender},
  { path: 'lists', renderMode: RenderMode.Client},
  { path: 'lists/:listId', renderMode: RenderMode.Server},
  { path: '**', renderMode: RenderMode.Server }
];
