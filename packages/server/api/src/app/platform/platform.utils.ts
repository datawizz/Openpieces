import { isNil, PlatformId, PlatformWithoutSensitiveData, PrincipalType } from '@activepieces/shared'
import { FastifyRequest } from 'fastify'
import { platformService } from './platform.service'

export const platformUtils = {
    async getPlatformIdForRequest(req: FastifyRequest): Promise<PlatformId | null> {
        if (req.principal && req.principal.type !== PrincipalType.UNKNOWN && req.principal.type !== PrincipalType.WORKER) {
            return req.principal.platform.id
        }
        const platformIdFromHostName = getPlatformIdForHostname()
        if (!isNil(platformIdFromHostName)) {
            return platformIdFromHostName
        }
        const oldestPlatform = await platformService(req.log).getOldestPlatform()
        return oldestPlatform?.id ?? null
    },
    isCustomerOnDedicatedDomain(_platform: PlatformWithoutSensitiveData): boolean {
        return false
    },
}

function getPlatformIdForHostname(): string | null {
    return null
}
