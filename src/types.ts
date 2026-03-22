import { Node, Edge } from 'reactflow';

export interface FlowchartData {
  id?: string;
  title: string;
  nodes: Node[];
  edges: Edge[];
  userId: string;
  createdAt: string;
  updatedAt: string;
  isPublic?: boolean;
}

export interface GeminiFlowResponse {
  nodes: {
    id: string;
    data: { label: string };
    type?: string;
    position: { x: number; y: number };
  }[];
  edges: {
    id: string;
    source: string;
    target: string;
    label?: string;
    animated?: boolean;
  }[];
}
