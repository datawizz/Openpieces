import { McpServer, McpToolDefinition } from '@openpieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { apAddBranchTool } from './op-add-branch'
import { apAddStepTool } from './op-add-step'
import { apBuildFlowTool } from './op-build-flow'
import { apChangeFlowStatusTool } from './op-change-flow-status'
import { apCreateFlowTool } from './op-create-flow'
import { apCreateTableTool } from './op-create-table'
import { apDeleteBranchTool } from './op-delete-branch'
import { apDeleteRecordsTool } from './op-delete-records'
import { apDeleteStepTool } from './op-delete-step'
import { apDeleteTableTool } from './op-delete-table'
import { apFindRecordsTool } from './op-find-records'
import { apFlowStructureTool } from './op-flow-structure'
import { apGetPiecePropsTool } from './op-get-piece-props'
import { apGetRunTool } from './op-get-run'
import { apInsertRecordsTool } from './op-insert-records'
import { apListAiModelsTool } from './op-list-ai-models'
import { apListConnectionsTool } from './op-list-connections'
import { apListFlowsTool } from './op-list-flows'
import { apListPiecesTool } from './op-list-pieces'
import { apListRunsTool } from './op-list-runs'
import { apListTablesTool } from './op-list-tables'
import { apLockAndPublishTool } from './op-lock-and-publish'
import { apManageFieldsTool } from './op-manage-fields'
import { apManageNotesTool } from './op-manage-notes'
import { apRenameFlowTool } from './op-rename-flow'
import { apRetryRunTool } from './op-retry-run'
import { apSetupGuideTool } from './op-setup-guide'
import { apTestFlowTool } from './op-test-flow'
import { apTestStepTool } from './op-test-step'
import { apUpdateRecordTool } from './op-update-record'
import { apUpdateStepTool } from './op-update-step'
import { apUpdateTriggerTool } from './op-update-trigger'
import { apValidateFlowTool } from './op-validate-flow'
import { apValidateStepConfigTool } from './op-validate-step-config'

export const LOCKED_TOOL_NAMES: string[] = [
    'op_list_flows',
    'op_flow_structure',
    'op_validate_flow',
    'op_list_pieces',
    'op_get_piece_props',
    'op_validate_step_config',
    'op_list_connections',
    'op_list_ai_models',
    'op_list_tables',
    'op_find_records',
    'op_list_runs',
    'op_get_run',
    'op_setup_guide',
]

// NOTE: Keep this list in sync with TOOL_CATEGORIES in
// packages/web/src/app/components/project-settings/mcp-server/utils/mcp-tools-metadata.ts
// Any tool added here must also be added there so it appears in the UI settings panel.
export const ALL_CONTROLLABLE_TOOL_NAMES: string[] = [
    'op_build_flow',
    'op_create_flow',
    'op_rename_flow',
    'op_update_trigger',
    'op_add_step',
    'op_update_step',
    'op_delete_step',
    'op_add_branch',
    'op_delete_branch',
    'op_lock_and_publish',
    'op_change_flow_status',
    'op_manage_notes',
    'op_create_table',
    'op_delete_table',
    'op_manage_fields',
    'op_insert_records',
    'op_update_record',
    'op_delete_records',
    'op_test_flow',
    'op_test_step',
    'op_retry_run',
]

export const openpiecesTools = (mcp: McpServer, log: FastifyBaseLogger): McpToolDefinition[] => [
    apBuildFlowTool(mcp, log),
    apCreateFlowTool(mcp, log),
    apRenameFlowTool(mcp, log),
    apListFlowsTool(mcp, log),
    apFlowStructureTool(mcp, log),
    apValidateFlowTool(mcp, log),
    apListPiecesTool(mcp, log),
    apGetPiecePropsTool(mcp, log),
    apValidateStepConfigTool(mcp, log),
    apListConnectionsTool(mcp, log),
    apUpdateTriggerTool(mcp, log),
    apAddStepTool(mcp, log),
    apUpdateStepTool(mcp, log),
    apDeleteStepTool(mcp, log),
    apAddBranchTool(mcp, log),
    apDeleteBranchTool(mcp, log),
    apLockAndPublishTool(mcp, log),
    apChangeFlowStatusTool(mcp, log),
    apManageNotesTool(mcp, log),
    apListAiModelsTool(mcp, log),
    apListTablesTool(mcp, log),
    apFindRecordsTool(mcp, log),
    apCreateTableTool(mcp, log),
    apDeleteTableTool(mcp, log),
    apManageFieldsTool(mcp, log),
    apInsertRecordsTool(mcp, log),
    apUpdateRecordTool(mcp, log),
    apDeleteRecordsTool(mcp, log),
    apListRunsTool(mcp, log),
    apGetRunTool(mcp, log),
    apTestFlowTool(mcp, log),
    apTestStepTool(mcp, log),
    apRetryRunTool(mcp, log),
    apSetupGuideTool(mcp, log),
]
