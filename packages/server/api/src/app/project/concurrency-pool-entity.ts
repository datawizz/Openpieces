import { ConcurrencyPool, Platform } from '@openpieces/shared'
import { EntitySchema } from 'typeorm'
import {
    OpIdSchema,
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
            ...OpIdSchema,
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
