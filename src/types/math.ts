export type SubjectId =
  | 'linear-algebra'
  | 'calculus-1'
  | 'calculus-2'
  | 'probability-stats';

export type ModuleId =
  | 'la-systems'
  | 'la-transform'
  | 'la-vectors'
  | 'la-orthogonal'
  | 'la-least-squares'
  | 'la-eigen'
  | 'la-svd'
  | 'la-basis'
  | 'c1-derivative'
  | 'c1-riemann'
  | 'c1-revolution'
  | 'c1-taylor'
  | 'c2-surface'
  | 'c2-gradient'
  | 'c2-double-integral'
  | 'c2-extrema'
  | 'prob-events'
  | 'prob-bayes'
  | 'prob-rv1d'
  | 'prob-rv2d'
  | 'prob-distributions'
  | 'prob-sampling'
  | 'prob-estimation'
  | 'prob-hypothesis'
  | 'prob-regression';

export type ParamValues = Record<string, number>;

export type ControlDef =
  | {
      kind: 'slider';
      key: string;
      label: string;
      symbolLatex?: string;
      min: number;
      max: number;
      step: number;
      unit?: string;
      group?: string;
    }
  | {
      kind: 'choice';
      key: string;
      label: string;
      options: { value: number; label: string }[];
      group?: string;
    }
  | {
      kind: 'toggle';
      key: string;
      label: string;
      group?: string;
    };

export interface PresetDef {
  id: string;
  label: string;
  params: Partial<ParamValues>;
}

export interface QuizQuestion {
  question: string;
  questionLatex?: string;
  options: { id: string; label: string; latex?: string }[];
  correctId: string;
  explanation: string;
  explanationLatex?: string;
}

export interface TheoryBlock {
  heading: string;
  body: string;
  latex?: string;
}

export interface WorkedExampleStep {
  label: string;
  content: string;
  latex?: string;
}

export interface WorkedExample {
  id: string;
  problemStatement: string;
  steps: WorkedExampleStep[];
  finalAnswer: string;
}

export interface MisconceptionGhost {
  id: string;
  title: string;
  wrongOptionIds?: string[];
  wrongLabel: string;
  trueLabel: string;
  wrongFormulaLatex: string;
  trueFormulaLatex: string;
  explanation: string;
  deltaMetricLabel: string;
  recommendedParams?: ParamValues;
  recommendedCamera?: 'default' | 'top' | 'front';
}

export interface ModuleDef {
  id: ModuleId;
  subjectId: SubjectId;
  code: string;
  title: string;
  shortTitle: string;
  summary: string;
  mainFormulaLatex: string;
  formulaCaption: string;
  estimatedMinutes: number;
  hasAnimation: boolean;
  animationLabel?: string;
  defaultParams: ParamValues;
  controls: ControlDef[];
  presets: PresetDef[];
  defaultCamera: {
    pos: [number, number, number];
    target: [number, number, number];
  };
  theory: TheoryBlock[];
  intuition: string;
  examTip: string;
  quiz: QuizQuestion;
  legend: { label: string; color: string }[];
  misconceptions?: MisconceptionGhost[];
  workedExamples?: WorkedExample[];
}

export interface SubjectDef {
  id: SubjectId;
  indexLabel: string;
  title: string;
  shortTitle: string;
  englishTitle: string;
  description: string;
  accentHex: string;
  accentSoftBg: string;
  accentTextClass: string;
  accentBorderClass: string;
  imageUrl: string;
  imageAlt: string;
  topicsSummary: string;
}

export interface LiveMetric {
  label: string;
  value: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'accent';
}
