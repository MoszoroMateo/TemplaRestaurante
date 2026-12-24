import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Page } from '../../../core/models/page.model';
import { EstadoMesa, GetMesaDto, PostMesaDto } from '../models/mesa.model';

@Injectable({ providedIn: 'root' })
export class MesaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/mesas`;

  listar(
    page: number,
    size: number,
    search: string,
    estado: EstadoMesa | '',
  ): Observable<Page<GetMesaDto>> {
    let params = new HttpParams().set('page', page).set('size', size);
    const term = search.trim();
    if (term) params = params.set('buscarFiltro', term);
    if (estado) params = params.set('estado', estado);
    return this.http.get<Page<GetMesaDto>>(`${this.url}/mesasFiltradas`, { params });
  }

  crear(mesa: PostMesaDto): Observable<GetMesaDto> {
    return this.http.post<GetMesaDto>(`${this.url}/crear`, mesa);
  }

  cambiarEstado(id: number, nuevoEstado: EstadoMesa): Observable<GetMesaDto> {
    return this.http.put<GetMesaDto>(`${this.url}/cambiarEstado`, null, {
      params: { id, nuevoEstado },
    });
  }
}
