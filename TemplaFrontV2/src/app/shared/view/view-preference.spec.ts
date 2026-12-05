import { createViewPreference } from './view-preference';

describe('view preference', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('defaults to cards and restores only valid saved modes', () => {
    expect(createViewPreference('test:view').view()).toBe('cards');
    localStorage.setItem('test:view', 'list');
    expect(createViewPreference('test:view').view()).toBe('list');
    localStorage.setItem('test:view', 'invalid');
    expect(createViewPreference('test:view').view()).toBe('cards');
    expect(createViewPreference('test:view', 'list').view()).toBe('list');
  });

  it('stores each screen independently and restores it on return', () => {
    const dishes = createViewPreference('test:dishes:view');
    const menus = createViewPreference('test:menus:view');
    dishes.setView('list');
    expect(dishes.view()).toBe('list');
    expect(menus.view()).toBe('cards');
    expect(localStorage.getItem('test:dishes:view')).toBe('list');
    expect(localStorage.getItem('test:menus:view')).toBeNull();
    menus.setView('cards');
    expect(createViewPreference('test:dishes:view').view()).toBe('list');
    expect(createViewPreference('test:menus:view').view()).toBe('cards');
  });

  it('works in memory when reading or writing storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    const preference = createViewPreference('test:view');
    expect(preference.view()).toBe('cards');
    expect(() => preference.setView('list')).not.toThrow();
    expect(preference.view()).toBe('list');
  });
});
