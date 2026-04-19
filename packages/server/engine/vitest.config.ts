import path from 'path'
import { defineConfig } from 'vitest/config'

// Change CWD to repo root for compatibility with piece-loader path resolution
const repoRoot = path.resolve(__dirname, '../../..')
process.chdir(repoRoot)

process.env.OP_EXECUTION_MODE = 'UNSANDBOXED'
process.env.OP_BASE_CODE_DIRECTORY = 'packages/server/engine/test/resources/codes'
process.env.OP_TEST_MODE = 'true'
process.env.OP_DEV_PIECES = 'http,data-mapper,approval,webhook,delay'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    testTimeout: 20000,
    include: [path.resolve(__dirname, 'test/**/*.test.ts')],
  },
  resolve: {
    alias: {
      '@openpieces/shared': path.resolve(__dirname, '../../../packages/shared/src/index.ts'),
      '@openpieces/pieces-framework': path.resolve(__dirname, '../../../packages/pieces/framework/src/index.ts'),
      '@openpieces/pieces-common': path.resolve(__dirname, '../../../packages/pieces/common/src/index.ts'),
    },
  },
})
