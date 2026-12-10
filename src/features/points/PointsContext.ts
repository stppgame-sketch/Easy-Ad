import { createContext, useContext } from 'react';
import type { AttendanceStatus, PointStatus } from './pointsApi';

export interface PointsState {
  status: PointStatus | null;
  attendance: AttendanceStatus | null;
  checking: boolean;
  refresh: () => Promise<void>;
  notify: (message: string) => void;
  checkIn: () => Promise<void>;
}

export const PointsContext = createContext<PointsState>({
  status: null,
  attendance: null,
  checking: false,
  refresh: async () => undefined,
  notify: () => undefined,
  checkIn: async () => undefined,
});

export const usePoints = (): PointsState => useContext(PointsContext);
