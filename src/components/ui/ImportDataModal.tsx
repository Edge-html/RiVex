import { useRef, useState } from "react";
import { Download, RotateCcw, Upload, AlertCircle, CheckCircle2 } from "lucide-react";
import { Modal } from "./Modal";
import {
  clearImportedRecords,
  loadImportedRecords,
  parseImportedFile,
  SAMPLE_CSV,
  saveImportedRecords,
} from "../../lib/importData";
import type { AnnualRecord } from "../../data/types";

interface ImportDataModalProps {
  open: boolean;
  onClose: () => void;
}

export function ImportDataModal({ open, onClose }: ImportDataModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<AnnualRecord[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string>("");

  const existingImported = loadImportedRecords();

  const handleFile = async (file: File) => {
    const text = await file.text();
    const result = parseImportedFile(text, file.name);
    setFileName(file.name);
    setParsed(result.records);
    setErrors(result.errors);
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rivex-sample-tss.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApply = () => {
    if (parsed.length === 0) return;
    saveImportedRecords(parsed);
    window.location.reload();
  };

  const handleReset = () => {
    clearImportedRecords();
    window.location.reload();
  };

  const totalStations = parsed.reduce((acc, r) => acc + Object.keys(r.values).length, 0);

  return (
    <Modal open={open} onClose={onClose} title="Import Water Quality Data">
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Upload a <strong>CSV</strong> or <strong>JSON</strong> file to add or update TSS
          monitoring records. Imported data is saved locally in your browser and immediately
          updates all maps, charts, and rankings.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
          <span>
            CSV columns: <code className="font-mono text-slate-800">river, year, station, tss</code>
          </span>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="inline-flex items-center gap-1.5 font-medium text-brand-600 hover:text-brand-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download sample CSV
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".csv,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-8 text-center transition-colors hover:border-brand-400 hover:bg-brand-50/40"
        >
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <Upload className="h-5 w-5" />
          </div>
          <div className="text-sm font-medium text-slate-800">
            {fileName ? `Selected: ${fileName}` : "Click to choose a .csv or .json file"}
          </div>
          <div className="text-xs text-slate-500">
            Supports stations K1–K6 (Kematu), T1–T6 (Taplan), S1–S6 (Silway)
          </div>
        </button>

        {errors.length > 0 && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <div className="mb-1 flex items-center gap-1.5 font-semibold">
              <AlertCircle className="h-4 w-4" />
              Validation warnings ({errors.length})
            </div>
            <ul className="list-inside list-disc space-y-0.5">
              {errors.slice(0, 5).map((err, i) => (
                <li key={i}>{err}</li>
              ))}
              {errors.length > 5 && <li>...and {errors.length - 5} more</li>}
            </ul>
          </div>
        )}

        {parsed.length > 0 && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            <div className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Ready to import {totalStations} station measurement{totalStations === 1 ? "" : "s"} across{" "}
              {parsed.length} river-year{parsed.length === 1 ? "" : "s"}.
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          {existingImported.length > 0 ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Default Dataset
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={parsed.length === 0}
              onClick={handleApply}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Import & Apply
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
