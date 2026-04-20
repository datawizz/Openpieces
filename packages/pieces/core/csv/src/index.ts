import { PieceAuth, createPiece } from '@openpieces/pieces-framework';
import { PieceCategory } from '@openpieces/shared';
import { csvToJsonAction } from './lib/actions/convert-csv-to-json';
import { jsonToCsvAction } from './lib/actions/convert-json-to-csv';

export const csv = createPiece({
  displayName: 'CSV',
  description: 'Manipulate CSV text',
  minimumSupportedRelease: '0.30.0',
  logoUrl: '/cdn/pieces/new-core/csv.svg',
  auth: PieceAuth.None(),
  categories: [PieceCategory.CORE],
  actions: [csvToJsonAction, jsonToCsvAction],
  authors: ["kishanprmr", "MoShizzle", "khaledmashaly", "abuaboud"],
  triggers: [],
});
