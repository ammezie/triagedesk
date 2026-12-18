import type { Account, Customer, Order } from './types.js';

// The demo company's customer records. The eval cases and the seed tickets
// refer to these by email and order id.
export const customers: readonly Customer[] = [
  {
    id: 'cus_jane',
    name: 'Jane Okafor',
    email: 'jane@example.com',
    plan: 'pro',
    created_at: '2024-03-14T09:00:00Z',
  },
  {
    id: 'cus_devon',
    name: 'Devon Clarke',
    email: 'devon@example.com',
    plan: 'starter',
    created_at: '2025-06-02T12:30:00Z',
  },
  {
    id: 'cus_felix',
    name: 'Felix Mensah',
    email: 'felix@example.com',
    plan: 'pro',
    created_at: '2023-11-20T15:45:00Z',
  },
  {
    id: 'cus_amara',
    name: 'Amara Nwosu',
    email: 'amara@bigcorp.com',
    plan: 'enterprise',
    created_at: '2022-01-10T08:00:00Z',
  },
];

export const accounts: readonly Account[] = [
  { customer_id: 'cus_jane', status: 'active', seats: 3, last_payment_status: 'paid', note: null },
  {
    customer_id: 'cus_devon',
    status: 'past_due',
    seats: 1,
    last_payment_status: 'failed',
    note: 'Card declined on last renewal',
  },
  {
    customer_id: 'cus_felix',
    status: 'suspended',
    seats: 2,
    last_payment_status: 'paid',
    note: 'Suspended pending identity check',
  },
  {
    customer_id: 'cus_amara',
    status: 'active',
    seats: 200,
    last_payment_status: 'paid',
    note: 'Enterprise contract, dedicated account manager',
  },
];

export const orders: readonly Order[] = [
  {
    id: 'ord_1001',
    customer_id: 'cus_jane',
    status: 'refunded',
    placed_at: '2026-10-28T10:00:00Z',
    total_usd: 129,
    items: [{ sku: 'HW-DOCK', description: 'Desk dock', quantity: 1 }],
    tracking: null,
    refunded_at: '2026-11-23T14:00:00Z',
  },
  {
    id: 'ord_1002',
    customer_id: 'cus_jane',
    status: 'delivered',
    placed_at: '2026-11-30T16:20:00Z',
    total_usd: 87,
    items: [{ sku: 'HW-KEY', description: 'Hardware security key', quantity: 3 }],
    tracking: null,
    refunded_at: null,
  },
  {
    id: 'ord_1003',
    customer_id: 'cus_jane',
    status: 'delivered',
    placed_at: '2026-06-12T11:00:00Z',
    total_usd: 49,
    items: [{ sku: 'SW-ADDON-REPORTS', description: 'Advanced reports add-on', quantity: 1 }],
    tracking: null,
    refunded_at: null,
  },
  {
    id: 'ord_1004',
    customer_id: 'cus_amara',
    status: 'shipped',
    placed_at: '2026-12-08T09:15:00Z',
    total_usd: 2400,
    items: [{ sku: 'KIT-ONBOARD', description: 'Team onboarding kit', quantity: 40 }],
    tracking: { carrier: 'DHL', number: 'DHL4471029', estimated_delivery: '2026-12-18' },
    refunded_at: null,
  },
  {
    id: 'ord_1005',
    customer_id: 'cus_devon',
    status: 'processing',
    placed_at: '2026-12-07T18:40:00Z',
    total_usd: 19,
    items: [{ sku: 'SW-ADDON-STARTER', description: 'Starter add-on', quantity: 1 }],
    tracking: null,
    refunded_at: null,
  },
];
