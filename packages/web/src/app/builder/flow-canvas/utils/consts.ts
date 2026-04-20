import {
  FLOW_CANVAS_ARC,
  FLOW_CANVAS_HSPACE,
  FLOW_CANVAS_LOOP_VOFFSET,
  FLOW_CANVAS_ROUTER_VOFFSET,
  FLOW_CANVAS_STEP_HEIGHT,
  FLOW_CANVAS_STEP_WIDTH,
  FLOW_CANVAS_VSPACE,
  NoteColorVariant,
} from '@openpieces/shared';

import { OpLoopReturnLineCanvasEdge as OpLoopReturnCanvasEdge } from '../edges/loop-return-edge';
import { OpLoopStartLineCanvasEdge as OpLoopStartCanvasEdge } from '../edges/loop-start-edge';
import { OpRouterEndCanvasEdge } from '../edges/router-end-edge';
import { OpRouterStartCanvasEdge } from '../edges/router-start-edge';
import { OpStraightLineCanvasEdge } from '../edges/straight-line-edge';
import { OpBigAddButtonCanvasNode } from '../nodes/big-add-button-node';
import OpGraphEndWidgetNode from '../nodes/flow-end-widget-node';
import OpLoopReturnCanvasNode from '../nodes/loop-return-node';
import { OpNoteCanvasNode } from '../nodes/note-node';
import { OpStepCanvasNode } from '../nodes/step-node';

import { OpEdgeType, OpNodeType } from './types';

const ARC_LENGTH = FLOW_CANVAS_ARC;
const ARC_LEFT = `a${ARC_LENGTH},${ARC_LENGTH} 0 0,0 -${ARC_LENGTH},${ARC_LENGTH}`;
const ARC_RIGHT = `a${ARC_LENGTH},${ARC_LENGTH} 0 0,1 ${ARC_LENGTH},${ARC_LENGTH}`;
const ARC_LEFT_DOWN = `a${ARC_LENGTH},${ARC_LENGTH} 0 0,1 -${ARC_LENGTH},${ARC_LENGTH}`;
const ARC_RIGHT_DOWN = `a${ARC_LENGTH},${ARC_LENGTH} 0 0,0 ${ARC_LENGTH},${ARC_LENGTH}`;
const ARC_RIGHT_UP = `a${ARC_LENGTH},${ARC_LENGTH} 0 0,1 -${ARC_LENGTH},-${ARC_LENGTH}`;
const ARC_LEFT_UP = `a-${ARC_LENGTH},-${ARC_LENGTH} 0 0,0 ${ARC_LENGTH},-${ARC_LENGTH}`;
const ARROW_DOWN = 'm6 -6 l-6 6 m-6 -6 l6 6';
const VERTICAL_SPACE_BETWEEN_STEP_AND_LINE = 7;
const VERTICAL_SPACE_BETWEEN_STEPS = FLOW_CANVAS_VSPACE;
const VERTICAL_OFFSET_BETWEEN_LOOP_AND_CHILD = FLOW_CANVAS_LOOP_VOFFSET;
const LABEL_HEIGHT = 30;
const LABEL_VERTICAL_PADDING = 12;
const STEP_DRAG_OVERLAY_WIDTH = 75;
const STEP_DRAG_OVERLAY_HEIGHT = 75;
const NOTE_CREATION_OVERLAY_WIDTH = 150;
const NOTE_CREATION_OVERLAY_HEIGHT = 150;
const VERTICAL_OFFSET_BETWEEN_ROUTER_AND_CHILD = FLOW_CANVAS_ROUTER_VOFFSET;
const LINE_WIDTH = 1.5;
const DRAGGED_STEP_TAG = 'dragged-step';
const DRAGGED_NOTE_TAG = 'dragged-note';
const HORIZONTAL_SPACE_BETWEEN_NODES = FLOW_CANVAS_HSPACE;
const OP_NODE_SIZE: Record<
  Exclude<OpNodeType, OpNodeType.GRAPH_START_WIDGET | OpNodeType.NOTE>,
  { height: number; width: number }
