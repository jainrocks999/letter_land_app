import { createContext } from 'react';
import { PurchaseContextValue } from './types';

export const PurchaseContext = createContext<PurchaseContextValue | undefined>(
  undefined,
);