import { accounts, customers, orders } from './fixtures.js';
import type { Account, Customer, Order } from './types.js';

// Read-only lookups over the demo company's records. They are async so a real
// CRM or billing API could replace them without changing the tools.

export async function findCustomerByEmail(email: string): Promise<Customer | null> {
  const normalised = email.trim().toLowerCase();
  return customers.find((customer) => customer.email === normalised) ?? null;
}

export async function findCustomerById(id: string): Promise<Customer | null> {
  return customers.find((customer) => customer.id === id) ?? null;
}

export async function listOrdersForCustomer(customerId: string): Promise<Order[]> {
  return orders
    .filter((order) => order.customer_id === customerId)
    .sort((a, b) => b.placed_at.localeCompare(a.placed_at));
}

export async function findOrderById(id: string): Promise<Order | null> {
  return orders.find((order) => order.id === id.trim()) ?? null;
}

export async function findAccount(customerId: string): Promise<Account | null> {
  return accounts.find((account) => account.customer_id === customerId) ?? null;
}
