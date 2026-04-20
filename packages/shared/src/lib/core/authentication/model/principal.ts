import type { PlatformId } from '../../../management/platform'
import type { ProjectId } from '../../../management/project'
import type { OpId } from '../../common/id-generator'
import { PrincipalType } from './principal-type'

export type WorkerPrincipal = {
    id: OpId
    type: PrincipalType.WORKER
}

export type AnnonymousPrincipal = {
    id: OpId
    type: PrincipalType.UNKNOWN
}

export type ServicePrincipal = {
    id: OpId
    type: PrincipalType.SERVICE
    platform: {
        id: OpId
    }
}

export type UserPrincipal = {
    id: OpId
    type: PrincipalType.USER
    platform: {
        id: OpId
    }
    tokenVersion?: string
}

export type EnginePrincipal = {
    id: OpId
    type: PrincipalType.ENGINE
    projectId: ProjectId
    platform: {
        id: PlatformId
    }
}


export type PrincipalForType<T extends PrincipalType> = Extract<Principal, { type: T }>

export type PrincipalForTypes<R extends readonly PrincipalType[]> = PrincipalForType<R[number]>

export type Principal =
    | WorkerPrincipal
    | AnnonymousPrincipal
    | ServicePrincipal
    | UserPrincipal
    | EnginePrincipal
