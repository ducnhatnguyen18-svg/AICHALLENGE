export type CustomLabTopic =
  | 'linear-algebra'
  | 'calculus-1'
  | 'calculus-2'
  | 'optimization'
  | 'geometry';

export interface CustomLabParam {
  key: string;
  label: string;
  symbolLatex?: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface CustomLabLegendItem {
  label: string;
  color: string;
}

export type CustomLabElement =
  | {
      type: 'curve2d';
      expr: string;
      xMin?: string;
      xMax?: string;
      color: string;
      label?: string;
      zOffset?: number;
      dashed?: boolean;
      radius?: number;
    }
  | {
      type: 'area2d';
      exprTop: string;
      exprBottom?: string;
      aExpr: string;
      bExpr: string;
      color: string;
      opacity?: number;
      label?: string;
    }
  | {
      type: 'revolution3d';
      expr: string;
      aExpr: string;
      bExpr: string;
      sweepDegExpr?: string;
      color: string;
      opacity?: number;
      label?: string;
    }
  | {
      type: 'surface3d';
      expr: string;
      colorMode?: 'height' | 'solid';
      color?: string;
      opacity?: number;
      wireframe?: boolean;
      contours?: boolean;
      label?: string;
    }
  | {
      type: 'contour3d';
      expr: string;
      levelExpr: string;
      color: string;
      onSurface?: boolean;
      surfaceExpr?: string;
      onFloor?: boolean;
      floorZ?: number;
      label?: string;
    }
  | {
      type: 'parametricCurve3d';
      xExpr: string;
      yExpr: string;
      zExpr: string;
      tMin: number;
      tMax: number;
      color: string;
      radius?: number;
      label?: string;
    }
  | {
      type: 'vector3d';
      origin: [string, string, string];
      end: [string, string, string];
      color: string;
      label?: string;
      radius?: number;
    }
  | {
      type: 'point3d';
      coords: [string, string, string];
      color: string;
      label?: string;
      dropLine?: boolean;
      radius?: number;
    }
  | {
      type: 'plane3d';
      aExpr: string;
      bExpr: string;
      cExpr: string;
      dExpr: string;
      color: string;
      opacity?: number;
      label?: string;
    }
  | {
      type: 'parallelepiped3d';
      v1: [string, string, string];
      v2: [string, string, string];
      v3: [string, string, string];
      color: string;
      opacity?: number;
      label?: string;
    };

export interface CustomLabSceneSpec {
  mode: '2d' | '3d';
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  zClamp?: number;
  camera?: {
    pos: [number, number, number];
    target: [number, number, number];
  };
  elements: CustomLabElement[];
}

export interface CustomLabMetric {
  label: string;
  expr: string;
  kind?: 'expr' | 'integral' | 'revolutionVolume' | 'surfaceArea';
  /** For integral / revolutionVolume metrics */
  aExpr?: string;
  bExpr?: string;
  lowerExpr?: string;
  digits?: number;
  unit?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'accent';
}

export interface CustomLabStep {
  title: string;
  explanation: string;
  latex?: string;
}

export interface CustomLabExercise {
  prompt: string;
  hint: string;
  answerLatex: string;
}

export interface CustomLabSpec {
  id: string;
  title: string;
  topic: CustomLabTopic;
  summary: string;
  problemStatement: string;
  mainFormulaLatex: string;
  intuition: string;
  parameters: CustomLabParam[];
  scene: CustomLabSceneSpec;
  metrics: CustomLabMetric[];
  legend: CustomLabLegendItem[];
  steps: CustomLabStep[];
  similarExercises: CustomLabExercise[];
  createdAt: number;
  source?: 'ai' | 'template';
}

export interface OmniboxSamplePrompt {
  id: string;
  label: string;
  shortDesc: string;
  prompt: string;
}
