import { Router } from "express";
import { z } from "zod";
import GetOverviewSimulations from "../../../../core/usecases/overview-simulation/GetOverviewSimulations.js";
import GetOverviewSimulation from "../../../../core/usecases/overview-simulation/GetOverviewSimulation.js";
import CreateOverviewSimulation, {
  CreateOverviewSimulationCommand,
} from "../../../../core/usecases/overview-simulation/CreateOverviewSimulation.js";
import UpdateOverviewSimulation from "../../../../core/usecases/overview-simulation/UpdateOverviewSimulation.js";
import RemoveOverviewSimulation from "../../../../core/usecases/overview-simulation/RemoveOverviewSimulation.js";
import { OverviewSimulationContent } from "../../../../core/models/overview-simulation/OverviewSimulation.js";
import { OverviewSimulationDtoBuilder } from "../../dtos/overviewSimulationDto.js";
import { requestValidator } from "../../middleware/request-validator.js";
import {
  overviewSimulationContentSchema,
  overviewSimulationCreationSchema,
  uuidSchema,
} from "../../schemas.js";

const PATH = "/overview-simulations";

const idParams = z.object({
  simulationId: uuidSchema("L'id de la simulation n'est pas valide"),
});

function getOverviewSimulations(
  router: Router,
  {
    usecase,
    dto,
  }: { usecase: GetOverviewSimulations; dto: OverviewSimulationDtoBuilder }
) {
  return router.get(PATH, async (req, res, next) => {
    try {
      const simulations = await usecase.execute();
      res.status(200).send({ success: true, data: simulations.map(dto) });
    } catch (e) {
      next(e);
    }
  });
}

function getOverviewSimulation(
  router: Router,
  {
    usecase,
    dto,
  }: { usecase: GetOverviewSimulation; dto: OverviewSimulationDtoBuilder }
) {
  return router.get(
    `${PATH}/:simulationId`,
    requestValidator({ params: idParams }),
    async (req, res, next) => {
      try {
        const simulation = await usecase.execute({
          id: req.params.simulationId,
        });
        res.status(200).send({ success: true, data: dto(simulation) });
      } catch (e) {
        next(e);
      }
    }
  );
}

function createOverviewSimulation(
  router: Router,
  {
    usecase,
    dto,
  }: { usecase: CreateOverviewSimulation; dto: OverviewSimulationDtoBuilder }
) {
  return router.post(
    PATH,
    requestValidator({ body: overviewSimulationCreationSchema }),
    async (req, res, next) => {
      try {
        const simulation = await usecase.execute(
          overviewSimulationCreationSchema.parse(
            req.body
          ) as CreateOverviewSimulationCommand
        );
        res.status(201).send({ success: true, data: dto(simulation) });
      } catch (e) {
        next(e);
      }
    }
  );
}

function updateOverviewSimulation(
  router: Router,
  {
    usecase,
    dto,
  }: { usecase: UpdateOverviewSimulation; dto: OverviewSimulationDtoBuilder }
) {
  return router.put(
    `${PATH}/:simulationId`,
    requestValidator({
      params: idParams,
      body: overviewSimulationContentSchema,
    }),
    async (req, res, next) => {
      try {
        const simulation = await usecase.execute({
          id: req.params.simulationId,
          ...(overviewSimulationContentSchema.parse(
            req.body
          ) as OverviewSimulationContent),
        });
        res.status(200).send({ success: true, data: dto(simulation) });
      } catch (e) {
        next(e);
      }
    }
  );
}

function removeOverviewSimulation(
  router: Router,
  { usecase }: { usecase: RemoveOverviewSimulation }
) {
  return router.delete(
    `${PATH}/:simulationId`,
    requestValidator({ params: idParams }),
    async (req, res, next) => {
      try {
        await usecase.execute({ id: req.params.simulationId });
        res.status(200).send({ success: true });
      } catch (e) {
        next(e);
      }
    }
  );
}

export {
  getOverviewSimulations,
  getOverviewSimulation,
  createOverviewSimulation,
  updateOverviewSimulation,
  removeOverviewSimulation,
};
