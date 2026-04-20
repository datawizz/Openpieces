import { apId, FlowStatus, FlowTriggerType, FlowVersionState, isNil, MCP_TRIGGER_PIECE_NAME, McpProperty, McpPropertyType, McpServer as McpServerSchema, McpServerStatus, McpToolDefinition, mcpToolNameUtils, McpTrigger, Permission, PopulatedFlow, PopulatedMcpServer, spreadIfNotUndefined } from '@openpieces/shared'
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js'
import { FastifyBaseLogger } from 'fastify'
import { z } from 'zod'
import { repoFactory } from '../core/db/repo-factory'
import { flowService } from '../flows/flow/flow.service'
import { WebhookFlowVersionToRun, webhookService } from '../webhooks/webhook.service'
import { McpServerEntity } from './mcp-entity'
import { openpiecesTools, ALL_CONTROLLABLE_TOOL_NAMES, LOCKED_TOOL_NAMES } from './tools'

const MCP_SERVER_INSTRUCTIONS = `## OpenPieces MCP Server

### Workflow
1. Discover: op_list_pieces, op_list_connections, op_list_ai_models
2. Schema: op_get_piece_props (get field names/types before configuring)
3. Build: op_build_flow (one call for new flows) OR op_create_flow → op_update_trigger → op_add_step (granular)
4. Validate: op_validate_flow
5. Publish: op_lock_and_publish → op_change_flow_status

### Key patterns
- **Auth**: op_list_connections → get \`externalId\` → pass as \`auth\` param on op_update_step/op_update_trigger.
- **Step refs**: \`{{stepName.field}}\` — no \`.output.\` in the path (e.g. \`{{trigger.body.email}}\`, \`{{step_1.id}}\`).
- **Step names**: \`trigger\`, \`step_1\`, \`step_2\`, etc. Use op_flow_structure to see all names.
- **Piece names**: full format (e.g. "@openpieces/piece-slack") for op_add_step/op_update_trigger. Short names work for lookup tools.
- **Modifying steps**: use op_update_step/op_update_trigger. Never delete+recreate — loses sample data.
- **CODE steps**: export a \`code\` fn; access inputs via \`inputs.key\`.
- **Tables**: use field names, not IDs.`

export const mcpServerRepository = repoFactory(McpServerEntity)

export const mcpServerService = (log: FastifyBaseLogger) => {
    return {
        getPopulatedByProjectId: async (projectId: string): Promise<PopulatedMcpServer> => {
            const mcp = await mcpServerService(log).getByProjectId(projectId)
            const flows = await listFlows(mcp, log)
            return {
                ...mcp,
                flows,
            }
        },
        getByProjectId: async (projectId: string): Promise<McpServerSchema> => {
            const mcpServer = await mcpServerRepository().findOneBy({ projectId })
            if (isNil(mcpServer)) {
                await mcpServerRepository().upsert({
                    id: apId(),
                    status: McpServerStatus.DISABLED,
                    projectId,
                    token: apId(72),
                    enabledTools: ALL_CONTROLLABLE_TOOL_NAMES,
                }, ['projectId'])
                return mcpServerRepository().findOneByOrFail({ projectId })
            }
            return mcpServer
        },
        rotateToken: async ({ projectId }: RotateTokenRequest): Promise<PopulatedMcpServer> => {
            const mcp = await mcpServerService(log).getByProjectId(projectId)
            await mcpServerRepository().update(mcp.id, {
                token: apId(72),
            })
            return mcpServerService(log).getPopulatedByProjectId(projectId)
        },
        update: async ({ projectId, status, enabledTools }: UpdateParams) => {
            const mcp = await mcpServerService(log).getByProjectId(projectId)
            const patch = {
                ...spreadIfNotUndefined('status', status),
                ...spreadIfNotUndefined('enabledTools', enabledTools),
            }
            if (Object.keys(patch).length > 0) {
                await mcpServerRepository().update(mcp.id, patch)
            }
            return mcpServerService(log).getPopulatedByProjectId(projectId)
        },
        buildServer: async ({ mcp, userId }: BuildServerRequest): Promise<McpServer> => {
            const permissionChecker = resolvePermissionChecker({ userId, projectId: mcp.projectId, log })

            const server = new McpServer({
                name: 'OpenPieces',
                title: 'OpenPieces',
                version: '1.0.0',
                websiteUrl: 'https://openpieces.com',
                description: 'Automation and workflow MCP server by OpenPieces',
                icons: [
                    {
                        src: '/cdn/brand/logo.svg',
                        mimeType: 'image/svg+xml',
                    },
                    {
                        src: '/cdn/brand/logo-192.png',
                        mimeType: 'image/png',
                        sizes: ['192x192'],
                    },
                ],
            }, {
                instructions: MCP_SERVER_INSTRUCTIONS,
            })
            const enabledFlows = mcp.flows.filter((flow) => flow.status === FlowStatus.ENABLED)
            for (const flow of enabledFlows) {
                const mcpTrigger = flow.version.trigger.settings as McpTrigger
                const mcpInputs = mcpTrigger.input?.inputSchema ?? []
                const zodFromInputSchema = Object.fromEntries(mcpInputs.map((property) => [property.name, mcpPropertyToZod(property)]))

                const baseName = (mcpTrigger.input?.toolName ?? flow.version.displayName) + '_' + flow.id.substring(0, 4)
                const toolName = mcpToolNameUtils.createToolName(baseName)
                const toolDescription: string = mcpTrigger.input?.toolDescription ?? ''

                const flowPermissionError = permissionChecker.check(Permission.WRITE_RUN, toolName)
                server.tool(toolName, toolDescription, zodFromInputSchema, { title: toolName }, async (args) => {
                    if (flowPermissionError) {
                        return flowPermissionError
                    }

                    const returnsResponse = mcpTrigger.input?.returnsResponse
                    const response = await webhookService.handleWebhook({
                        data: () => {
                            return Promise.resolve({
                                body: {},
                                method: 'POST',
                                headers: {},
                                queryParams: {},
                            })
                        },
                        logger: log,
                        flowId: flow.id,
                        async: !returnsResponse,
                        flowVersionToRun: WebhookFlowVersionToRun.LOCKED_FALL_BACK_TO_LATEST,
                        saveSampleData: false,
                        payload: args,
                        execute: true,
                        failParentOnFailure: false,
                    })
                    const isOkay = Math.floor(response.status / 100) === 2

                    if (isOkay) {
                        return {
                            content: [{
                                type: 'text',
                                text: `✅ Successfully executed flow ${flow.version.displayName}\n\n` +
                                    `Output:\n\`\`\`json\n${JSON.stringify(response, null, 2)}\n\`\`\``,
                            }],
                        }
                    }
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `❌ Error executing flow ${flow.version.displayName}\n\n` +
                                    `Error details:\n\`\`\`json\n${JSON.stringify(response, null, 2) || 'Unknown error occurred'}\n\`\`\``,
                            },
                        ],
                    }
                })
            }
            
            const allTools = openpiecesTools(mcp, log)
            const enabledControllable = new Set(mcp.enabledTools ?? ALL_CONTROLLABLE_TOOL_NAMES)
            const tools = allTools.filter(t => LOCKED_TOOL_NAMES.includes(t.title) || enabledControllable.has(t.title))
            tools.forEach((tool) => {
                const execute = permissionChecker.wrapExecute({ execute: tool.execute, permission: tool.permission, toolTitle: tool.title })
                server.registerTool(tool.title, { title: tool.title, description: tool.description, inputSchema: tool.inputSchema, annotations: tool.annotations }, (args: Record<string, unknown>) => execute(args))
            })

            registerEmptyResourcesAndPrompts(server)
            return server
        },
    }
}


