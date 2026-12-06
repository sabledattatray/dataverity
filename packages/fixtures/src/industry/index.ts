import type { IndustryId, IndustryPackDefinition } from '@dataverity/contracts';
import { BANKING_NBFC_PACK } from './banking.js';
import { ECOMMERCE_RETAIL_PACK } from './ecommerce.js';
import { FINANCE_ACCOUNTING_PACK } from './finance.js';
import { HR_PAYROLL_PACK } from './hr.js';
import { LOGISTICS_PACK } from './logistics.js';
import { POWERBI_MIS_PACK } from './powerbi.js';

export * from './banking.js';
export * from './logistics.js';
export * from './ecommerce.js';
export * from './hr.js';
export * from './finance.js';
export * from './powerbi.js';
export * from './datasets.js';

export const INDUSTRY_PACKS: IndustryPackDefinition[] = [
  BANKING_NBFC_PACK,
  LOGISTICS_PACK,
  ECOMMERCE_RETAIL_PACK,
  HR_PAYROLL_PACK,
  FINANCE_ACCOUNTING_PACK,
  POWERBI_MIS_PACK,
];

export const INDUSTRY_PACK_BY_ID: Record<IndustryId, IndustryPackDefinition> = {
  banking_nbfc: BANKING_NBFC_PACK,
  logistics_supply_chain: LOGISTICS_PACK,
  ecommerce_retail: ECOMMERCE_RETAIL_PACK,
  hr_payroll: HR_PAYROLL_PACK,
  finance_accounting: FINANCE_ACCOUNTING_PACK,
  powerbi_mis: POWERBI_MIS_PACK,
};
