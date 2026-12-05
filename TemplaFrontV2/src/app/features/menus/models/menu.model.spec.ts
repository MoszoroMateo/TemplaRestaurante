import { itemKey, itemName, menuEntry, menuKeys, scheduleLabel } from './menu.model';
import { Menu } from './menu.model';

describe('menu composition and dates', () => {
  it('keeps dishes and products with the same id separate, including legacy combined rows', () => {
    const keys = menuKeys({
      productos: [
        { idPlato: 3, idProducto: 3 },
        { idPlato: null, idProducto: 7 },
      ],
    } as Menu);
    expect(keys).toEqual(['dish:3', 'product:3', 'product:7']);
    expect(keys.map(menuEntry)).toEqual([{ idPlato: 3 }, { idProducto: 3 }, { idProducto: 7 }]);
    expect(itemKey({ id: 3, nombre: 'Drink', tipo: 'BEBIDA', disponible: true })).toBe('product:3');
    expect(() => menuEntry('product:0')).toThrow();
  });

  it('preserves missing item references instead of dropping them from edits', () => {
    expect(itemName('dish:99', [])).toBe('Dish #99');
    expect(itemName('product:7', [])).toBe('Product #7');
  });

  it('includes both date boundaries and separates scheduled/expired from active state', () => {
    const period = { disponibleDesde: '2026-12-01', disponibleHasta: '2026-12-05' };
    expect(scheduleLabel(period, '2026-12-01')).toBe('Current');
    expect(scheduleLabel(period, '2026-12-05')).toBe('Current');
    expect(scheduleLabel(period, '2026-11-30')).toBe('Scheduled');
    expect(scheduleLabel(period, '2026-12-06')).toBe('Expired');
    expect(scheduleLabel({ disponibleDesde: null, disponibleHasta: null })).toBe('Current');
  });
});
