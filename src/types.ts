export interface User {
  id: string;
  name: string;
  role: 'owner' | 'barman' | 'waiter' | 'game' | 'customer';
  password?: string;
}

export interface StoreItem {
  code: string;
  name: string;
  category: string;
  cost: number;
  price: number;
  stock: number;
}

export interface TableItem {
  code: string;
  name: string;
  price: number;
  qty: number;
  source: 'customer' | 'waiter';
}

export interface TableOrder {
  tableId: string;
  status: 'open' | 'closed';
  waiterId: string | null;
  items: TableItem[];
  createdAt: string;
}

export interface DebtItem {
  code: string;
  name: string;
  price: number;
  qty: number;
}

export interface SalesRecord {
  id: string;
  waiterId: string;
  tableId: string;
  items: TableItem[];
  total: number;
  profit: number;
  date: string;
  method?: string;
  bank?: string;
  ref?: string;
}

export interface WaiterRating {
  waiterId: string;
  rating: number;
  customerName: string;
  tableId: number;
  date: string;
}

export interface Complaint {
  firebaseKey?: string;
  waiterId: string;
  waiterName: string;
  itemCode: string;
  itemName: string;
  qty: number;
  date: string;
}

export interface CustomerFeedback {
  tableId: number;
  message: string;
  time: string;
}

export interface Game {
  id: number;
  customerName: string;
  location: number;
  startTime: string;
  endTime?: string;
  minutes?: number;
  cost?: number;
  status: 'active' | 'closed';
}

export interface HotelLocation {
  lat: number | null;
  lng: number | null;
}
