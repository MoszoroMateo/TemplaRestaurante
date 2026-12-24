export const MESA_STATES = {
  DISPONIBLE: { label: 'Available', class: 'bg-accent/10 text-accent' },
  OCUPADA: { label: 'Occupied', class: 'bg-deep/10 text-deep' },
  RESERVADA: { label: 'Reserved', class: 'bg-amber-100 text-amber-900' },
  FUERA_SERVICIO: { label: 'Out of service', class: 'bg-error/10 text-error' },
} as const;

export type EstadoMesa = keyof typeof MESA_STATES;

export const MESA_STATE_OPTIONS = (Object.keys(MESA_STATES) as EstadoMesa[]).map((value) => ({
  value,
  label: MESA_STATES[value].label,
}));

export interface PostMesaDto {
  numeroMesa: string;
  estadoMesa: EstadoMesa;
}

export interface GetMesaDto extends PostMesaDto {
  idMesa: number;
  posX: number | null;
  posY: number | null;
  piso: number | null;
}
