import type { AnalysisResult } from '../../shared/schema/result.ts';

/** "umowa.pdf" -> "umowa.insight.json" */
export function jsonFileName(pdfName: string): string {
  return `${pdfName.replace(/\.pdf$/i, '')}.insight.json`;
}

export function toJson(result: AnalysisResult): string {
  return JSON.stringify(result, null, 2);
}

/** Saves the result from the memory of the browser, without another request. */
export function downloadJson(result: AnalysisResult): void {
  const url = URL.createObjectURL(new Blob([toJson(result)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = jsonFileName(result.document.fileName);
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(url); // Safari starts the download a moment after the click
  }, 10_000);
}
