import { z } from 'zod'
import { SAFE_STRING_PATTERN } from '../../core/common'
import { OptionalBooleanFromQuery } from '../../core/common/base-model'
import { OpId } from '../../core/common/id-generator'
import { OpMultipartFile } from '../../core/common/multipart-file'

export const Base64EncodedFile = z.object({
    base64: z.string(),
    mimetype: z.string(),
})

export type Base64EncodedFile = z.infer<typeof Base64EncodedFile>

export const UpdatePlatformRequestBody = z.object({
    name: z.string().regex(new RegExp(SAFE_STRING_PATTERN)).optional(),
    primaryColor: z.string().optional(),
    logoIcon: OpMultipartFile.optional(),
    fullLogo: OpMultipartFile.optional(),
    favIcon: OpMultipartFile.optional(),
    emailAuthEnabled: OptionalBooleanFromQuery,
})

export type UpdatePlatformRequestBody = z.infer<typeof UpdatePlatformRequestBody>

export const AdminRetryRunsRequestBody = z.object({
    runIds: z.array(OpId).optional(),
    createdAfter: z.string(),
    createdBefore: z.string(),
})

export type AdminRetryRunsRequestBody = z.infer<typeof AdminRetryRunsRequestBody>

export const ApplyLicenseKeyByEmailRequestBody = z.object({
    email: z.string(),
    licenseKey: z.string(),
})

export type ApplyLicenseKeyByEmailRequestBody = z.infer<typeof ApplyLicenseKeyByEmailRequestBody>

export const IncreaseAICreditsForPlatformRequestBody = z.object({
    platformId: z.string(),
    amountInUsd: z.number(),
})

export type IncreaseAICreditsForPlatformRequestBody = z.infer<typeof IncreaseAICreditsForPlatformRequestBody>

