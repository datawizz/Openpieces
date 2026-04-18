import { ConcurrencyPool, Platform } from '@activepieces/shared'
import { EntitySchema } from 'typeorm'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
} from '../database/database-common'

type ConcurrencyPoolSchema = ConcurrencyPool & {
    platform: Platform
}

export const ConcurrencyPoolEntity = new EntitySchema<ConcurrencyPoolSchema>({
    name: 'concurrency_pool',
    columns: {
        ...BaseColumnSchemaPart,
        platformId: {
            ...ApIdSchema,
        },
        key: {
            type: String,
        },
        maxConcurrentJobs: {
            type: Number,
        },
    },
    indices: [
        {
            name: 'idx_concurrency_pool_platform_key',
            columns: ['platformId', 'key'],
            unique: true,
        },
    ],
    relations: {
        platform: {
            target: 'platform',
            type: 'many-to-one',
            cascade: true,
            joinColumn: {
                name: 'platformId',
            },
        },
    },
})
