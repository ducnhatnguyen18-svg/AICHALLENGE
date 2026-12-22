import type { ModuleId, ParamValues } from './math';
import type { CameraPreset } from './sceneActions';

export interface CameraPose {
  pos: [number, number, number];
  target: [number, number, number];
}

export interface SharedSceneState {
  moduleId: ModuleId;
  params?: ParamValues;
  customFormula?: string;
  cameraPreset?: CameraPreset;
  cameraPose?: CameraPose;
  ghostId?: string;
}

export interface InstructorPreset {
  id: string;
  label: string;
  description: string;
  moduleId: ModuleId;
  params?: ParamValues;
  customFormula?: string;
  camera?: CameraPreset;
  playAnimation?: boolean;
}

export interface InstructorQuizOption {
  id: 'a' | 'b' | 'c' | 'd';
  label: string;
}

export interface InstructorQuizItem {
  id: string;
  question: string;
  options: InstructorQuizOption[];
  correctId: 'a' | 'b' | 'c' | 'd';
  explanation: string;
  commonTrap: string;
  remediationPresetIndex?: number;
}

export interface LectureScriptSection {
  phase: string;
  duration: string;
  talkingPoints: string;
  actionHint?: string;
}

export interface InstructorLecturePack {
  title: string;
  topicSummary: string;
  estimatedMinutes: number;
  presets: InstructorPreset[];
  quiz: InstructorQuizItem[];
  lectureScript: LectureScriptSection[];
}

export interface LivePollOption {
  id: 'a' | 'b' | 'c' | 'd';
  label: string;
  votes: number;
}

export interface LivePollSnapshot {
  id: string;
  question: string;
  options: LivePollOption[];
  totalVotes: number;
  closed: boolean;
  revealAnswer: boolean;
  correctId?: 'a' | 'b' | 'c' | 'd';
  explanation?: string;
  commonTrap?: string;
  remediation?: {
    moduleId: ModuleId;
    params?: ParamValues;
    customFormula?: string;
    camera?: CameraPreset;
    playAnimation?: boolean;
    ghostId?: string;
    label?: string;
  };
  createdAt: number;
  expiresAt: number;
}

export interface PollDiagnosis {
  summary: string;
  likelyMisconception: string;
  teachingTip: string;
  topWrongOptionId?: 'a' | 'b' | 'c' | 'd';
  topWrongPct?: number;
  correctPct?: number;
  source: 'ai' | 'local';
}

export interface StoryboardStep {
  id: string;
  title: string;
  note: string;
  moduleId: ModuleId;
  params?: ParamValues;
  customFormula?: string;
  camera?: CameraPreset;
  playAnimation?: boolean;
  pollQuiz?: InstructorQuizItem;
}
