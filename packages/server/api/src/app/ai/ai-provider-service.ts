import {
    OpenPiecesError, OpenPiecesProviderAuthConfig, AIProviderAuthConfig, AIProviderConfig, AIProviderModel, AIProviderName, AIProviderWithoutSensitiveData,
    apId,
    CreateAIProviderRequest,
    ErrorCode,
    GetProviderConfigResponse,
    isNil,
    PlatformId,
    spreadIfDefined,
    UpdateAIProviderRequest,
} from '@openpieces/shared'
import dayjs from 'dayjs'
import { FastifyBaseLogger } from 'fastify'
import cron from 'node-cron'
import { In } from 'typeorm'
import { repoFactory } from '../core/db/repo-factory'
import { flagService } from '../flags/flag.service'
import { encryptUtils } from '../helper/encryption'
import { rejectedPromiseHandler } from '../helper/promise-handler'
import { SystemJobName } from '../helper/system-jobs/common'
import { systemJobsSchedule } from '../helper/system-jobs/system-job'
import { AIProviderEntity, AIProviderSchema } from './ai-provider-entity'
import { aiProviders } from './providers'

const aiProviderRepo = repoFactory<AIProviderSchema>(AIProviderEntity)

const modelsCache = new Map<string, AIProviderModel[]>()

