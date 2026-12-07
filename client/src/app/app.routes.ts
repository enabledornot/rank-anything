import { Routes } from '@angular/router';
import { Lists } from './lists/lists';
import { Home } from './home/home';
import { ListView } from './list-view/list-view';
import { Rank } from './rank/rank';
import { Explore } from './explore/explore';
export const routes: Routes = [
    { path: '', component: Home},
    { path: 'lists', component: Lists },
    { path: 'explore', component: Explore },
    { path: 'lists/:listId', component: ListView},
    { path: 'lists/:listId/rank', component: Rank}
];
