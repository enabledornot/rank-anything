import { Routes } from '@angular/router';
import { Lists } from './lists/lists';
import { Home } from './home/home';
import { ListView } from './list-view/list-view';
export const routes: Routes = [
    { path: '', component: Home},
    { path: 'lists', component: Lists },
    { path: 'lists/:listId', component: ListView}
];