> = {
  [OpNodeType.BIG_ADD_BUTTON]: {
    height: 50,
    width: 50,
  },
  [OpNodeType.ADD_BUTTON]: {
    height: 20,
    width: 20,
  },
  [OpNodeType.STEP]: {
    height: FLOW_CANVAS_STEP_HEIGHT,
    width: FLOW_CANVAS_STEP_WIDTH,
  },
  [OpNodeType.LOOP_RETURN_NODE]: {
    height: FLOW_CANVAS_STEP_HEIGHT,
    width: FLOW_CANVAS_STEP_WIDTH,
  },
  [OpNodeType.GRAPH_END_WIDGET]: {
    height: 0,
    width: 0,
  },
};

const doesNodeAffectBoundingBoxWidth: (
  type: OpNodeType,
) => type is
  | OpNodeType.BIG_ADD_BUTTON
  | OpNodeType.STEP
  | OpNodeType.LOOP_RETURN_NODE = (type) =>
  type === OpNodeType.BIG_ADD_BUTTON ||
  type === OpNodeType.STEP ||
  type === OpNodeType.LOOP_RETURN_NODE;
export const flowCanvasConsts = {
  ARC_LENGTH,
  ARC_LEFT,
  ARC_RIGHT,
  ARC_LEFT_DOWN,
  ARC_RIGHT_DOWN,
  VERTICAL_OFFSET_BETWEEN_LOOP_AND_CHILD,
  OP_NODE_SIZE,
  VERTICAL_SPACE_BETWEEN_STEP_AND_LINE,
  ARROW_DOWN,
  VERTICAL_SPACE_BETWEEN_STEPS,
  ARC_RIGHT_UP,
  LINE_WIDTH,
  LABEL_HEIGHT,
  ARC_LEFT_UP,
  VERTICAL_OFFSET_BETWEEN_ROUTER_AND_CHILD,

  doesNodeAffectBoundingBox: doesNodeAffectBoundingBoxWidth,
  edgeTypes: {
    [OpEdgeType.STRAIGHT_LINE]: OpStraightLineCanvasEdge,
    [OpEdgeType.LOOP_START_EDGE]: OpLoopStartCanvasEdge,
    [OpEdgeType.LOOP_RETURN_EDGE]: OpLoopReturnCanvasEdge,
    [OpEdgeType.ROUTER_START_EDGE]: OpRouterStartCanvasEdge,
    [OpEdgeType.ROUTER_END_EDGE]: OpRouterEndCanvasEdge,
  },
  nodeTypes: {
    [OpNodeType.STEP]: OpStepCanvasNode,
    [OpNodeType.LOOP_RETURN_NODE]: OpLoopReturnCanvasNode,
    [OpNodeType.BIG_ADD_BUTTON]: OpBigAddButtonCanvasNode,
    [OpNodeType.GRAPH_END_WIDGET]: OpGraphEndWidgetNode,
    [OpNodeType.NOTE]: OpNoteCanvasNode,
  },
  DRAGGED_STEP_TAG,
  DRAGGED_NOTE_TAG,
  HORIZONTAL_SPACE_BETWEEN_NODES,
  HANDLE_STYLING: { opacity: 0, cursor: 'default' },
  LABEL_VERTICAL_PADDING,
  STEP_DRAG_OVERLAY_WIDTH,
  STEP_DRAG_OVERLAY_HEIGHT,
  NOTE_CREATION_OVERLAY_WIDTH,
  NOTE_CREATION_OVERLAY_HEIGHT,
  STEP_CONTEXT_MENU_ATTRIBUTE: 'step-context-menu',
  SELECTION_RECT_CHEVRON_ATTRIBUTE: 'selection-rect-chevron',
  NODE_SELECTION_RECT_CLASS_NAME: 'react-flow__nodesselection-rect',
  SIDEBAR_ANIMATION_DURATION: 200,
  DEFAULT_NOTE_CONTENT: '<br>',
  DEFAULT_NOTE_COLOR: NoteColorVariant.BLUE,
  BUILDER_HEADER_HEIGHT: 60,
};
