export type Role = 'employee' | 'admin';
export type BookingStatus = 'active' | 'cancelled';

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
}

export interface DeskInput {
  code: string;
  floor: number;
  hasMonitor: boolean;
  nearWindow: boolean;
  isActive: boolean;
}

export interface Desk extends DeskInput {
  id: number;
}

export interface Booking {
  id: number;
  deskId: number;
  userId: number;
  date: string;
  status: BookingStatus;
  createdAt: string;
}

export interface BookingWithDesk extends Booking {
  deskCode: string;
  floor: number;
}

export interface AdminBooking extends BookingWithDesk {
  userName: string;
  userEmail: string;
}
