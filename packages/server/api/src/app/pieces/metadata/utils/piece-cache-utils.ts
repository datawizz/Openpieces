import { apId, PackageType, PieceType } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import semVer from 'semver'
import { PieceMetadataSchema } from '../piece-metadata-entity'
import { filePiecesUtils } from './file-pieces-utils'

export function isNewerVersion(a: string, b: string): boolean {
    const aValid = semVer.valid(a)
    const bValid = semVer.valid(b)
    if (!aValid && !bValid) {
        return a.localeCompare(b) > 0
    }
    if (!aValid) {
        return false
    }
    if (!bValid) {
        return true
    }
    return semVer.gt(a, b)
}

export function lastVersionOfEachPiece(pieces: PieceMetadataSchema[]): PieceMetadataSchema[] {
    const seen = new Map<string, PieceMetadataSchema>()
    for (const piece of pieces) {
        const existing = seen.get(piece.name)
        if (!existing || isNewerVersion(piece.version, existing.version)) {
            seen.set(piece.name, piece)
        }
    }
    return Array.from(seen.values())
}

export async function loadAllLocalPieces(log: FastifyBaseLogger): Promise<PieceMetadataSchema[]> {
    const pieces = await filePiecesUtils(log).loadAllDistPiecesMetadata()

    return pieces.map((p): PieceMetadataSchema => ({
        id: apId(),
        ...p,
        projectUsage: 0,
        pieceType: PieceType.OFFICIAL,
        packageType: PackageType.REGISTRY,
        created: new Date().toISOString(),
        updated: new Date().toISOString(),
    }))
}

export function isSupportedRelease(release: string | undefined, piece: { minimumSupportedRelease?: string, maximumSupportedRelease?: string }): boolean {
    if (!release || !semVer.valid(release)) {
        return true
    }
    if (piece.maximumSupportedRelease && semVer.valid(piece.maximumSupportedRelease) && semVer.compare(release, piece.maximumSupportedRelease) === 1) {
        return false
    }
    if (piece.minimumSupportedRelease && semVer.valid(piece.minimumSupportedRelease) && semVer.compare(release, piece.minimumSupportedRelease) === -1) {
        return false
    }
    return true
}
