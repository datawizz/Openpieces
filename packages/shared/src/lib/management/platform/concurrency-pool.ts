import { z } from 'zod'
import { BaseModelSchema } from '../../core/common/base-model'
import { OpId } from '../../core/common/id-generator'

export const ConcurrencyPool = z.object({
    ...BaseModelSchema,
    platformId: OpId,
    key: z.string(),
    maxConcurrentJobs: z.number().int().positive(),
})
export type ConcurrencyPool = z.infer<typeof ConcurrencyPool>
