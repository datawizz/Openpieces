
import { createPiece } from "@openpieces/pieces-framework";
import { hastewireAuth } from "./lib/common/auth";
import { PieceCategory } from "@openpieces/shared";
import { detectTextAction } from "./lib/actions/detect-text";
import { humanizeTextAction } from "./lib/actions/humanize-text";

export const hastewire = createPiece({
  displayName: "Hastewire",
  auth: hastewireAuth,
  categories: [PieceCategory.ARTIFICIAL_INTELLIGENCE],
  minimumSupportedRelease: '0.36.1',
  logoUrl: "/cdn/pieces/hastewire.png",
  authors: ['kishanprmr'],
  actions: [detectTextAction,humanizeTextAction],
  triggers: [],
});
