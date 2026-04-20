import { z } from 'zod'
import { ApplicationEventName } from '../audit'
import { BaseModelSchema } from '../base-model'

export enum EventDestinationScope {
    PLATFORM = 'PLATFORM',
    PROJECT = 'PROJECT',
}

export const ListPlatformEventDestinationsRequestBody = z.object({
    cursor: z.string().optional(),
    limit: z.coerce.number().optional(),
})

export type ListPlatformEventDestinationsRequestBody = z.infer<typeof ListPlatformEventDestinationsRequestBody>

export const CreatePlatformEventDestinationRequestBody = z.object({
    events: z.array(z.nativeEnum(ApplicationEventName)),
    url: z.string().url(),
})

export type CreatePlatformEventDestinationRequestBody = z.infer<typeof CreatePlatformEventDestinationRequestBody>

export const UpdatePlatformEventDestinationRequestBody = CreatePlatformEventDestinationRequestBody

export type UpdatePlatformEventDestinationRequestBody = z.infer<typeof UpdatePlatformEventDestinationRequestBody>

export const TestPlatformEventDestinationRequestBody = z.object({
    url: z.string().url(),
})

export type TestPlatformEventDestinationRequestBody = z.infer<typeof TestPlatformEventDestinationRequestBody>

const EventDestinationBase = {
    ...BaseModelSchema,
    platformId: z.string(),
    events: z.array(z.nativeEnum(ApplicationEventName)),
    url: z.string().url(),
}

const EventDestinationProjectScope = z.object({
    ...EventDestinationBase,
    scope: z.literal(EventDestinationScope.PROJECT),
    projectId: z.string(),
})

export const EventDestinationPlatformScope = z.object({
    ...EventDestinationBase,
    scope: z.literal(EventDestinationScope.PLATFORM),
})

export const EventDestination = z.discriminatedUnion('scope', [
    EventDestinationPlatformScope,
    EventDestinationProjectScope,
])

export type EventDestination = z.infer<typeof EventDestination>
