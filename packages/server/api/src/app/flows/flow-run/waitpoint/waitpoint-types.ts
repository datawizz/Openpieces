import { OpId, FlowRunStatus, PauseType, RespondResponse, WaitpointVersion } from '@openpieces/shared'

enum WaitpointStatus {
    PENDING = 'PENDING',
    COMPLETED = 'COMPLETED',
}

enum WaitpointVersionEnum {
    V0 = 'V0',
    V1 = 'V1',
}

type WaitpointResumePayload = {
    body?: unknown
    headers?: Record<string, string>
    queryParams?: Record<string, string>
} | null

type Waitpoint = {
    id: OpId
    created: string
    updated: string
    flowRunId: OpId
    projectId: OpId
    type: `${PauseType}`
    version: WaitpointVersion
    status: WaitpointStatus
    stepName: string
    resumeDateTime: string | null
    responseToSend: RespondResponse | null
    workerHandlerId: string | null
    httpRequestId: string | null
    resumePayload: WaitpointResumePayload | null
}

type CreateForPauseParams = {
    flowRunId: OpId
    projectId: OpId
    stepName: string
    type: `${PauseType}`
    version: WaitpointVersion
    resumeDateTime?: string
    responseToSend?: RespondResponse
    workerHandlerId?: string
    httpRequestId?: string
}

type CreateForPauseResult = {
    inserted: boolean
    waitpoint: Waitpoint
}

type CompleteParams = {
    flowRunId: OpId
    projectId: OpId
    waitpointId: OpId
    resumePayload: WaitpointResumePayload
    workerHandlerId?: string
}

type CompleteResult = {
    completedExisting: boolean
    waitpoint: Waitpoint
}

type HandleResumeSignalParams = {
    flowRunId: OpId
    waitpointId: OpId
    flowRunStatus: FlowRunStatus
    projectId: OpId
    resumePayload: WaitpointResumePayload
    workerHandlerId?: string
    onReady: (waitpoint: Waitpoint) => Promise<void>
}

type FindPendingByVersionParams = {
    flowRunId: OpId
    version: WaitpointVersion
}

export { WaitpointStatus, WaitpointVersionEnum }
export type { Waitpoint, WaitpointResumePayload, CreateForPauseParams, CreateForPauseResult, CompleteParams, CompleteResult, FindPendingByVersionParams, HandleResumeSignalParams }
