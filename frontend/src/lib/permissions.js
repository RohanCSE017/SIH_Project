export const ROLES = {
  PERSONNEL: "personnel",
  COMMANDER: "commander",
  MEDICAL: "medical",
  WELFARE: "welfare",
  ADMIN: "admin",
};

export const canAccessPortal = (role, portal) => {
  if (!role) return false;
  return role === portal;
};

// Log audit events
export const logAuditEvent = (action, resource, role, details) => {
  const event = {
    timestamp: new Date().toISOString(),
    action,
    resource,
    role,
    details,
  };
  
  // Store in localStorage for prototype audit ledger
  const currentLedger = JSON.parse(localStorage.getItem("sankalp_audit_ledger") || "[]");
  currentLedger.unshift(event);
  localStorage.setItem("sankalp_audit_ledger", JSON.stringify(currentLedger));
  console.log("Audit Event Logged:", event);
};

// Data stripping layer
export const stripPersonnelData = (data, role) => {
  if (!data) return data;
  const isArray = Array.isArray(data);
  const items = isArray ? data : [data];

  const stripped = items.map(item => {
    switch (role) {
      case ROLES.PERSONNEL:
        // Personnel sees only their own self-view, handled by filtering to their own ID elsewhere
        // But if they get here, strip things they shouldn't see
        return {
          id: item.id,
          name: item.name,
          unit: item.unit,
          rank: item.rank,
          shift: item.shift,
          sleepHours: item.sleepHours,
          checkInScore: item.checkInScore,
          recommendedAction: item.recommendedAction,
          // Removed: stressScore, riskLevel, hrvMs, rhr, etc.
        };
      
      case ROLES.COMMANDER:
        // Commander sees only aggregates. If individual data is passed, strip sensitive info.
        return {
          id: item.id, // pseudonymous anyway
          name: "Masked ID " + item.id,
          rank: "Rank Masked",
          unit: item.unit,
          riskLevel: item.riskLevel, // for aggregate counting only
          recommendedAction: item.recommendedAction, // for SLA metrics
          burnoutProb: item.burnoutProb,
          // Removed: biometrics, welfare text
        };

      case ROLES.MEDICAL:
        // Medical officer sees medical-relevant data, but no welfare text or domestic details
        return {
          id: item.id,
          name: item.name || "Patient",
          rank: item.rank || "Personnel",
          unit: item.unit,
          riskLevel: item.riskLevel,
          stressScore: item.stressScore,
          sleepHours: item.sleepHours,
          rhr: item.rhr,
          hrvMs: item.hrvMs,
          consecutiveShifts: item.consecutiveShifts,
          recommendedAction: item.recommendedAction,
          burnoutProb: item.burnoutProb,
          // Removed: grievance text, welfare details
        };

      case ROLES.WELFARE:
        // Welfare officer sees welfare cases, masked grievance summaries, cumulative hardship
        return {
          id: item.id,
          name: item.name || "Personnel",
          rank: item.rank || "Rank",
          unit: item.unit,
          riskLevel: item.riskLevel,
          recommendedAction: item.recommendedAction,
          grievanceSummary: item.grievanceSummary || "Masked welfare case summary",
          hardshipScore: item.hardshipScore,
          burnoutProb: item.burnoutProb,
          // Removed: raw biometric telemetry (rhr, hrv), medical notes
        };

      case ROLES.ADMIN:
        // Admin sees no personnel data
        return {};

      default:
        return {};
    }
  });

  return isArray ? stripped : stripped[0];
};
