import path from 'path'
import { ApEnvironment, EXACT_VERSION_REGEX, PiecePackage, PieceType, WorkerToApiContract } from '@activepieces/shared'
import { trace } from '@opentelemetry/api'
import { Logger } from 'pino'
import { workerSettings } from '../../config/worker-settings'
import { getGlobalCachePiecesPath } from '../cache-paths'
import { cacheState, NO_SAVE_GUARD } from '../cache-state'

const tracer = trace.getTracer('piece-cache')

export const pieceCache = (log: Logger, apiClient: WorkerToApiContract) => ({
    async getPiece({ pieceName, pieceVersion, platformId }: PieceCacheKey): Promise<PiecePackage> {
        const isExactVersion = EXACT_VERSION_REGEX.test(pieceVersion)

        if (!isExactVersion) {
            return getPiecePackage({ pieceName, pieceVersion, platformId }, apiClient)
        }

        const cacheKey = `${pieceName}-${pieceVersion}-${platformId}`
        const cache = cacheState(path.join(getGlobalCachePiecesPath(), cacheKey))

        const { state } = await cache.getOrSetCache({
            key: cacheKey,
            cacheMiss: (_: string) => {
                const environment = workerSettings.getSettings().ENVIRONMENT
                if (environment === ApEnvironment.TESTING) {
                    return true
                }
                const devPieces = workerSettings.getSettings().DEV_PIECES
                if (devPieces.includes(pieceName)) {
                    return true
                }
                return false
            },
            installFn: async () => {
                return tracer.startActiveSpan('pieceCache.fetchPiece', async (span) => {
                    try {
                        span.setAttribute('piece.name', pieceName)
                        span.setAttribute('piece.version', pieceVersion)
                        const piecePackage = await getPiecePackage({ pieceName, pieceVersion, platformId }, apiClient)
                        log.info({ pieceName, pieceVersion, platformId }, 'Cached piece')
                        return JSON.stringify(piecePackage)
                    }
                    finally {
                        span.end()
                    }
                })
            },
            skipSave: NO_SAVE_GUARD,
        })

        return JSON.parse(state as string) as PiecePackage
    },
})

async function getPiecePackage(query: PieceCacheKey, apiClient: WorkerToApiContract): Promise<PiecePackage> {
    const pieceMetadata = await apiClient.getPiece({
        name: query.pieceName,
        version: query.pieceVersion,
        platformId: query.platformId,
    }) as { name: string, version: string, pieceType: PieceType } | null

    if (!pieceMetadata) {
        throw new PieceNotFoundError(query.pieceName, query.pieceVersion)
    }

    return {
        pieceName: pieceMetadata.name,
        pieceVersion: pieceMetadata.version,
        pieceType: pieceMetadata.pieceType,
    } as PiecePackage
}

export class PieceNotFoundError extends Error {
    constructor(pieceName: string, pieceVersion: string) {
        super(`Piece metadata not found for ${pieceName}@${pieceVersion}`)
        this.name = 'PieceNotFoundError'
    }
}

type PieceCacheKey = {
    pieceName: string
    pieceVersion: string
    platformId: string
}
