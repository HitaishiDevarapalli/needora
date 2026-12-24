import { PrismaClient, type Prisma } from '@prisma/client';

// Use PostgreSQL transactions over Supabase's pooler without Prisma model mappings.
const state = globalThis as unknown as { needoraSql?: PrismaClient };

export function getSql(): PrismaClient {
  if (state.needoraSql) return state.needoraSql;
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error('DATABASE_URL is not configured.');
  }
  const connection = new URL(rawUrl);
  connection.searchParams.set('connection_limit', '3');
  connection.searchParams.set('pool_timeout', '15');
  connection.searchParams.set('connect_timeout', '15');
  const client = new PrismaClient({ datasourceUrl: connection.toString() });
  state.needoraSql = client;
  return client;
}

// Verified gateway events must still settle the ledger after an account is suspended.
export async function paymentReconciliationTransaction<T>(customerId:string,operation:(transaction:Prisma.TransactionClient)=>Promise<T>){
  return getSql().$transaction(async transaction=>{
    const customer=await transaction.$queryRaw<Array<{id:string}>>`SELECT id FROM public.customers WHERE id=${customerId}::uuid FOR NO KEY UPDATE`;
    if(!customer.length)throw new Error('Payment owner unavailable.');
    return operation(transaction);
  },{maxWait:15000,timeout:30000});
}

export async function accountTransaction<T>(customerId: string, operation: (transaction: Prisma.TransactionClient) => Promise<T>) {
  return getSql().$transaction(async transaction => {
    const customer = await transaction.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM public.customers WHERE id = ${customerId}::uuid
        AND is_active AND NOT is_deleted FOR NO KEY UPDATE
    `;
    if (!customer.length) throw new Error('An active customer account is required.');
    return operation(transaction);
  }, { maxWait: 15000, timeout: 30000 });
}
