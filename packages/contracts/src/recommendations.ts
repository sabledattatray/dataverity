import { z } from 'zod';
import { SamplingInfoSchema } from './profile.js';
import {
  NullPolicySchema,
  QualityDimensionNameSchema,
  RuleOperatorSchema,
  RuleParamsSchema,
  RuleSeveritySchema,
} from './rules.js';

export const RECOMMENDATION_ENGINE_VERSION = '1.0.0' as const;

export const SemanticColumnCategorySchema = z.enum([
  'identifier',
  'customer_identifier',
  'employee_identifier',
  'order_identifier',
  'shipment_identifier',
  'email_address',
  'phone_number',
  'date',
  'timestamp',
  'currency',
  'monetary_amount',
  'quantity',
  'percentage',
  'age',
  'status',
  'category',
  'boolean',
  'geographic_code',
  'free_text_description',
  'unknown',
]);
export type SemanticColumnCategory = z.infer<typeof SemanticColumnCategorySchema>;

export const RecommendationConfidenceSchema = z.enum([
  'high',
  'medium',
  'low',
  'requires_business_confirmation',
]);
export type RecommendationConfidence = z.infer<typeof RecommendationConfidenceSchema>;

export const RecommendationStatusSchema = z.enum([
  'pending',
  'accepted',
  'rejected',
  'modified',
  'already_configured',
  'incompatible',
  'stale',
]);
export type RecommendationStatus = z.infer<typeof RecommendationStatusSchema>;

export const RecommendationMatchingStateSchema = z.enum([
  'exact_equivalent',
  'different_parameters',
  'conflicting_constraint',
  'new',
]);
export type RecommendationMatchingState = z.infer<typeof RecommendationMatchingStateSchema>;

export const RecommendationPreviewSchema = z.object({
  evaluatedCount: z.number().int().nonnegative(),
  passingCount: z.number().int().nonnegative(),
  failingCount: z.number().int().nonnegative(),
  isExact: z.boolean(),
  expression: z.string().optional(),
  disclosure: z.string(),
});
export type RecommendationPreview = z.infer<typeof RecommendationPreviewSchema>;

export const SemanticColumnClassificationSchema = z.object({
  columnName: z.string().min(1),
  category: SemanticColumnCategorySchema,
  evidence: z.array(z.string()),
  inferredObservationOnly: z.literal(true),
});
export type SemanticColumnClassification = z.infer<typeof SemanticColumnClassificationSchema>;

export const RuleRecommendationSchema = z.object({
  id: z.string().min(1),
  engineVersion: z.literal(RECOMMENDATION_ENGINE_VERSION),
  ruleName: z.string().min(1),
  description: z.string().min(1),
  targetColumns: z.array(z.string().min(1)).min(1),
  operator: RuleOperatorSchema,
  params: RuleParamsSchema.default({}),
  suggestedSeverity: RuleSeveritySchema,
  suggestedNullPolicy: NullPolicySchema,
  dimension: QualityDimensionNameSchema,
  confidence: RecommendationConfidenceSchema,
  confidenceReasons: z.array(z.string()),
  semanticCategory: SemanticColumnCategorySchema,
  evidence: z.array(z.string()).min(1),
  analysisScope: SamplingInfoSchema,
  observedCoverage: z.number().min(0).max(1),
  explanation: z.string().min(1),
  knownLimitations: z.array(z.string()),
  requiresBusinessConfirmation: z.boolean(),
  confirmationPrompt: z.string(),
  status: RecommendationStatusSchema,
  matchingState: RecommendationMatchingStateSchema.optional(),
  matchingReason: z.string().optional(),
  originalRuleName: z.string().optional(),
  originalDescription: z.string().optional(),
  preview: RecommendationPreviewSchema.optional(),
});
export type RuleRecommendation = z.infer<typeof RuleRecommendationSchema>;

export const RecommendationRunResultSchema = z.object({
  engineVersion: z.literal(RECOMMENDATION_ENGINE_VERSION),
  datasetId: z.string().min(1),
  datasetFingerprint: z.string().min(1),
  analysisScope: SamplingInfoSchema,
  durationMs: z.number().nonnegative(),
  columnClassifications: z.array(SemanticColumnClassificationSchema),
  recommendations: z.array(RuleRecommendationSchema),
  limitations: z.array(z.string()),
});
export type RecommendationRunResult = z.infer<typeof RecommendationRunResultSchema>;