export const aiProviderService = (log: FastifyBaseLogger) => ({
    async setup(): Promise<void> {
        cron.schedule('0 0 * * *', () => {
            log.info('Clearing AI provider models cache')
            modelsCache.clear()
        })
    },

    async listProviders(platformId: PlatformId): Promise<AIProviderWithoutSensitiveData[]> {
        const openpiecesExists = await aiProviderRepo().existsBy({
            platformId,
            provider: AIProviderName.OPENPIECES,
        })

        if (flagService(log).aiCreditsEnabled() && !openpiecesExists) {
            await aiProviderRepo().save({
                id: apId(),
                auth: await encryptUtils.encryptObject({}),
                config: {},
                provider: AIProviderName.OPENPIECES,
                displayName: 'OpenPieces',
                platformId,
            })
        }
        const configuredProviders = await aiProviderRepo().findBy({ platformId })

        const formattedProviders: AIProviderWithoutSensitiveData[] = await Promise.all(configuredProviders.map(async p => {
            return {
                id: p.id,
                name: p.displayName,
                provider: p.provider,
                config: p.config,
            }
        }))
        return formattedProviders
    },

    async listModels(platformId: PlatformId, provider: AIProviderName): Promise<AIProviderModel[]> {
        const { config, auth } = await this.getConfigOrThrow({ platformId, provider })

        const cacheKey = `${provider}-${auth.apiKey}`
        if (modelsCache.has(cacheKey) && !('models' in config)) {
            return modelsCache.get(cacheKey)!
        }

        const data = await aiProviders[provider].listModels(auth, config)

        modelsCache.set(cacheKey, data.map(model => ({
            id: model.id,
            name: model.name,
            type: model.type,
        })))

        return modelsCache.get(cacheKey)!
    },

    async create(platformId: PlatformId, request: CreateAIProviderRequest): Promise<void> {
        await this.validateProviderCredentials(request.provider, request.auth, request.config)
        await aiProviderRepo().save({
            id: apId(),
            auth: await encryptUtils.encryptObject(request.auth),
            config: request.config,
            provider: request.provider,
            displayName: request.displayName,
            platformId,
        })
    },
    async update(platformId: PlatformId, providerId: string, request: UpdateAIProviderRequest): Promise<void> {
        const aiProvider = await aiProviderRepo().findOneBy({
            platformId,
            id: providerId,
        })
        if (isNil(aiProvider) || aiProvider.provider === AIProviderName.OPENPIECES) {
            throw new OpenPiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: { entityId: providerId, entityType: 'AIProvider' },
            })
        }
        const config = request.config ?? aiProvider.config
        if (!isNil(request.auth)) {
            await this.validateProviderCredentials(aiProvider.provider, request.auth, config)
        }
        else {
            const { auth } = await this.getConfigOrThrow({ platformId, provider: aiProvider.provider })
            await this.validateProviderCredentials(aiProvider.provider, auth, config)
        }

        const encryptedAuth = !isNil(request.auth) ? await encryptUtils.encryptObject(request.auth) : undefined
        await aiProviderRepo().update(providerId, {
            ...spreadIfDefined('auth', encryptedAuth),
            ...spreadIfDefined('config', request.config),
            displayName: request.displayName,
        })
    },

    async delete(platformId: PlatformId, providerId: string): Promise<void> {
        await aiProviderRepo().delete({
            platformId,
            id: providerId,
        })
    },
    async validateProviderCredentials(provider: AIProviderName, auth: AIProviderAuthConfig, config: AIProviderConfig): Promise<void> {
        const providerStrategy = aiProviders[provider]
        try {
            await providerStrategy.validateConnection(auth, config, log)
        }
        catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error'
            const includeHttpErrorInMessage = provider === AIProviderName.CLOUDFLARE_GATEWAY
            log.error({ err: error }, '[aiProviderService#validateProviderCredentials] Failed to validate provider credentials')
            throw new OpenPiecesError({
                code: ErrorCode.INVALID_AI_PROVIDER_CREDENTIALS,
                params: {
                    provider,
                    message: includeHttpErrorInMessage
                        ? `Failed to validate credentials for ${providerStrategy.name}, ${errorMessage}`
                        : `Failed to validate credentials for ${providerStrategy.name}`,
                    httpErrorResponse: errorMessage,
                },
            })
        }
    },
    async getConfigOrThrow({ platformId, provider }: GetOrCreateOpenPiecesConfigResponse): Promise<GetProviderConfigResponse> {
        const aiProvider = await aiProviderRepo().findOneBy({
            platformId,
            provider,
        })
        if (isNil(aiProvider)) {
            throw new OpenPiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityId: provider,
                    entityType: 'AIProvider',
                },
            })
        }

        let auth = await encryptUtils.decryptObject<AIProviderAuthConfig>(aiProvider.auth)

        if (aiProvider.provider === AIProviderName.OPENPIECES) {
            const doesHaveKeys = !isNil(auth) && !isNil(auth.apiKey) && auth.apiKey !== ''
            if (!doesHaveKeys) {
                const { auth: openPiecesAuth } = await enrichWithKeysIfNeeded(aiProvider, platformId, log)

                auth = openPiecesAuth
            }

        }


        return { provider: aiProvider.provider, auth, config: aiProvider.config, platformId }
    },
    async getOpenPiecesProviderIfEnriched(platformId: PlatformId): Promise<OpenPiecesProviderAuthConfig | null> {
        const aiProvider = await aiProviderRepo().findOneBy({
            platformId,
            provider: AIProviderName.OPENPIECES,
        })
        if (isNil(aiProvider)) {
            return null
        }
        const doesHaveKeys = await doesOpenPiecesProviderHasKeys(aiProvider)
        if (!doesHaveKeys) {
            return null
        }
        const { auth } = await this.getConfigOrThrow({ platformId, provider: aiProvider.provider })

        return auth as OpenPiecesProviderAuthConfig
    },

    async getOrCreateOpenPiecesProviderAuthConfig(platformId: PlatformId): Promise<OpenPiecesProviderAuthConfig> {
        const aiProvider = await aiProviderRepo().findOneBy({
            platformId,
            provider: AIProviderName.OPENPIECES,
        })
        if (isNil(aiProvider)) {
            await aiProviderRepo().save({
                id: apId(),
                auth: await encryptUtils.encryptObject({}),
                config: {},
                provider: AIProviderName.OPENPIECES,
                displayName: 'OpenPieces',
                platformId,
            })
        }

        const { auth } = await this.getConfigOrThrow({ platformId, provider: AIProviderName.OPENPIECES })
        const openPiecesAuth = auth as OpenPiecesProviderAuthConfig
        rejectedPromiseHandler(systemJobsSchedule(log).upsertJob({
            job: {
                name: SystemJobName.AI_CREDIT_UPDATE_CHECK,
                data: { apiKeyHash: openPiecesAuth.apiKeyHash, platformId },
                jobId: `ai-credit-update-check-${platformId}`,
            },
            schedule: {
                type: 'one-time',
                date: dayjs(),
            },
        }), log)
        return openPiecesAuth
    },

    async getAllOpenPiecesProvidersConfigs(platformIds?: string[]): Promise<{ [platformId: string]: OpenPiecesProviderAuthConfig }> {
        const aiProviders = await aiProviderRepo().find({
            where: {
                provider: AIProviderName.OPENPIECES,
                platformId: platformIds?.length ? In(platformIds) : undefined,
            },
        })

        const result: { [platformId: string]: OpenPiecesProviderAuthConfig } = {}
        for (const aiProvider of aiProviders) {
            const hasKeys = await doesOpenPiecesProviderHasKeys(aiProvider)
            if (!hasKeys) continue

            result[aiProvider.platformId] = await encryptUtils.decryptObject<OpenPiecesProviderAuthConfig>(aiProvider.auth)
        }

        return result
    },
})

type GetOrCreateOpenPiecesConfigResponse = {
    platformId: PlatformId
    provider: AIProviderName
}

async function enrichWithKeysIfNeeded(_aiProvider: AIProviderSchema, platformId: PlatformId, _log: FastifyBaseLogger): Promise<GetProviderConfigResponse> {
    throw new OpenPiecesError({
        code: ErrorCode.ENTITY_NOT_FOUND,
        params: {
            entityId: platformId,
            entityType: 'AIProvider',
            message: 'AI credits are not available in this edition',
        },
    })
}


async function doesOpenPiecesProviderHasKeys(aiProvider: AIProviderSchema): Promise<boolean> {
    if (isNil(aiProvider) || isNil(aiProvider.auth)) {
        return false
    }
    const decryptedAuth = await encryptUtils.decryptObject<OpenPiecesProviderAuthConfig>(aiProvider.auth)
    return !isNil(decryptedAuth) && !isNil(decryptedAuth.apiKey) && decryptedAuth.apiKey !== ''
}
