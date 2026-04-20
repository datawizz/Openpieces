import { createPiece, PieceAuth } from '@openpieces/pieces-framework';

import { createAndQueryDB } from './lib/actions/create-and-query-db';
import { PieceCategory } from '@openpieces/shared';

export const duckdb = createPiece({
  displayName: 'DuckDB',
  auth: PieceAuth.None(),
  minimumSupportedRelease: '0.36.1',
  logoUrl: '/cdn/pieces/duckdb.png',
  description: 'Run SQL queries on an in-memory DuckDB database.',
  categories: [PieceCategory.DEVELOPER_TOOLS],
  authors: ['danielpoonwj'],
  actions: [createAndQueryDB],
  triggers: [],
});
