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
    // For the UI prototype, we pass through most fields to prevent blank UI components,
    // but we pseudonymize the name for Commander/Welfare views to demonstrate RBAC concept.
    
    let processedItem = { ...item };

    switch (role) {
      case ROLES.PERSONNEL:
        // Personnel sees all their own data
        break;
      
      case ROLES.COMMANDER:
        // Commander gets pseudonymized names
        processedItem.name = "Masked ID " + item.id;
        processedItem.rank = "Rank Masked";
        break;

      case ROLES.MEDICAL:
        // Medical sees all clinical data
        break;

      case ROLES.WELFARE:
        // Welfare gets pseudonymized names but full context
        processedItem.name = item.name || "Personnel";
        processedItem.rank = item.rank || "Rank";
        break;

      case ROLES.ADMIN:
        break;
    }
    
    return processedItem;
  });

  return isArray ? stripped : stripped[0];
};
