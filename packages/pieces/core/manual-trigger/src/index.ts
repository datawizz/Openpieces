
    import { createPiece, PieceAuth } from "@openpieces/pieces-framework";
import { manualTrigger } from "./lib/triggers/manual-trigger";
import { PieceCategory } from "@openpieces/shared";

export const manualTriggerPiece = createPiece({
      displayName: "Manual Trigger",
      auth: PieceAuth.None(),
      minimumSupportedRelease: '0.78.0',
      logoUrl: "/cdn/pieces/new-core/manual-trigger.svg",
      authors: ['Abdul'],
      actions: [],
      triggers: [manualTrigger],
      categories:[PieceCategory.CORE]
    });
