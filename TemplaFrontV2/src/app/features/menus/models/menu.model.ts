export interface MenuEntry {
  idPlato?: number | null;
  idProducto?: number | null;
}

export interface MenuDraft {
  nombre: string;
  descripcion: string;
  precio: number;
  disponibleDesde: string | null;
  disponibleHasta: string | null;
  productos: MenuEntry[];
}

export interface Menu extends Omit<MenuDraft, 'descripcion'> {
  id: number;
  activo: boolean;
  descripcion: string | null;
}

export interface MenuItem {
  id: number;
  nombre: string;
  tipo: 'PLATO' | 'BEBIDA' | 'ACOMPAÑANTE';
  disponible: boolean;
}

export interface MenuStats {
  total: number;
  active: number;
  inactive: number;
}
export interface MenuFilters {
  search: string;
  status: '' | 'ACTIVO' | 'INACTIVO';
  page: number;
  size: number;
}

export function itemKey(item: MenuItem): string {
  return `${item.tipo === 'PLATO' ? 'dish' : 'product'}:${item.id}`;
}

export function menuKeys(menu: Menu): string[] {
  return (menu.productos ?? []).flatMap((item) => [
    ...(item.idPlato ? [`dish:${item.idPlato}`] : []),
    ...(item.idProducto ? [`product:${item.idProducto}`] : []),
  ]);
}

export function menuEntry(key: string): MenuEntry {
  const match = /^(dish|product):([1-9]\d*)$/.exec(key);
  if (!match) throw new Error('Invalid menu item');
  return match[1] === 'dish' ? { idPlato: Number(match[2]) } : { idProducto: Number(match[2]) };
}

export function itemName(key: string, choices: MenuItem[]): string {
  return (
    choices.find((item) => itemKey(item) === key)?.nombre ??
    `${key.startsWith('dish:') ? 'Dish' : 'Product'} #${key.split(':')[1]}`
  );
}

/** ISO date-only comparisons preserve inclusive dates in the user's time zone. */
export function localToday(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function scheduleLabel(
  menu: Pick<Menu, 'disponibleDesde' | 'disponibleHasta'>,
  today = localToday(),
): string {
  if (menu.disponibleDesde && menu.disponibleDesde > today) return 'Scheduled';
  if (menu.disponibleHasta && menu.disponibleHasta < today) return 'Expired';
  return 'Current';
}

export function formatMenuDate(value: string | null): string {
  if (!value) return 'No limit';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}
