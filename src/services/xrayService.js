// X-ray request + report helpers (prototype, local-only).
// There is no radiology backend: requests live in localStorage and the
// report released by the "radiology desk" is a clearly-labelled SAMPLE PDF
// generated in the browser. A real X-ray must come from a radiology machine/
// department; this module only tracks the request and shares the resulting file.

const KEY = "medikiosk-xray-requests";

export const BODY_PARTS = [
  "Head / Skull", "Neck", "Chest", "Abdomen", "Spine / Back",
  "Left Arm / Shoulder", "Right Arm / Shoulder", "Left Knee / Leg", "Right Knee / Leg",
];

export const loadXrayRequests = () => {
  try { const saved = localStorage.getItem(KEY); return saved ? JSON.parse(saved) : []; } catch { return []; }
};
const saveAll = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };

export const saveXrayRequest = (request) => {
  const list = loadXrayRequests().filter((r) => r.id !== request.id);
  list.push(request);
  saveAll(list);
  return request;
};

export const requestsForCase = (caseId) => loadXrayRequests().filter((r) => r.caseId === caseId);

const ascii = (text) => String(text ?? "").replace(/[^\x20-\x7E]/g, "?").replace(/([\\()])/g, "\\$1");

// Minimal single-page PDF (no dependency). ASCII only, so byte offsets == string lengths.
export function buildSamplePdf(lines) {
  const content = ["BT /F1 14 Tf 50 780 Td 18 TL"]
    .concat(lines.map((line, i) => `${i === 0 ? "" : "T* "}(${ascii(line)}) Tj`))
    .concat(["ET"]).join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((body, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${body}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => { pdf += `${String(o).padStart(10, "0")} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

export function reportFileName(request) {
  const part = (request.bodyPart || "X-ray").split("/")[0].trim().replace(/\s+/g, "-");
  return `Xray-${part}-${request.id}.pdf`;
}

// Returns a Blob for a report: an uploaded file (data URL) or the generated sample.
export function reportBlob(request) {
  if (request.uploadedDataUrl) {
    const [meta, data] = request.uploadedDataUrl.split(",");
    const mime = (meta.match(/data:(.*?);/) || [])[1] || "application/octet-stream";
    const bytes = atob(data);
    const arr = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  return buildSamplePdf([
    "MediKiosk - X-Ray Report (DEMO SAMPLE)",
    "",
    "NOT A REAL RADIOLOGY REPORT. Generated for prototype demonstration only.",
    "",
    `Patient: ${request.patientName || "-"}`,
    `Case ID: ${request.caseId || "-"}`,
    `Request ID: ${request.id}`,
    `Body part: ${request.bodyPart}`,
    `Requested from: ${request.location === "home" ? "Home (booked)" : "Hospital (walk-in)"}`,
    `Released on: ${new Date(request.reportAt || Date.now()).toLocaleString()}`,
    "",
    "Findings: (to be entered by a qualified radiologist in a real deployment)",
  ]);
}

export function openReport(request) {
  const url = URL.createObjectURL(reportBlob(request));
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function downloadReport(request) {
  const url = URL.createObjectURL(reportBlob(request));
  const a = document.createElement("a");
  a.href = url; a.download = reportFileName(request); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
