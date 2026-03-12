export type ShiftType = 'T1' | 'T2' | 'T3';

export interface Doctor {
  id: string;
  name: string;
  crm: string;
  specialty: string;
  status: 'available' | 'on-shift' | 'off-duty';
  avatar: string;
  gender: 'M' | 'F';
}

export interface Shift {
  id: string;
  unit: string;
  floor: string;
  type: ShiftType;
  startTime: string;
  endTime: string;
  date: string;
  team: Doctor[];
  status: 'complete' | 'understaffed' | 'stable' | 'reduced';
}

export interface DailyStats {
  date: string;
  hours: number;
}

export interface ShiftDistribution {
  name: string;
  value: number;
  color: string;
}
