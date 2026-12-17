export type Plan = 'starter' | 'pro' | 'enterprise';
export type AccountStatus = 'active' | 'past_due' | 'suspended';
export type OrderStatus = 'processing' | 'shipped' | 'delivered' | 'refunded' | 'cancelled';

export interface Customer {
  id: string;
  name: string;
  email: string;
  plan: Plan;
  created_at: string;
}

export interface Account {
  customer_id: string;
  status: AccountStatus;
  seats: number;
  last_payment_status: 'paid' | 'failed' | 'refunded';
  note: string | null;
}

export interface OrderItem {
  sku: string;
  description: string;
  quantity: number;
}

export interface Order {
  id: string;
  customer_id: string;
  status: OrderStatus;
  placed_at: string;
  total_usd: number;
  items: OrderItem[];
  tracking: { carrier: string; number: string; estimated_delivery: string } | null;
  refunded_at: string | null;
}
