import { generateTransactions } from "./transactionGenerator";

// Initial in-memory data. Later, mocks/db.ts will copy from here.
const generated = generateTransactions(3000);

export const initialPayments = generated.payments;
export const initialRefunds = generated.refunds;
