export type LenderRow = {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  zone?: string;
  profilePhotoUrl?: string;
  isActive: boolean;
  documentId?: string;
  address?: string;
  vehicleType?: string;
  vehiclePlate?: string;
  startDate?: string;
  // Stats
  rankingScore?: number;
  // Location
  latitude?: number;
  longitude?: number;
  lastLocationAt?: string;
  // Device Status
  batteryLevel?: number;
  isOnline?: boolean;
  deviceStatusUpdatedAt?: string;
};

export type ClientRow = {
  id: string;
  fullName: string;
  nationalId: string;
  phonePrimary: string;
  status: string;
  barrio: string;
  ciudad: string;
  // ... other fields
};

export type DashboardOverview = {
  totalPrestado: number;
  totalCobrado: number;
  clientesActivos: number;
  prestamosActivos: number;
  tasaPuntualidad: number;
  moraRate: number;
  dineroEnCalle: number;
};

export type RankingLender = {
  id: string;
  fullName: string;
  totalCollected: number;
  rankingScore: number;
};
