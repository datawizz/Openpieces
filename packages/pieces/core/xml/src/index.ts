import { PieceAuth, createPiece } from '@openpieces/pieces-framework';
import { PieceCategory } from '@openpieces/shared';
import { convertJsonToXml } from './lib/actions/convert-json-to-xml';

export const xml = createPiece({
  displayName: 'XML',
  description: 'Extensible Markup Language for storing and transporting data',

  minimumSupportedRelease: '0.30.0',
  logoUrl: '/cdn/pieces/xml.png',
  categories: [PieceCategory.CORE],
  auth: PieceAuth.None(),
  authors: ["Willianwg","kishanprmr","Abdul","khaledmashaly","abuaboud"],
  actions: [convertJsonToXml],
  triggers: [],
});
