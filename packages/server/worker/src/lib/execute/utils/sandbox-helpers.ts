import { OpenPiecesError, ErrorCode } from '@openpieces/shared'

export function isSandboxTimeout(e: unknown): boolean {
    return e instanceof OpenPiecesError && e.error.code === ErrorCode.SANDBOX_EXECUTION_TIMEOUT
}
