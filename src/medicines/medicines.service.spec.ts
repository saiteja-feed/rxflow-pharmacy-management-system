// Unit test for the rule-based inventory-monitoring logic (no DB required).
function stockStatus(stock: number, reorderLevel: number): 'Healthy' | 'Low' | 'Critical' {
  if (stock === 0) return 'Critical';
  if (stock <= reorderLevel) return 'Low';
  return 'Healthy';
}

describe('Inventory status rule', () => {
  it('flags zero stock as Critical', () => {
    expect(stockStatus(0, 50)).toBe('Critical');
  });

  it('flags stock at or below the reorder point as Low', () => {
    expect(stockStatus(40, 50)).toBe('Low');
    expect(stockStatus(50, 50)).toBe('Low');
  });

  it('flags stock above the reorder point as Healthy', () => {
    expect(stockStatus(200, 50)).toBe('Healthy');
  });
});
