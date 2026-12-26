import type { ProcessInput, SchedulingAlgorithm } from '../engine/cpuScheduling';
import type { PageAlgorithm } from '../engine/pageReplacement';
import type { FitAlgorithm } from '../engine/memoryAllocation';
import type { DiskAlgorithm } from '../engine/diskScheduling';

export type PaperId = 'may-2024' | 'nov-dec-2025';
export type PaperPart = 'A' | 'B' | 'C';

export interface SegmentDef {
  id: number;
  base: number;
  limit: number;
}

export type AnimationConfig =
  | {
      kind: 'segmentation';
      segments: SegmentDef[];
      queries: Array<{ seg: number; offset: number }>;
      note?: string;
    }
  | {
      kind: 'paging';
      mode: 'standard' | 'inverted';
      pageCount?: number;
      frameCount?: number;
      pageSizeBytes?: number;
      pageTable?: Array<{ page: number; frame: number }>;
      logicalAddresses?: number[];
      vmSizeGb?: number;
      pmSizeGb?: number;
      pageSizeKb?: number;
      processSizesKb?: Array<{ name: string; kb: number }>;
    }
  | {
      kind: 'page-replacement';
      algorithm: PageAlgorithm;
      frames: number;
      referenceString: string;
      compareBelady?: boolean;
    }
  | {
      kind: 'cpu';
      algorithm: SchedulingAlgorithm;
      quantum?: number;
      processes: ProcessInput[];
      allowedAlgorithms?: SchedulingAlgorithm[];
    }
  | {
      kind: 'banker';
      mode?: 'safety' | 'detection';
      available: number[];
      allocation: number[][];
      max: number[][];
      requestNote?: string;
    }
  | {
      kind: 'memory-fit';
      algorithm: FitAlgorithm;
      blocks: string;
      requests: string;
    }
  | {
      kind: 'disk';
      algorithm: DiskAlgorithm;
      head: number;
      diskSize: number;
      direction: 'right' | 'left';
      requests: string;
    }
  | {
      kind: 'file-alloc';
      mode: 'io-count' | 'student-os';
      totalBlocks?: number;
      blockSizeKb?: number;
      freeBlocks?: number[];
      files?: Array<{ name: string; kb: number }>;
    }
  | {
      kind: 'producer-consumer';
    };

export interface OfficialQuestion {
  id: string;
  paperId: PaperId;
  paperLabel: 'May 2024' | 'Nov/Dec 2025';
  part: PaperPart;
  number: string; // 'Q1'..'Q20'
  marks: '2M' | '6M' | '12M';
  kl: 'K1' | 'K2' | 'K3' | 'K4' | 'K5';
  co: 'CO1' | 'CO2' | 'CO3' | 'CO4' | 'CO5';
  orGroup?: string; // e.g., 'Q11 or Q12'
  topic: string;
  question: string;
  answerSteps: string[];
  examOutline?: string[];
  verifyNote?: string;
  comparisonTable?: {
    headers: string[];
    rows: string[][];
  };
  finalAnswer?: string;
  diagram?: 'android' | 'os-structures';
  animation?: AnimationConfig;
}
