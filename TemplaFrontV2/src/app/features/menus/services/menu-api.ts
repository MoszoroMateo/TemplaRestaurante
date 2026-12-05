import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { Page } from '../../../core/models/page.model';
import { Menu, MenuDraft, MenuFilters, MenuItem, MenuStats } from '../models/menu.model';

@Injectable()
export class MenuApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/menu`;

  page(filters: MenuFilters) {
    let params = new HttpParams().set('page', filters.page).set('size', filters.size);
    if (filters.search.trim()) params = params.set('buscarFiltro', filters.search.trim());
    if (filters.status) params = params.set('estado', filters.status);
    return this.http.get<Page<Menu>>(`${this.url}/filtrar`, { params });
  }
  stats() {
    return this.http.get<MenuStats>(`${this.url}/stats`);
  }
  items() {
    return this.http.get<MenuItem[]>(`${this.url}/items`);
  }
  create(draft: MenuDraft) {
    return this.http.post<Menu>(`${this.url}/crear`, draft);
  }
  update(existing: Menu, draft: MenuDraft) {
    return this.http.put<Menu>(`${this.url}/actualizar`, { ...existing, ...draft });
  }
  toggle(id: number) {
    return this.http.put<{ mensaje: string | null }>(`${this.url}/activar-desactivar/${id}`, {});
  }
}
