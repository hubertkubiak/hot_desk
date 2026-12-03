export type Role = 'employee' | 'admin';

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
}

export interface Meta {
  today: string;
  maxDate: string;
}

export interface DeskInput {
  code: string;
  floor: number;
  hasMonitor: boolean;
  nearWindow: boolean;
}

export interface Desk extends DeskInput {
  id: number;
  isActive: boolean;
  isAvailable: boolean;
  isMine: boolean;
}

export interface AdminDesk extends DeskInput {
  id: number;
  isActive: boolean;
  futureBookings: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Booking {
  id: number;
  deskId: number;
  userId: number;
  date: string;
  status: 'active' | 'cancelled';
  createdAt: string;
  deskCode: string;
  floor: number;
}

export interface AdminBooking extends Booking {
  userName: string;
  userEmail: string;
}
