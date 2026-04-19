import { createPiece, PieceAuth } from "@openpieces/pieces-framework";
import { getRunId } from "./lib/actions/get-run-id";
import { failFlow } from "./lib/actions/fail-flow";
import { stopFlow } from "./lib/actions/stop-flow";

export const flowHelper = createPiece({
  displayName: "Flow Helper",
  auth: PieceAuth.None(),
  minimumSupportedRelease: '0.36.1',
  logoUrl: "/cdn/pieces/flow-helper.svg",
  authors: ["Abdul","AnkitSharmaOnGithub"],
  actions: [getRunId, failFlow, stopFlow],
  triggers: [],
});
