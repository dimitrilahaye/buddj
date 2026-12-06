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

/** Le back renvoie déjà la forme de la vue. */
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
      return getReponseDataOrFail<OverviewSimulationView[]>(await send({ path: PATH, method: 'GET' }), PATH);
    },
    async create(simulation) {
      const response = await send({
        path: PATH,
        method: 'POST',
        body: { ...content(simulation), templateName: simulation.templateName },
      });
      return getReponseDataOrFail<OverviewSimulationView>(response, PATH);
    },
    async update({ id, simulation }) {
      const response = await send({ path: pathOf(id), method: 'PUT', body: content(simulation) });
      return getReponseDataOrFail<OverviewSimulationView>(response, pathOf(id));
    },
    async remove({ id }) {
      await send({ path: pathOf(id), method: 'DELETE' });
    },
  };
}
