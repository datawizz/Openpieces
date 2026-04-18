import { pieceTranslation } from '@activepieces/pieces-framework'
import { isNil, LocalesEnum, PieceType } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { apVersionUtil } from '../../helper/system/system-props'
import { PieceMetadataSchema } from './piece-metadata-entity'
import { isSupportedRelease, lastVersionOfEachPiece, loadAllLocalPieces } from './utils'

let localPiecesCache: PieceMetadataSchema[] | null = null
async function getLocalPieces(log: FastifyBaseLogger): Promise<PieceMetadataSchema[]> {
    if (localPiecesCache) return localPiecesCache
    localPiecesCache = await loadAllLocalPieces(log)
    log.info({ count: localPiecesCache.length }, '[pieceCache] Loaded local pieces from dist')
    return localPiecesCache
}

export const pieceCache = (log: FastifyBaseLogger) => {
    return {
        async setup(): Promise<void> {
            await getLocalPieces(log)
        },

        async getList(params: GetListParams): Promise<PieceMetadataSchema[]> {
            const { locale = LocalesEnum.ENGLISH } = params
            const localPieces = await getLocalPieces(log)
            const currentRelease = await apVersionUtil.getCurrentRelease()
            const filteredPieces = localPieces
                .filter((piece) => isSupportedRelease(currentRelease, piece))
            const latestPieces = lastVersionOfEachPiece(filteredPieces)
            return translatePieces(latestPieces, locale)
        },

        async getPieceVersion(params: GetPieceVersionParams): Promise<PieceMetadataSchema | null> {
            const { pieceName, version } = params
            const localPieces = await getLocalPieces(log)
            const localPiece = localPieces.find(p => p.name === pieceName && p.version === version)
            return localPiece ?? null
        },

        async getRegistry(params: GetRegistryParams): Promise<PieceRegistryEntry[]> {
            const { release } = params
            const localPieces = (await getLocalPieces(log)).map(toRegistryEntry)
            return localPieces
                .filter((piece) => isNil(release) || isSupportedRelease(release, piece))
        },
    }
}

function translatePieces(pieces: PieceMetadataSchema[], locale: LocalesEnum): PieceMetadataSchema[] {
    if (locale === LocalesEnum.ENGLISH) {
        return pieces.map((piece) => {
            const clone = { ...piece }
            clone.i18n = undefined
            return clone
        })
    }
    return pieces.map((piece) => {
        const translated = pieceTranslation.translatePiece<PieceMetadataSchema>({ piece, locale, mutate: false })
        translated.i18n = undefined
        return translated
    })
}

function toRegistryEntry(piece: PieceMetadataSchema): PieceRegistryEntry {
    return {
        name: piece.name,
        version: piece.version,
        minimumSupportedRelease: piece.minimumSupportedRelease,
        maximumSupportedRelease: piece.maximumSupportedRelease,
        pieceType: piece.pieceType,
    }
}

export type PieceRegistryEntry = {
    pieceType: PieceType
    name: string
    version: string
    minimumSupportedRelease?: string
    maximumSupportedRelease?: string
}

type GetPieceVersionParams = {
    pieceName: string
    version: string
    platformId?: string
}

type GetListParams = {
    platformId?: string
    locale?: LocalesEnum
}

type GetRegistryParams = {
    release: string | undefined
    platformId?: string
}
