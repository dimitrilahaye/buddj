import type { OverviewSimulation } from '../application/overview/overview-projection.js';
import type {
  OverviewSimulationService,
  OverviewSimulationView,
} from '../application/overview/overview-simulation-service.js';
import { getReponseDataOrFail } from '../shared/get-reponse-data-or-fail.js';
import { handleHttpError, handleNotOkResponse } from '../shared/http-error.js';

const PATH = '/overview-simulations';

function content({ name, salary, lines, exclusions }: OverviewSimulation) {
  return { name, salary, lines, exclusions };
}

/** Le back renvoie la forme de la vue ; les montants passent par Number() avant d'atteindre le HTML. */
function toView(simulation: OverviewSimulationView): OverviewSimulationView {
  return {
    ...simulation,
    salary: Number(simulation.salary),
    lines: simulation.lines.map((line) => ({
      ...line,
      amount: Number(line.amount),
      monthAmounts: line.monthAmounts.map((m) => ({ ...m, amount: Number(m.amount) })),
    })),
  };
}

export function createOverviewSimulationServiceFromApi({ apiUrl }: { apiUrl: string }): OverviewSimulationService {
  const baseUrl = apiUrl.replace(/\/$/, '');

  async function send({
    path,
    method,
    body,
  }: {
    path: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
  }): Promise<Response> {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        credentials: 'include',
        headers:
          body === undefined
            ? { Accept: 'application/json' }
            : { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (err) {
      return handleHttpError({ err });
    }
    if (!response.ok) await handleNotOkResponse(response);
    return response;
  }

  const pathOf = (id: string) => `${PATH}/${encodeURIComponent(id)}`;

  return {
    async getAll() {
      return (await getReponseDataOrFail<OverviewSimulationView[]>(await send({ path: PATH, method: 'GET' }), PATH)).map(toView);
    },
    async create(simulation) {
      const response = await send({
        path: PATH,
        method: 'POST',
        body: { ...content(simulation), templateName: simulation.templateName },
      });
      return toView(await getReponseDataOrFail<OverviewSimulationView>(response, PATH));
    },
    async update({ id, simulation }) {
      const response = await send({ path: pathOf(id), method: 'PUT', body: content(simulation) });
      return toView(await getReponseDataOrFail<OverviewSimulationView>(response, pathOf(id)));
    },
    async remove({ id }) {
      await send({ path: pathOf(id), method: 'DELETE' });
    },
  };
}
