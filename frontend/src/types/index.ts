export type UserRole = 'STUDENT' | 'FACULTY' | 'SUSTAINABILITY_OFFICER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  campusId?: string;
  avatarUrl?: string;
  pushAlerts?: boolean;
  weeklyDigest?: boolean;
  darkMode?: boolean;
  autoIndex?: boolean;
  measurementUnit?: string;
  campus?: Campus;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface Campus {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  country: string;
  totalAreaSqm: number;
  studentCount: number;
  settings?: any;
}

export interface DashboardKPIs {
  energyKwh: number;
  energyTrend: number;
  waterLiters: number;
  waterTrend: number;
  wasteKg: number;
  wasteTrend: number;
  carbonKgCo2e: number;
  carbonTrend: number;
  sustainabilityScore: number;
  period: string;
}

export interface MetricsTrend {
  month: string;
  energy: number;
  water: number;
  waste: number;
  carbon: number;
}

export interface HeatmapData {
  date: string;
  value: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface WasteRecord {
  id: string;
  plasticKg: number;
  paperKg: number;
  foodKg: number;
  eWasteKg: number;
  hazardousKg: number;
  otherKg: number;
  aiClassification?: any;
  disposalRecommendations?: any[];
  recyclingImpactScore: number;
  co2SavedKg: number;
  treesEquivalent: number;
  recordedAt: string;
}

export interface CarbonCalculationInput {
  electricityKwh?: number;
  waterLiters?: number;
  wasteKg?: number;
}

export interface CarbonReport {
  id: string;
  electricityKwh: number;
  waterLiters: number;
  transportCarKm: number;
  transportBusKm: number;
  transportFlightKm: number;
  paperKg: number;
  foodMeatKg: number;
  foodVegKg: number;
  totalCarbonKg: number;
  electricityCarbonKg: number;
  waterCarbonKg: number;
  transportCarbonKg: number;
  wasteCarbonKg: number;
  foodCarbonKg: number;
  aiInsights?: string;
  peerComparison?: any;
  reportMonth: string;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  sessionId?: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  sources?: any[];
  createdAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data: T;
  errorCode?: string;
}

export interface PaginatedResponse<T> {
  content: T[];
  pageable: {
    pageNumber: number;
    pageSize: number;
  };
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface PaginationParams {
  page?: number;
  size?: number;
  sort?: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface LoginRequest {
  email: string;
  password?: string;
}

export interface RegisterRequest {
  email: string;
  password?: string;
  fullName: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword?: string;
}

export interface SendMessageRequest {
  sessionId?: string;
  content: string;
  useRag?: boolean;
}
