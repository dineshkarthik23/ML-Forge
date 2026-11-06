export interface Project {
  id: number;
  name: string;
  userId: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProjectPayload {
  name: string;
  userId: number;
}

// ─── Dataset ───────────────────────────────────────────────────

export interface ColumnInfo {
  name: string;
  dtype: string;
  missing: number;
  missingPercentage: number;
  unique: number;
  statistics?: {
    mean: number;
    std: number;
    min: number;
    max: number;
  };
  topValues?: { value: string; count: number }[];
}

export interface DataQuality {
  duplicateRows: number;
  constantColumns: string[];
  highCardinalityColumns: string[];
  totalMissingValues: number;
}

export interface TargetCandidate {
  column: string;
  problemType: string;
  reason: string;
}

export interface PreprocessingRecommendation {
  column: string;
  action: string;
  method: string;
  reason: string;
}

export interface ProfileJson {
  rows: number;
  columns: number;
  columnNames: string[];
  numericColumns: string[];
  categoricalColumns: string[];
  dataQuality: DataQuality;
  targetCandidates: TargetCandidate[];
  preprocessingRecommendations: PreprocessingRecommendation[];
  columnsInfo: ColumnInfo[];
}

export interface Dataset {
  id: number;
  name: string;
  fileUrl?: string | null;
  rows?: number | null;
  columns?: number | null;
  targetColumn?: string | null;
  problemType?: string | null;
  profileJson?: ProfileJson | null;
  projectId: number;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Preprocessing result ──────────────────────────────────────

export interface PreprocessResult {
  datasetId: number;
  targetColumn: string;
  preprocessing: {
    rows: number;
    columns: number;
    featureNames: string[];
    targetValues: (string | number)[];
    numericInputColumns: string[];
    categoricalInputColumns: string[];
    data: Record<string, number>[];
  };
}