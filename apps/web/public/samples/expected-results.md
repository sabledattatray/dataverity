# Expected Results — `retail_orders_synthetic.csv`

Run interactively in browser: <https://dataverity.dattasable.com/workspace?demo=retail-orders>

## Profiling Expectations (EXACT Mode)
- **Rows:** 12 | **Columns:** 8 | **Total Cells:** 96
- **Null Cells:** 3 (`customer_name` row 7, `quantity` `"NULL"`, `order_date` `"NA"`)
- **Whitespace-Only Blank Cells:** 1 (`customer_name` `"   "`)
- **Non-Null Completeness:** `96.88%` (`(96 - 3) / 96 = 96.875%`)
- **Non-Null & Non-Blank Completeness:** `95.83%` (`(96 - 4) / 96 = 95.8333...%`)
- **Duplicate Row Groups:** 1 (`ORD-0002` appears twice; 1 excess duplicate row)
- **Invalid Date Cells:** 1 (`2026-02-30`)
- **`customer_code` Type:** `string` (leading zeros preserved)

## Sales Starter Rule Pack Expectations (`pack-sales-starter` v1.0.0)
- **Composite Score:** `87.96%` (`87.96296296296298%`)
- **Release Decision:** `RELEASE BLOCKED` (1 critical failure, 3 error failures)
- **Dimensions:** Completeness `83.33%` (`10/12`), Validity `88.89%` (`32/36`), Uniqueness `91.67%` (`11/12`); Consistency / Freshness / Accuracy `N/A`
