export type ToolMeta = { name: string; description: string };
export type ToolCategory = {
  label: string;
  tools: ToolMeta[];
  locked?: boolean;
};

// NOTE: Keep this list in sync with ALL_CONTROLLABLE_TOOL_NAMES and LOCKED_TOOL_NAMES in
// packages/server/api/src/app/mcp/tools/index.ts
// Any tool added to the backend index must also be added here so it appears in the UI settings panel.
export const TOOL_CATEGORIES: ToolCategory[] = [
  {
    label: 'Discovery',
    locked: true,
    tools: [
      {
        name: 'op_list_flows',
        description: 'List all flows in the current project',
      },
      {
        name: 'op_flow_structure',
        description:
          'Get the structure of a flow: step tree, configuration status, and valid insert locations',
      },
      {
        name: 'op_validate_flow',
        description:
          'Validate a flow for structural issues without publishing — checks step validity, template references, and empty branches',
      },
      {
        name: 'op_list_pieces',
        description:
          'List pieces with actions and triggers — required before adding or updating steps',
      },
      {
        name: 'op_get_piece_props',
        description:
          'Get detailed property schema for a specific piece action or trigger',
      },
      {
        name: 'op_validate_step_config',
        description:
          'Validate step configuration before applying — returns field-level errors without modifying any flow',
      },
      {
        name: 'op_list_connections',
        description:
          'List OAuth/app connections in the project — required before adding steps that need auth',
      },
      {
        name: 'op_list_ai_models',
        description: 'List configured AI providers and their available models',
      },
      {
        name: 'op_list_tables',
        description: 'List all tables and their fields in the current project',
      },
      {
        name: 'op_find_records',
        description: 'Query records from a table with optional filtering',
      },
      {
        name: 'op_list_runs',
        description: 'List recent flow runs with optional filters',
      },
      {
        name: 'op_get_run',
        description:
          'Get detailed results of a flow run including step outputs and errors',
      },
      {
        name: 'op_setup_guide',
        description:
          'Get instructions for setting up connections or AI providers',
      },
    ],
  },
  {
    label: 'Flow Management',
    tools: [
      {
        name: 'op_create_flow',
        description: 'Create a new flow',
      },
      {
        name: 'op_rename_flow',
        description: 'Rename an existing flow',
      },
      {
        name: 'op_change_flow_status',
        description: 'Enable or disable a flow',
      },
      {
        name: 'op_lock_and_publish',
        description: 'Publish the current draft of a flow',
      },
    ],
  },
  {
    label: 'Flow Building',
    tools: [
      {
        name: 'op_build_flow',
        description: 'Create a complete flow in one call: trigger + steps',
      },
      {
        name: 'op_update_trigger',
        description: 'Set or update the trigger for a flow',
      },
      {
        name: 'op_add_step',
        description: 'Add a new step to a flow',
      },
      {
        name: 'op_update_step',
        description: "Update an existing step's settings",
      },
      {
        name: 'op_delete_step',
        description: 'Delete a step from a flow',
      },
    ],
  },
  {
    label: 'Router & Branching',
    tools: [
      {
        name: 'op_add_branch',
        description: 'Add a conditional branch to a router step',
      },
      {
        name: 'op_delete_branch',
        description: 'Delete a branch from a router step',
      },
    ],
  },
  {
    label: 'Annotations',
    tools: [
      {
        name: 'op_manage_notes',
        description: 'Add, update, or delete canvas notes on a flow',
      },
    ],
  },
  {
    label: 'Tables',
    tools: [
      {
        name: 'op_create_table',
        description: 'Create a new table with initial fields',
      },
      {
        name: 'op_delete_table',
        description: 'Permanently delete a table and all its data',
      },
      {
        name: 'op_manage_fields',
        description: 'Add, rename, or delete fields on a table',
      },
      {
        name: 'op_insert_records',
        description: 'Insert one or more records into a table',
      },
      {
        name: 'op_update_record',
        description: 'Update specific cells in a record',
      },
      {
        name: 'op_delete_records',
        description: 'Delete records by their IDs',
      },
    ],
  },
  {
    label: 'Testing & Runs',
    tools: [
      {
        name: 'op_test_flow',
        description: 'Test a flow end-to-end and get step-by-step results',
      },
      {
        name: 'op_test_step',
        description: 'Test a single step within a flow',
      },
      {
        name: 'op_retry_run',
        description: 'Retry a failed flow run',
      },
    ],
  },
];

export const ALL_CONTROLLABLE_TOOL_NAMES: string[] = TOOL_CATEGORIES.filter(
  (c) => !c.locked,
).flatMap((c) => c.tools.map((t) => t.name));
