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

export interface Dataset {
  id: number;
  name: string;
  fileUrl?: string | null;
  rows?: number | null;
  columns?: number | null;
  targetColumn?: string | null;
  problemType?: string | null;
  projectId: number;
  createdAt?: string;
  updatedAt?: string;
}