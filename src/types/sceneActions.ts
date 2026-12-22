import type { ModuleId, ParamValues } from './math';

export type CameraPreset = 'default' | 'top' | 'front';

export interface SceneActionPayload {
  moduleId?: ModuleId;
  params?: Record<string, number>;
  customFormula?: string;
  camera?: CameraPreset;
  playAnimation?: boolean;
  resetAnimationStart?: boolean;
  ghostId?: string | null;
  ghostAction?: 'show' | 'hide';
  summary?: string;
}

export interface SceneActionCommand extends SceneActionPayload {
  id: number;
}

export interface SceneSnapshot {
  moduleId: ModuleId;
  params: ParamValues;
  customFormula?: string;
  ghostId?: string | null;
}
