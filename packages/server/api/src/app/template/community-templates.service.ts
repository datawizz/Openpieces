import {
    ListTemplatesRequestQuery,
    SeekPage,
    Template,
} from '@activepieces/shared'

/**
 * Community templates service - disabled in monolith fork.
 * Previously fetched templates from cloud.activepieces.com.
 */
export const communityTemplates = {
    getOrThrow: async (_id: string): Promise<Template> => {
        throw new Error('Community templates are not available in this deployment')
    },
    getCategories: async (): Promise<string[]> => {
        return []
    },
    list: async (_request: ListTemplatesRequestQuery): Promise<SeekPage<Template>> => {
        return { data: [], next: null, previous: null }
    },
}
