export enum DishType {
  Starter = 'ENTRADA',
  Main = 'PRINCIPAL',
  Dessert = 'POSTRE',
  Beverage = 'BEBIDA',
}

export const DISH_TYPES = [
  { value: DishType.Starter, label: 'Starter' },
  { value: DishType.Main, label: 'Main course' },
  { value: DishType.Dessert, label: 'Dessert' },
  { value: DishType.Beverage, label: 'Beverage' },
];

export interface DishIngredient {
  idProducto: number;
  cantidad: number;
}

/** Wire contracts keep the field names expected by the existing Spring API. */
export interface Dish {
  idPlato: number;
  nombre: string;
  descripcion: string;
  precio: number;
  tipoPlato: DishType;
  disponible: boolean;
  foto: string | null;
  ingredientes: DishIngredient[];
}

export interface DishDraft {
  nombre: string;
  descripcion: string;
  precio: number;
  tipoPlato: DishType;
  ingredientes: DishIngredient[];
}

export interface CreateDishRequest extends Omit<DishDraft, 'ingredientes'> {
  ingredientes: { id: number; cantidad: number }[];
}

export interface DishSaveEvent {
  dish: DishDraft;
  image?: File;
}

export interface DishStats {
  total: number;
  available: number;
  unavailable: number;
  starters: number;
  mains: number;
  desserts: number;
  beverages: number;
}

export type DishStatus = '' | 'DISPONIBLES' | 'NO_DISPONIBLES';

export interface DishFilters {
  search: string;
  type: DishType | '';
  status: DishStatus;
  page: number;
  size: number;
}
