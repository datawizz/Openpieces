import { createPiece } from "@openpieces/pieces-framework";
import { imageRouterAuth } from "./lib/common/auth";
import { PieceCategory } from "@openpieces/shared";
import { createImage } from "./lib/actions/create-image";
import { imageToImage } from "./lib/actions/image-to-image";

export const imageRouter = createPiece({
  displayName: "ImageRouter",
  auth: imageRouterAuth,
  minimumSupportedRelease: '0.36.1',
  categories: [PieceCategory.ARTIFICIAL_INTELLIGENCE],
  description: "Generate images with any model available on ImageRouter.",
  logoUrl: "/cdn/pieces/image-router.png",
  authors: ["onyedikachi-david"],
  actions: [
    createImage,
    imageToImage,
  ],
  triggers: [],
});
