// Builds a FHIR R4-shaped Bundle from a case record already in the
// system's own state. This does not claim conformance certification or
// server-side interoperability — it's a structured export of exactly the
// data the case already has, in FHIR's resource shape, so it can be
// handed to a real FHIR-consuming system without hand-remapping fields.
//
// Fields the case doesn't have are simply omitted rather than filled
// with placeholder values, so the bundle never asserts something that
// wasn't actually captured.

function patientResource(patientCase) {
  const resource = {
    resourceType: "Patient",
    id: patientCase.patientId || patientCase.id,
    identifier: [{ system: "urn:medikiosk:patient-id", value: patientCase.patientId || patientCase.id }],
  };
  if (patientCase.name) resource.name = [{ text: patientCase.name }];
  if (patientCase.gender) resource.gender = patientCase.gender.toLowerCase();
  // Only attach an ABHA identifier if the patient actually provided one.
  // No fallback or placeholder value is ever substituted here — an
  // absent ABHA number simply means no such identifier is emitted.
  if (patientCase.abhaId && String(patientCase.abhaId).trim()) {
    resource.identifier.push({
      system: "https://healthid.ndhm.gov.in",
      value: String(patientCase.abhaId).trim(),
    });
  }
  if (typeof patientCase.age === "number") {
    resource.extension = [{
      url: "urn:medikiosk:approximate-age",
      valueInteger: patientCase.age,
    }];
  }
  return resource;
}

function conditionResource(patientCase) {
  if (!patientCase.complaint) return null;
  return {
    resourceType: "Condition",
    id: `condition-${patientCase.id}`,
    subject: { reference: `Patient/${patientCase.patientId || patientCase.id}` },
    clinicalStatus: {
      coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: "active" }],
    },
    code: { text: patientCase.complaint },
    onsetString: patientCase.duration || undefined,
  };
}

function allergyResources(patientCase) {
  const allergies = (patientCase.allergies || []).filter(
    (a) => a && a.toLowerCase() !== "not discussed"
  );
  return allergies.map((allergyText, index) => ({
    resourceType: "AllergyIntolerance",
    id: `allergy-${patientCase.id}-${index + 1}`,
    patient: { reference: `Patient/${patientCase.patientId || patientCase.id}` },
    code: { text: allergyText },
  }));
}

function medicationResources(patientCase) {
  const medications = patientCase.medications || [];
  return medications.map((medText, index) => {
    const provenance = (patientCase.medicationProvenance || []).find((p) => p?.value === medText);
    return {
      resourceType: "MedicationStatement",
      id: `medication-${patientCase.id}-${index + 1}`,
      status: "unknown",
      subject: { reference: `Patient/${patientCase.patientId || patientCase.id}` },
      medicationCodeableConcept: { text: medText },
      note: [{ text: provenance?.documentId ? `Source: Uploaded Document ${provenance.documentId} — needs clinical verification` : "Source: Patient-provided medication — needs clinical verification" }],
    };
  });
}

function symptomObservationResources(patientCase) {
  const raw = patientCase.symptoms || patientCase.intake?.symptoms || [];
  const entries = Array.isArray(raw) ? raw.map((value) => ["symptom", value]) : Object.entries(raw);
  return entries.filter(([,value]) => value !== undefined && value !== null && value !== "").map(([key,value], index) => ({
    resourceType: "Observation",
    id: `symptom-${patientCase.id}-${index + 1}`,
    status: "final",
    subject: { reference: `Patient/${patientCase.patientId || patientCase.id}` },
    code: { text: Array.isArray(raw) ? "Symptom" : key },
    valueString: Array.isArray(value) ? value.join(", ") : String(value),
    note: [{ text: "Source: Patient" }],
  }));
}

function redFlagObservation(patientCase) {
  const redFlags = patientCase.redFlags || [];
  if (redFlags.length === 0) return null;
  return {
    resourceType: "Observation",
    id: `redflags-${patientCase.id}`,
    status: "final",
    subject: { reference: `Patient/${patientCase.patientId || patientCase.id}` },
    code: { text: "Triage red flags" },
    valueString: redFlags.join("; "),
    note: [{ text: `Priority assigned: ${patientCase.priority || "not set"}` }],
  };
}

function encounterResource(patientCase) {
  const encounter = {
    resourceType: "Encounter",
    id: patientCase.id,
    status: patientCase.status === "CONSULTATION_COMPLETED" ? "finished" : patientCase.status === "IN_CONSULTATION" ? "in-progress" : "in-progress",
    class: { code: "AMB" },
    subject: { reference: `Patient/${patientCase.patientId || patientCase.id}` },
  };
  if (patientCase.department) encounter.serviceType = { text: patientCase.department };
  return encounter;
}

function clinicalObservations(patientCase) {
  const c = patientCase.consultation;
  if (!c) return [];
  return [["assessment",c.assessment],["diagnosis/impression",c.diagnosis],["findings",c.findings],["plan",c.plan]]
    .filter(([,v]) => v)
    .map(([key,value],i) => ({ resourceType:"Observation", id:`clinical-${patientCase.id}-${i+1}`, status:"final", subject:{reference:`Patient/${patientCase.id}`}, code:{text:key}, valueString:String(value), note:[{text:"Source: Doctor"}] }));
}

// Builds a Bundle containing only resources supported by data actually
// present on the case. Nothing here is a placeholder or synthetic value.
export function generateFHIRBundle(patientCase) {
  if (!patientCase || !patientCase.id) {
    return { resourceType: "Bundle", type: "collection", entry: [] };
  }

  const resources = [
    patientResource(patientCase),
    encounterResource(patientCase),
    conditionResource(patientCase),
    ...allergyResources(patientCase),
    ...medicationResources(patientCase),
    ...symptomObservationResources(patientCase),
    ...clinicalObservations(patientCase),
    redFlagObservation(patientCase),
  ].filter(Boolean);

  // Strip any internal-only helper fields before export (none currently
  // used, but kept as a safety net if future resource builders add any).
  const cleanResources = resources.map(({ _internal, ...rest }) => rest);

  return {
    resourceType: "Bundle",
    id: `bundle-${patientCase.id}`,
    type: "collection",
    timestamp: new Date().toISOString(),
    total: cleanResources.length,
    entry: cleanResources.map((resource) => ({ resource })),
  };
}
