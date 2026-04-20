import { z } from 'zod'
import { OpId } from '../../core/common/id-generator'

export const WebhookUrlParams = z.object({
    flowId: OpId,
})

export type WebhookUrlParams = z.infer<typeof WebhookUrlParams>
