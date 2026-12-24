// Queue positioning logic used when a non-arrived patient's case is
// restored from the archive back into the active queue.
//
// Rationale: a patient who registered remotely, was archived for not
// arriving on time, and then shows up late has already accrued real wait
// time. Sending them to the back of the queue effectively resets that
// wait and treats them worse than a brand-new walk-in. Instead, the
// restored case is placed directly behind whoever is currently being
// consulted (queue slot #2) so they're seen next, without displacing the
// patient already in the room.

export function smartRestoreQueueItem(activeQueue = [], archivedItem) {
  if (!archivedItem) return activeQueue;

  const restoredCase = {
    ...archivedItem,
    status: "PENDING_ADMIN_REVIEW",
    restoredAt: new Date().toISOString(),
    isRestored: true,
  };

  // Avoid duplicate entries if this case is somehow already in the queue.
  const cleanQueue = activeQueue.filter((item) => item.id !== archivedItem.id);

  if (cleanQueue.length === 0) {
    return [restoredCase];
  }

  // cleanQueue[0] is the patient currently in consultation (slot #1).
  // Insert the restored case immediately after them, ahead of everyone
  // else waiting.
  return [cleanQueue[0], restoredCase, ...cleanQueue.slice(1)];
}

// Estimates wait time for each patient in the active queue and flags
// high-priority patients whose projected wait exceeds a target SLA, so
// staff can decide to pull in another doctor or re-sequence the queue.
//
// This is a heuristic based on queue position, not a promise: it assumes
// one patient is already being seen (index 0) and that every other
// consultation takes roughly `consultationRateMinutes`. It's meant to
// surface a warning signal, not to be quoted to patients as an exact ETA.
export function calculateQueueSLA(activeQueue = [], consultationRateMinutes = 10, slaTargetMinutes = 30) {
  return activeQueue.map((patient, index) => {
    // The patient at index 0 is assumed to be in consultation now (no wait).
    // Everyone after them waits for the people ahead of them to finish.
    const estimatedWaitMinutes = index * consultationRateMinutes;
    const isSlaBreach = patient.priority === "HIGH" && estimatedWaitMinutes > slaTargetMinutes;

    return {
      ...patient,
      queuePosition: index + 1,
      estimatedWaitMinutes,
      slaStatus: isSlaBreach ? "SLA_BREACH" : "WITHIN_SLA",
      recommendedAction: isSlaBreach
        ? "Consider reassigning to an available doctor now"
        : "Standard waiting",
    };
  });
}

