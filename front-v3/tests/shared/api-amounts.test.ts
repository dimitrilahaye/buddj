import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProjectServiceFromApi } from '../../src/adapters/project-service-from-api.js';
import { createOverviewSimulationServiceFromApi } from '../../src/adapters/overview-simulation-service-from-api.js';

const INJECTION = '1" autofocus onfocus="alert(1)';

function apiReturns(data: unknown): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    )
  );
}

describe('num-01 : montants venus de l’API convertis en nombres', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('convertit l’objectif et le total d’un projet', async () => {
    apiReturns([
      {
        id: 'p1',
        name: 'Vacances',
        target: '1200.50',
        totalAmount: INJECTION,
        canRollback: false,
        canReApply: false,
        canFinish: false,
        category: 'saving',
      },
    ]);

    const [project] = await createProjectServiceFromApi({ apiUrl: 'https://api.example' }).getAllByCategory({
      category: 'saving',
    });

    expect(project!.target).toBe(1200.5);
    expect(typeof project!.totalAmount).toBe('number');
  });

  it('convertit le salaire et les montants des lignes d’une simulation', async () => {
    apiReturns([
      {
        id: 's1',
        name: 'Simulation',
        salary: '2500',
        templateName: null,
        exclusions: [],
        lines: [
          {
            id: 'l1',
            kind: 'charge',
            origin: 'added',
            label: 'Loyer',
            amount: INJECTION,
            months: [1],
            monthAmounts: [{ month: 1, amount: '700' }],
          },
        ],
      },
    ]);

    const [simulation] = await createOverviewSimulationServiceFromApi({ apiUrl: 'https://api.example' }).getAll();

    expect(simulation!.salary).toBe(2500);
    expect(typeof simulation!.lines[0]!.amount).toBe('number');
    expect(simulation!.lines[0]!.monthAmounts[0]!.amount).toBe(700);
  });
});