export function resolvePermissionChecker(_params: { userId: string, projectId: string, log: FastifyBaseLogger }): PermissionChecker {
    return {
        check: () => null,
        wrapExecute: ({ execute }) => execute,
    }
}

async function listFlows(mcp: McpServerSchema, logger: FastifyBaseLogger): Promise<PopulatedFlow[]> {
    const flows = await flowService(logger).list({
        projectIds: [mcp.projectId],
        limit: 1000000,
        cursorRequest: null,
        versionState: FlowVersionState.DRAFT,
        includeTriggerSource: false,
    })
    return flows.data.filter((flow) => flow.version.trigger.type === FlowTriggerType.PIECE && flow.version.trigger.settings.pieceName === MCP_TRIGGER_PIECE_NAME)
}

function mcpPropertyToZod(property: McpProperty): z.ZodTypeAny {
    let schema: z.ZodTypeAny

    switch (property.type) {
        case McpPropertyType.TEXT:
        case McpPropertyType.DATE:
            schema = z.string()
            break
        case McpPropertyType.NUMBER:
            schema = z.number()
            break
        case McpPropertyType.BOOLEAN:
            schema = z.boolean()
            break
        case McpPropertyType.ARRAY:
            schema = z.array(z.string())
            break
        case McpPropertyType.OBJECT:
            schema = z.record(z.string(), z.string())
            break
        default:
            schema = z.unknown()
    }

    if (property.description) {
        schema = schema.describe(property.description)
    }

    return property.required ? schema : schema.nullish()
}

function registerEmptyResourcesAndPrompts(server: McpServer): void {
    server.registerResource(
        '_',
        new ResourceTemplate('openpieces://empty', {
            list: async () => ({ resources: [] }),
        }),
        {},
        async () => ({ contents: [] }),
    )
    server.registerPrompt('_', {}, () => ({ messages: [] }))
}

type PermissionChecker = {
    check: (permission: Permission | undefined, toolTitle: string) => McpToolErrorResult | null
    wrapExecute: (params: { execute: McpToolDefinition['execute'], permission: Permission | undefined, toolTitle: string }) => McpToolDefinition['execute']
}

type McpToolErrorResult = {
    content: Array<{ type: 'text', text: string }>
    isError: boolean
}

type BuildServerRequest = {
    mcp: PopulatedMcpServer
    userId: string
}

type RotateTokenRequest = {
    projectId: string
}

type UpdateParams = {
    status?: McpServerStatus
    projectId: string
    enabledTools?: string[]
}
