import { createAction, Property } from "@openpieces/pieces-framework";
import { housecallProAuth, makeHousecallProRequest } from "../common";
import { HttpMethod } from "@openpieces/pieces-common";

export const getJobInputMaterials = createAction({
  auth: housecallProAuth,
  name: "get_job_input_materials",
  displayName: "Lists all job input materials for a job",
  description: "Retrieve all job input materials for a specific job",
  props: {
    job_id: Property.ShortText({
      displayName: "Job ID",
      description: "The ID of the job",
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    const response = await makeHousecallProRequest(
      auth,
      `/jobs/${propsValue['job_id']}/job_input_materials`,
      HttpMethod.GET
    );

    return response.body;
  },
});
