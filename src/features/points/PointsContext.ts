import { createContext, useContext } from 'react';
import type { PointStatus } from './pointsApi';

export interface PointsState {
  status: PointStatus | null;
  refresh: () => Promise<void>;
  notify: (message: string) => void;
}

export const PointsContext = createContext<PointsState>({
  status: null,
  refresh: async () => undefined,
  notify: () => undefined,
});

export const usePoints = (): PointsState => useContext(PointsContext);
