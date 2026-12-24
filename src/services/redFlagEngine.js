// Deterministic safety screening; no diagnosis or prescribing.
export function evaluateRedFlags(input = {}) {
  const complaint = String(input.chiefComplaint || input.complaint || "").toLowerCase();
  const answers = Array.isArray(input.answers) ? input.answers : [];
  const vals = [
    ...(input.symptoms || []),
    ...answers.flatMap((a) => {
      if (!a) return [];
      const v = a.value;
      if (v === true) return [a.questionId, a.displayValue || ""];
      if (Array.isArray(v)) return v.concat(a.displayValue || "");
      // Patient-spoken / typed free-text answers are part of the safety screen.
      if (typeof v === "string" && v.trim()) return [v, a.displayValue || "", a.questionId || ""];
      return [];
    }),
  ].map(String).map((v) => v.toLowerCase());
  const severity = String(input.severity || "").toLowerCase();
  const severe = Number(input.painSeverity) >= 7 || /7\s*[-–]?\s*10|severe|तीव्र|खूप जास्त|बहुत तेज|गंभीर/.test(severity);
  const breathlessness = Boolean(input.breathlessness) || vals.some(v => /breathlessness|shortness|difficulty.?breathing|dyspnea|श्वास.{0,18}(त्रास|घेण्या)|सांस.{0,18}(लेने|फूल)|धाप लाग/.test(v));
  const sweating = Boolean(input.sweating) || vals.some(v => /sweating|diaphoresis|घाम|पसीना/.test(v));
  const confusion = Boolean(input.confusion) || vals.some(v => /confusion|drowsy|difficulty.?speaking|weakness.?one.?side|गोंधळ|बेशुद्ध|बेहोश|बोलण्या.{0,12}त्रास|बोलने.{0,12}दिक्कत/.test(v));
  const bleeding = vals.some(v => /active.?bleeding|blood.?in.?vomit|blood.?in.?urine|blood.?or.?mucus|significant.?amount|रक्तस्राव|रक्त.{0,12}(उलटी|लघवी|मूत्र)|खून.{0,12}(उल्टी|पेशाब)|मल.{0,12}रक्त/.test(v));
  const facialSwelling = vals.some(v => /facial.?throat.?swelling|swelling.*face|swelling.*lip|throat.*swelling|चेहरा.{0,12}सूज|ओठ.{0,12}सूज|घसा.{0,12}सूज|गला.{0,12}सूजन|चेहरे.{0,12}सूजन/.test(v));
  const suddenSevereHeadache = vals.some(v => /hd_worst_ever|sudden.?severe.?headache|worst.?headache|अचानक.{0,12}(तीव्र )?डोकेदुखी|अचानक.{0,12}(तेज )?सिरदर्द/.test(v));
  const reasons = [];
  if (complaint.includes("chest") && (breathlessness || sweating || severe)) reasons.push("Chest pain with breathlessness, sweating, or high severity");
  if ((complaint.includes("shortness") || complaint.includes("breath")) && severe) reasons.push("Severe breathlessness reported");
  if (complaint.includes("fever") && (confusion || severe)) reasons.push(confusion ? "Fever with confusion or unusual drowsiness" : "Fever with severe symptoms");
  if (complaint.includes("headache") && (suddenSevereHeadache || confusion)) reasons.push("Headache with a neurological warning sign");
  if (bleeding) reasons.push("Potential significant bleeding reported");
  if (facialSwelling) reasons.push("Potential facial or throat swelling reported");
  const isRedFlag = reasons.length > 0;
  return { priority: isRedFlag ? "HIGH" : "NORMAL", isRedFlag, reasons, recommendedDepartment: isRedFlag && complaint.includes("chest") ? "Cardiology" : "General Medicine", message: isRedFlag ? "Potential warning signs detected — clinical review recommended." : "No safety warning signs detected by the screening rules." };
}
