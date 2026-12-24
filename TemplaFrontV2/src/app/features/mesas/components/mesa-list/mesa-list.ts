import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LucidePencil, LucidePlus, LucideSearch } from '@lucide/angular';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  of,
  Subject,
  switchMap,
} from 'rxjs';
import { Page } from '../../../../core/models/page.model';
import { ColumnDef, DataTableComponent } from '../../../../shared/components/data-table/data-table';
import { FilterFieldComponent } from '../../../../shared/components/filter-field/filter-field';
import { FilterGroupComponent } from '../../../../shared/components/filter-group/filter-group';
import { apiErrorMessage } from '../../../../shared/http/api-error-message';
import {
  EstadoMesa,
  GetMesaDto,
  MESA_STATE_OPTIONS,
  MESA_STATES,
  PostMesaDto,
} from '../../models/mesa.model';
import { MesaService } from '../../services/mesa.service';
import { MesaModalComponent } from '../mesa-modal/mesa-modal';

@Component({
  selector: 'app-mesa-list',
  imports: [
    DataTableComponent,
    FilterFieldComponent,
    FilterGroupComponent,
    LucidePencil,
    LucidePlus,
    LucideSearch,
    MesaModalComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './mesa-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MesaListComponent implements OnInit {
  private readonly mesas = inject(MesaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pageRequests = new Subject<number>();

  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly status = signal<EstadoMesa | ''>('');
  protected readonly page = signal<Page<GetMesaDto> | null>(null);
  protected readonly pageSize = 10;
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly editor = signal<{ mesa?: GetMesaDto } | null>(null);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly feedback = signal('');

  protected readonly statusFilters = [{ value: '', label: 'All' }, ...MESA_STATE_OPTIONS];
  protected readonly columns: ColumnDef[] = [
    { key: '_index', label: '#', type: 'index', class: 'w-12 text-center' },
    { key: 'numeroMesa', label: 'Table number' },
    { key: 'estadoMesa', label: 'Status', type: 'badge' },
    { key: '_actions', label: 'Actions', type: 'actions', class: 'w-40 text-center' },
  ];
  protected readonly badgeMaps = { estadoMesa: MESA_STATES };

  ngOnInit(): void {
    this.pageRequests
      .pipe(
        switchMap((page) => {
          this.loading.set(true);
          this.loadError.set(null);
          return this.mesas.listar(page, this.pageSize, this.search.value, this.status()).pipe(
            catchError((error: unknown) => {
              this.loadError.set(apiErrorMessage(error));
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result && result.number > Math.max(0, result.totalPages - 1)) {
          this.loadPage(Math.max(0, result.totalPages - 1));
          return;
        }
        this.page.set(result);
        this.loading.set(false);
      });

    this.search.valueChanges
      .pipe(
        map((value) => value.trim()),
        debounceTime(250),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.loadPage(0));

    this.loadPage(0);
  }

  protected loadPage(page: number): void {
    this.pageRequests.next(page);
  }

  protected changeFilter(value: string): void {
    this.status.set(value as EstadoMesa | '');
    this.loadPage(0);
  }

  protected openEditor(mesa?: GetMesaDto): void {
    this.feedback.set('');
    this.saveError.set(null);
    this.editor.set({ mesa });
  }

  protected save(value: PostMesaDto): void {
    const editor = this.editor();
    if (!editor || this.saving()) return;

    this.saving.set(true);
    this.saveError.set(null);
    const request = editor.mesa
      ? this.mesas.cambiarEstado(editor.mesa.idMesa, value.estadoMesa)
      : this.mesas.crear(value);

    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (mesa) => {
          this.editor.set(null);
          this.feedback.set(
            editor.mesa
              ? `Table ${mesa.numeroMesa} is now ${MESA_STATES[mesa.estadoMesa].label.toLowerCase()}.`
              : `Table ${mesa.numeroMesa} was created.`,
          );
          this.loadPage(this.page()?.number ?? 0);
        },
        error: (error: unknown) => {
          this.saveError.set(
            !editor.mesa && error instanceof HttpErrorResponse && error.status === 409
              ? 'A table with this number already exists.'
              : apiErrorMessage(error),
          );
        },
      });
  }
}
