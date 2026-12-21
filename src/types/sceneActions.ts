import type { ModuleId } from './math';

export type CameraPreset = 'default' | 'top' | 'front';

export interface SceneActionPayload {
  moduleId?: ModuleId;
  params?: Record<string, number>;
  customFormula?: string;
  camera?: CameraPreset;
  playAnimation?: boolean;
  resetAnimationStart?: boolean;
  summary?: string;
}

export interface SceneActionCommand extends SceneActionPayload {
  id: number;
}
