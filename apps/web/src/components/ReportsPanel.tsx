import React, { useState } from 'react';
import { FileCode2, FileSpreadsheet, FileText } from 'lucide-react';
import type {
  Profile,
  QualityScorecard,
  ReconcileResult,
  ReportModel,
  RunSnapshot,
} from '@dataverity/contracts';
import {
  exportIssuesCsv,
  exportReportHtml,
  exportReportJson,
  exportReportMarkdown,
  generateExecutivePdf,
} from '@dataverity/reports';
import { Button, Status } from '@dataverity/ui';
import rootPkg from '../../../../package.json';

export interface ReportsPanelProps {
  datasetName: string;
  datasetFingerprint: string;
  profile: Profile;
  runSnapshot: RunSnapshot | null;
  scorecard: QualityScorecard | null;
  reconciliation: ReconcileResult | null;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ReportsPanel({
  datasetName,
  datasetFingerprint,
  profile,
  runSnapshot,
  scorecard,
  reconciliation,
}: ReportsPanelProps) {
  const [maskSamples, setMaskSamples] = useState(true);
  const [generating, setGenerating] = useState(false);

  const buildModel = (): ReportModel => ({
    id: `rpt_${Date.now()}`,
    reportVersion: '1.0.0',
    createdAt: new Date().toISOString(),
    appVersion: rootPkg.version,
    engineVersion: profile.engineVersion,
    datasetName,
    datasetFingerprint,
    profile,
    ...(runSnapshot ? { runSnapshot } : {}),
    ...(scorecard ? { scorecard } : {}),
    ...(reconciliation ? { reconciliation } : {}),
    redactionConfig: { maskSampleValues: maskSamples },
    limitationsNote:
      'Processed locally in browser Web Workers. Metrics reflect the evaluated dataset and configured rules.',
  });

  const baseName = datasetName.replace(/\.[^.]+$/, '') || 'dataverity_report';

  const handleDownloadPdf = async () => {
    setGenerating(true);
    try {
      const pdfBytes = await generateExecutivePdf(buildModel());
      const copy = new Uint8Array(pdfBytes.byteLength);
      copy.set(pdfBytes);
      downloadBlob(new Blob([copy], { type: 'application/pdf' }), `${baseName}_report.pdf`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold">Evidence Reports &amp; Exports</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              All exports consume a single validated ReportModel with zero hardcoded calculations.
            </p>
          </div>
          <Status
            tone={maskSamples ? 'success' : 'warning'}
            label={maskSamples ? 'Sample Values Masked' : 'Raw Samples Included'}
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={maskSamples}
            onChange={(e) => setMaskSamples(e.target.checked)}
          />
          <span>Mask failure sample cell values in exported reports (recommended)</span>
        </label>

        <div className="flex flex-wrap gap-3 pt-2">
          <Button onClick={() => void handleDownloadPdf()} disabled={generating}>
            <FileText className="w-4 h-4" aria-hidden={true} />
            <span>{generating ? 'Generating PDF...' : 'Download Executive PDF (A4)'}</span>
          </Button>

          <Button
            variant="secondary"
            onClick={() =>
              downloadBlob(
                new Blob([exportReportJson(buildModel())], { type: 'application/json' }),
                `${baseName}_report.json`
              )
            }
          >
            <FileCode2 className="w-4 h-4" aria-hidden={true} />
            <span>Download JSON</span>
          </Button>

          <Button
            variant="secondary"
            onClick={() =>
              downloadBlob(
                new Blob([exportIssuesCsv(buildModel())], { type: 'text/csv;charset=utf-8' }),
                `${baseName}_issues.csv`
              )
            }
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden={true} />
            <span>Download Issues CSV</span>
          </Button>

          <Button
            variant="secondary"
            onClick={() =>
              downloadBlob(
                new Blob([exportReportMarkdown(buildModel())], { type: 'text/markdown' }),
                `${baseName}_summary.md`
              )
            }
          >
            <span>Download Markdown</span>
          </Button>

          <Button
            variant="secondary"
            onClick={() =>
              downloadBlob(
                new Blob([exportReportHtml(buildModel())], { type: 'text/html' }),
                `${baseName}_report.html`
              )
            }
          >
            <span>Download Accessible HTML</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
