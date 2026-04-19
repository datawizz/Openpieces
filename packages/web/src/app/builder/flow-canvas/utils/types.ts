import {
  FlowAction,
  StepLocationRelativeToParent,
  FlowTrigger,
  Note,
} from '@openpieces/shared';
import { Edge } from '@xyflow/react';

export enum OpNodeType {
  STEP = 'STEP',
  ADD_BUTTON = 'ADD_BUTTON',
  BIG_ADD_BUTTON = 'BIG_ADD_BUTTON',
  GRAPH_END_WIDGET = 'GRAPH_END_WIDGET',
  GRAPH_START_WIDGET = 'GRAPH_START_WIDGET',
  /**Used for calculating the loop graph width */
  LOOP_RETURN_NODE = 'LOOP_RETURN_NODE',
  NOTE = 'NOTE',
}
export type OpBoundingBox = {
  width: number;
  height: number;
  left: number;
  right: number;
};

export type OpStepNode = {
  id: string;
  type: OpNodeType.STEP;
  position: {
    x: number;
    y: number;
  };
  data: {
    step: FlowAction | FlowTrigger;
  };
  selectable?: boolean;
  style?: React.CSSProperties;
  draggable?: boolean;
};

export type OpNoteNode = {
  id: string;
  type: OpNodeType.NOTE;
  position: {
    x: number;
    y: number;
  };
  data: Pick<Note, 'content' | 'ownerId' | 'color' | 'size'>;
};

export type OpLoopReturnNode = {
  id: string;
  type: OpNodeType.LOOP_RETURN_NODE;
  position: {
    x: number;
    y: number;
  };
  data: Record<string, never>;
  selectable?: boolean;
};

export type OpButtonData = {
  edgeId: string;
} & (
  | {
      parentStepName: string;
      stepLocationRelativeToParent:
        | StepLocationRelativeToParent.AFTER
        | StepLocationRelativeToParent.INSIDE_LOOP;
    }
  | {
      parentStepName: string;
      stepLocationRelativeToParent: StepLocationRelativeToParent.INSIDE_BRANCH;
      branchIndex: number;
    }
);

export type OpBigAddButtonNode = {
  id: string;
  type: OpNodeType.BIG_ADD_BUTTON;
  position: {
    x: number;
    y: number;
  };
  data: OpButtonData;
  selectable?: boolean;
  style?: React.CSSProperties;
};

export type OpGraphEndNode = {
  id: string;
  type: OpNodeType.GRAPH_END_WIDGET;
  position: {
    x: number;
    y: number;
  };
  data: {
    showWidget?: boolean;
  };
  selectable?: boolean;
};

export type OpNode =
  | OpStepNode
  | OpGraphEndNode
  | OpBigAddButtonNode
  | OpLoopReturnNode
  | OpNoteNode;

export enum OpEdgeType {
  STRAIGHT_LINE = 'OpStraightLineEdge',
  LOOP_START_EDGE = 'OpLoopStartEdge',
  LOOP_CLOSE_EDGE = 'OpLoopCloseEdge',
  LOOP_RETURN_EDGE = 'OpLoopReturnEdge',
  ROUTER_START_EDGE = 'OpRouterStartEdge',
  ROUTER_END_EDGE = 'OpRouterEndEdge',
}

export type OpStraightLineEdge = Edge & {
  type: OpEdgeType.STRAIGHT_LINE;
  data: {
    drawArrowHead: boolean;
    hideAddButton?: boolean;
    parentStepName: string;
  };
};

export type OpLoopStartEdge = Edge & {
  type: OpEdgeType.LOOP_START_EDGE;
  data: {
    isLoopEmpty: boolean;
  };
};

export type OpLoopCloseEdge = Edge & {
  type: OpEdgeType.LOOP_CLOSE_EDGE;
};

export type OpLoopReturnEdge = Edge & {
  type: OpEdgeType.LOOP_RETURN_EDGE;
  data: {
    parentStepName: string;
    isLoopEmpty: boolean;
    drawArrowHeadAfterEnd: boolean;
    verticalSpaceBetweenReturnNodeStartAndEnd: number;
  };
};

export type OpRouterStartEdge = Edge & {
  type: OpEdgeType.ROUTER_START_EDGE;
  data: {
    isBranchEmpty: boolean;
    label: string;
    drawHorizontalLine: boolean;
    drawStartingVerticalLine: boolean;
  } & {
    stepLocationRelativeToParent: StepLocationRelativeToParent.INSIDE_BRANCH;
    branchIndex: number;
  };
};

export type OpRouterEndEdge = Edge & {
  type: OpEdgeType.ROUTER_END_EDGE;
  data: {
    drawHorizontalLine: boolean;
    verticalSpaceBetweenLastNodeInBranchAndEndLine: number;
  } & (
    | {
        routerOrBranchStepName: string;
        drawEndingVerticalLine: true;
        isNextStepEmpty: boolean;
      }
    | {
        drawEndingVerticalLine: false;
      }
  );
};

export type OpEdge =
  | OpLoopStartEdge
  | OpLoopReturnEdge
  | OpStraightLineEdge
  | OpRouterStartEdge
  | OpRouterEndEdge;
export type OpGraph = {
  nodes: OpNode[];
  edges: OpEdge[];
};
