export type ConfirmationStatus = 'confirmed' | 'pending' | 'declined';

export interface Guest {
  id: string;
  group: string;
  orderNumber: string;
  name: string;
  phone: string;
  adults: number;
  boys: number;
  girls: number;
  unspecifiedKids: number;
  status: ConfirmationStatus;
  notes?: string;
  confirmedAt?: string;
}

export interface PartyTotals {
  totalFamilies: number;
  confirmedFamilies: number;
  pendingFamilies: number;
  declinedFamilies: number;
  listedGuests: number;
  listedAdults: number;
  listedBoys: number;
  listedGirls: number;
  listedUnspecifiedKids: number;
  confirmedGuests: number;
  confirmedAdults: number;
  confirmedBoys: number;
  confirmedGirls: number;
  confirmedUnspecifiedKids: number;
}
