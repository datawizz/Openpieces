import { createAction, Property } from "@openpieces/pieces-framework";
import { housecallProAuth, makeHousecallProRequest } from "../common";
import { HttpMethod } from "@openpieces/pieces-common";

export const lockJob = createAction({
  auth: housecallProAuth,
  name: "lock_job",
  displayName: "Lock Job",
  description: "Lock the job identified by the given job_id",
  props: {
    job_id: Property.ShortText({
      displayName: "Job ID",
      description: "The ID of the job to lock",
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    const response = await makeHousecallProRequest(
      auth,
      `/jobs/${propsValue['job_id']}/lock`,
      HttpMethod.POST
    );

    return response.body;
  },
});
