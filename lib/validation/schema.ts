import { z } from 'zod';

const financialYear = z
  .string()
  .regex(/^\d{4}-\d{2}$/, 'Financial year must look like 2018-19')
  .refine((v) => (Number(v.slice(0, 4)) + 1) % 100 === Number(v.slice(5)), 'Financial year must span consecutive years');

const base = { id: z.string().min(1), filed: z.string().min(1) };
const event = { ...base, financial_year: z.null() };

/** One schema per form. Units and forms are closed lists, so anything unfamiliar is rejected, never guessed. */
export const filingSchema = z.discriminatedUnion('form', [
  z.object({ ...event, form: z.literal('Incorporation'), directors: z.array(z.string()), capital_inr: z.number().nonnegative() }),
  z.object({
    ...base,
    form: z.literal('Accounts'),
    financial_year: financialYear,
    unit: z.enum(['rupees', 'lakhs', 'crores']),
    revenue: z.number().nonnegative(),
    profit: z.number(),
    note: z.string().optional(),
  }),
  z.object({ ...base, form: z.literal('Annual return'), financial_year: financialYear, shareholders: z.number().int().nonnegative() }),
  z.object({ ...event, form: z.literal('Share allotment'), shares: z.number().int().positive(), raised_inr: z.number().nonnegative() }),
  z.object({ ...event, form: z.literal('Loan registered'), lender: z.string(), amount_inr: z.number().nonnegative() }),
  z.object({ ...event, form: z.literal('Loan repaid'), lender: z.string(), amount_inr: z.number().nonnegative() }),
  z.object({ ...event, form: z.literal('Director left'), name: z.string() }),
  z.object({ ...event, form: z.literal('Director joined'), name: z.string() }),
]);

export const fileSchema = z.object({ note: z.string().optional(), company: z.string().min(1), filings: z.array(z.unknown()) });

export type RawFiling = z.infer<typeof filingSchema>;
export type Unit = Extract<RawFiling, { form: 'Accounts' }>['unit'];
