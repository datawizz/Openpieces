import { OpEdition, OpFlagId, ExecutionMode, Flag, isNil } from '@openpieces/shared'
import dayjs from 'dayjs'
import { FastifyBaseLogger } from 'fastify'
import { In } from 'typeorm'
import { repoFactory } from '../core/db/repo-factory'
import { networkUtils } from '../helper/network-utils'
import { system } from '../helper/system/system'
import { AppSystemProp, apVersionUtil } from '../helper/system/system-props'
import { FlagEntity } from './flag.entity'
import { defaultTheme } from './theme'
import { webhookSecretsUtils } from './webhook-secrets-util'

const flagRepo = repoFactory(FlagEntity)

export const flagService = (_log: FastifyBaseLogger) => ({
    save: async (flag: FlagType): Promise<Flag> => {
        return flagRepo().save({
            id: flag.id,
            value: flag.value,
        })
    },
    async getOne(flagId: OpFlagId): Promise<Flag | null> {
        return flagRepo().findOneBy({ id: flagId })
    },
    async getAll(): Promise<Flag[]> {
        const flags = await flagRepo().findBy({
            id: In([
                OpFlagId.SHOW_POWERED_BY_IN_FORM,
                OpFlagId.CLOUD_AUTH_ENABLED,
                OpFlagId.CURRENT_VERSION,
                OpFlagId.EDITION,
                OpFlagId.EMAIL_AUTH_ENABLED,
                OpFlagId.EXECUTION_DATA_RETENTION_DAYS,
                OpFlagId.ENVIRONMENT,
                OpFlagId.PUBLIC_URL,
                OpFlagId.LATEST_VERSION,
                OpFlagId.PRIVACY_POLICY_URL,
                OpFlagId.PIECES_SYNC_MODE,
                OpFlagId.PRIVATE_PIECES_ENABLED,
                OpFlagId.FLOW_RUN_TIME_SECONDS,
                OpFlagId.SHOW_COMMUNITY,
                OpFlagId.SUPPORTED_APP_WEBHOOKS,
                OpFlagId.TEMPLATES_PROJECT_ID,
                OpFlagId.TERMS_OF_SERVICE_URL,
                OpFlagId.THEME,
                OpFlagId.THIRD_PARTY_AUTH_PROVIDER_REDIRECT_URL,
                OpFlagId.THIRD_PARTY_AUTH_PROVIDERS_TO_SHOW_MAP,
                OpFlagId.SAML_AUTH_ACS_URL,
                OpFlagId.USER_CREATED,
                OpFlagId.WEBHOOK_URL_PREFIX,
                OpFlagId.ALLOW_NPM_PACKAGES_IN_CODE_STEP,
                OpFlagId.MAX_FIELDS_PER_TABLE,
                OpFlagId.MAX_RECORDS_PER_TABLE,
                OpFlagId.MAX_FILE_SIZE_MB,
                OpFlagId.TEMPLATES_CATEGORIES,
            ]),
        })
        const now = dayjs().toISOString()
        const created = now
        const updated = now
        const currentVersion = await apVersionUtil.getCurrentRelease()
        const latestVersion = await apVersionUtil.getLatestRelease()
        flags.push(
            {
                id: OpFlagId.ENVIRONMENT,
                value: system.get(AppSystemProp.ENVIRONMENT),
                created,
                updated,
            },
            {
                id: OpFlagId.AGENTS_CONFIGURED,
                // TODO (@abuaboud): add new check
                value: true,
                created,
                updated,
            },
            {
                id: OpFlagId.SHOW_ALERTS,
                value: system.getEdition() !== OpEdition.COMMUNITY,
                created,
                updated,
            },
            {
                id: OpFlagId.SHOW_PROJECT_MEMBERS,
                value: system.getEdition() !== OpEdition.COMMUNITY,
                created,
                updated,
            },
            {
                id: OpFlagId.SHOW_BADGES,
                value: true,
                created,
                updated,
            },
            {
                id: OpFlagId.CAN_BUY_ACTIVE_FLOWS,
                value: system.getEdition() === OpEdition.CLOUD,
                created,
                updated,
            },
            {
                id: OpFlagId.CAN_BUY_AI_CREDITS,
                value: !isNil(system.get(AppSystemProp.OPENROUTER_PROVISION_KEY)),
                created,
                updated,
            },
            {
                id: OpFlagId.SHOW_BILLING_LIMITS_ON_SIDEBAR,
                value: system.getEdition() === OpEdition.CLOUD,
                created,
                updated,
            },
            {
                id: OpFlagId.SHOW_BILLING_PAGE,
                value: system.getEdition() === OpEdition.CLOUD,
                created,
                updated,
            },
            {
                id: OpFlagId.SHOW_POWERED_BY_IN_FORM,
                value: true,
                created,
                updated,
            },
            {
                id: OpFlagId.PIECES_SYNC_MODE,
                value: system.get(AppSystemProp.PIECES_SYNC_MODE),
                created,
                updated,
            },
            {
                id: OpFlagId.ENABLE_FLOW_ON_PUBLISH,
                value: system.getBoolean(AppSystemProp.ENABLE_FLOW_ON_PUBLISH) ?? true,
                created,
                updated,
            },
            {
                id: OpFlagId.EXECUTION_DATA_RETENTION_DAYS,
                value: system.getNumber(AppSystemProp.EXECUTION_DATA_RETENTION_DAYS),
                created,
                updated,
            },
            {
                id: OpFlagId.CLOUD_AUTH_ENABLED,
                value: system.getBoolean(AppSystemProp.CLOUD_AUTH_ENABLED) ?? true,
                created,
                updated,
            },
            {
                id: OpFlagId.EDITION,
                value: system.getEdition(),
                created,
                updated,
            },
            {
                id: OpFlagId.THIRD_PARTY_AUTH_PROVIDERS_TO_SHOW_MAP,
                value: {},
                created,
                updated,
            },
            {
                id: OpFlagId.THIRD_PARTY_AUTH_PROVIDER_REDIRECT_URL,
                value: getPublicUrl('redirect'),
                created,
                updated,
            },
            {
                id: OpFlagId.EMAIL_AUTH_ENABLED,
                value: true,
                created,
                updated,
            },
            {
                id: OpFlagId.THEME,
                value: defaultTheme,
                created,
                updated,
            },
            {
                id: OpFlagId.SHOW_COMMUNITY,
                value: system.getEdition() !== OpEdition.ENTERPRISE,
                created,
                updated,
            },
            {
                id: OpFlagId.PRIVATE_PIECES_ENABLED,
                value: system.getEdition() !== OpEdition.COMMUNITY,
                created,
                updated,
            },
            {
                id: OpFlagId.PRIVACY_POLICY_URL,
                value: 'https://www.openpieces.com/privacy',
                created,
                updated,
            },
            {
                id: OpFlagId.TERMS_OF_SERVICE_URL,
                value: 'https://www.openpieces.com/terms',
                created,
                updated,
            },
            {
                id: OpFlagId.PUBLIC_URL,
                value: getPublicUrl(''),
                created,
                updated,
            },
            {
                id: OpFlagId.FLOW_RUN_TIME_SECONDS,
                value: system.getNumberOrThrow(AppSystemProp.FLOW_TIMEOUT_SECONDS),
                created,
                updated,
            },
            {
                id: OpFlagId.TRIGGER_TIMEOUT_SECONDS,
                value: system.getNumberOrThrow(AppSystemProp.TRIGGER_TIMEOUT_SECONDS),
                created,
                updated,
            },
            {
                id: OpFlagId.FLOW_RUN_MEMORY_LIMIT_KB,
                value: system.getNumber(AppSystemProp.SANDBOX_MEMORY_LIMIT),
                created,
                updated,
            },
            {
                id: OpFlagId.FLOW_RUN_LOG_SIZE_LIMIT_MB,
                value: system.getNumber(AppSystemProp.MAX_FLOW_RUN_LOG_SIZE_MB),
                created,
                updated,
            },
            {
                id: OpFlagId.PAUSED_FLOW_TIMEOUT_DAYS,
                value: system.getNumber(AppSystemProp.PAUSED_FLOW_TIMEOUT_DAYS),
                created,
                updated,
            },
            {
                id: OpFlagId.WEBHOOK_TIMEOUT_SECONDS,
                value: system.getNumber(AppSystemProp.WEBHOOK_TIMEOUT_SECONDS),
                created,
                updated,
            },
            {
                id: OpFlagId.CURRENT_VERSION,
                value: currentVersion,
                created,
                updated,
            },
            {
                id: OpFlagId.LATEST_VERSION,
                value: latestVersion,
                created,
                updated,
            },
            {
                id: OpFlagId.ALLOW_NPM_PACKAGES_IN_CODE_STEP,
                value: system.get(AppSystemProp.EXECUTION_MODE) !== ExecutionMode.SANDBOX_CODE_ONLY,
                created,
                updated,
            },
            {
                id: OpFlagId.MAX_RECORDS_PER_TABLE,
                value: system.getNumber(AppSystemProp.MAX_RECORDS_PER_TABLE),
                created,
                updated,
            },
            {
                id: OpFlagId.MAX_FIELDS_PER_TABLE,
                value: system.getNumber(AppSystemProp.MAX_FIELDS_PER_TABLE),
                created,
                updated,
            },
            {
                id: OpFlagId.MAX_FILE_SIZE_MB,
                value: system.getNumber(AppSystemProp.MAX_FILE_SIZE_MB),
                created,
                updated,
            },
            {
                id: OpFlagId.PROJECT_RATE_LIMITER_ENABLED,
                value: system.getBoolean(AppSystemProp.PROJECT_RATE_LIMITER_ENABLED) ?? false,
                created,
                updated,
            },
            {
                id: OpFlagId.DEFAULT_CONCURRENT_JOBS_LIMIT,
                value: system.getNumber(AppSystemProp.DEFAULT_CONCURRENT_JOBS_LIMIT),
                created,
                updated,
            },
        )

        if (system.isApp()) {
            flags.push(
                {
                    id: OpFlagId.WEBHOOK_URL_PREFIX,
                    value: getPublicApiUrl('v1/webhooks'),
                    created,
                    updated,
                },
                {
                    id: OpFlagId.SUPPORTED_APP_WEBHOOKS,
                    value: getSupportedAppWebhooks(),
                    created,
                    updated,
                },
            )
        }
        return flags
    },

    aiCreditsEnabled(): boolean {
        return !isNil(system.get(AppSystemProp.OPENROUTER_PROVISION_KEY))
    },
})



function getPublicUrl(path?: string): string {
    return networkUtils.combineUrl(system.getOrThrow(AppSystemProp.FRONTEND_URL), path ?? '')
}

function getPublicApiUrl(path?: string): string {
    const cleanPath = path?.replace(/^\//, '') ?? ''
    return networkUtils.combineUrl(system.getOrThrow(AppSystemProp.FRONTEND_URL), `api/${cleanPath}`)
}

function getSupportedAppWebhooks(): string[] {
    const webhookSecrets = system.get(AppSystemProp.APP_WEBHOOK_SECRETS)
    if (isNil(webhookSecrets)) {
        return []
    }
    const parsed = webhookSecretsUtils.parseWebhookSecrets(webhookSecrets)
    return Object.keys(parsed)
}

export type FlagType =
    | BaseFlagStructure<OpFlagId.PUBLIC_URL, string>
    | BaseFlagStructure<OpFlagId.USER_CREATED, boolean>
    | BaseFlagStructure<OpFlagId.WEBHOOK_URL_PREFIX, string>
    | BaseFlagStructure<OpFlagId.TEMPLATES_CATEGORIES, string[]>

type BaseFlagStructure<K extends OpFlagId, V> = {
    id: K
    value: V
}