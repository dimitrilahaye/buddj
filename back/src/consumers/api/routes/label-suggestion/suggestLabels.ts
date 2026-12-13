import { Router } from "express";
import SuggestLabels from "../../../../core/usecases/label-suggestion/SuggestLabels.js";
import { SuggestLabelsDeserializer } from "../../deserializers/label-suggestion/suggestLabels.js";

type SuggestLabelsDeps = {
  usecase: SuggestLabels;
  deserializer: SuggestLabelsDeserializer;
};

function suggestLabels(router: Router, { usecase, deserializer }: SuggestLabelsDeps) {
  return router.get("/label-suggestions", async (req, res, next) => {
    try {
      const command = deserializer(req.query);
      const suggestions = await usecase.execute(command);
      res.status(200).send({ success: true, data: suggestions });
    } catch (e) {
      next(e);
    }
  });
}

export { suggestLabels };
