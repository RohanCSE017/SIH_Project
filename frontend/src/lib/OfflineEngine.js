// AES-GCM Encryption utilities
const generateKey = async (password) => {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits", "deriveKey"]
  );
  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode("sankalp-salt"),
      iterations: 100000,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
};

const encryptData = async (data, key) => {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder();
  const encrypted = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv
    },
    key,
    enc.encode(JSON.stringify(data))
  );
  
  const ivHex = Array.from(iv).map(b => b.toString(16).padStart(2, '0')).join('');
  const encHex = Array.from(new Uint8Array(encrypted)).map(b => b.toString(16).padStart(2, '0')).join('');
  return ivHex + ":" + encHex;
};

const decryptData = async (encryptedStr, key) => {
  const [ivHex, encHex] = encryptedStr.split(':');
  const iv = new Uint8Array(ivHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
  const encBuffer = new Uint8Array(encHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
  
  const decrypted = await window.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: iv
    },
    key,
    encBuffer
  );
  const dec = new TextDecoder();
  return JSON.parse(dec.decode(decrypted));
};

// Fallback Decision-Tree Engine
export const calculateFallbackRisk = (payload) => {
  // Simple heuristic decision tree simulating the ML model
  let score = 2.0; // Base score
  
  if (payload.sleepHours < 5) score += 3.0;
  else if (payload.sleepHours < 6) score += 1.5;
  
  if (payload.consecutiveShifts > 7) score += 2.0;
  else if (payload.consecutiveShifts > 4) score += 1.0;
  
  if (payload.weeklyDutyHours > 60) score += 2.0;
  
  if (payload.pulseCheckTiredness >= 2) score += 2.0;
  
  if (payload.phq9Score > 9) score += 2.0;
  
  score = Math.min(score, 10.0);
  
  let risk_level = "Low";
  if (score >= 7.5) risk_level = "Critical";
  else if (score >= 5.5) risk_level = "High";
  else if (score >= 3.5) risk_level = "Moderate";
  
  return {
    stress_score: score,
    risk_level: risk_level,
    confidence_score: 75.0, // Lower confidence for offline heuristic
    isOfflineFallback: true
  };
};

export const saveToOfflineQueue = async (sessionPin, endpoint, payload) => {
  try {
    const key = await generateKey(sessionPin || "default-offline-pin");
    const record = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      endpoint,
      payload,
      fallbackResult: calculateFallbackRisk(payload)
    };
    
    let queue = [];
    const existing = localStorage.getItem("sankalp_offline_queue");
    if (existing) {
      queue = await decryptData(existing, key);
    }
    
    queue.push(record);
    const encryptedQueue = await encryptData(queue, key);
    localStorage.setItem("sankalp_offline_queue", encryptedQueue);
    
    return record;
  } catch (err) {
    console.error("Offline save failed:", err);
    return null;
  }
};

export const getOfflineQueueCount = async (sessionPin) => {
  try {
    const existing = localStorage.getItem("sankalp_offline_queue");
    if (!existing) return 0;
    const key = await generateKey(sessionPin || "default-offline-pin");
    const queue = await decryptData(existing, key);
    return queue.length;
  } catch (err) {
    return 0;
  }
};

export const syncOfflineQueue = async (sessionPin, apiBaseUrl) => {
  try {
    const existing = localStorage.getItem("sankalp_offline_queue");
    if (!existing) return { success: 0, failed: 0 };
    
    const key = await generateKey(sessionPin || "default-offline-pin");
    const queue = await decryptData(existing, key);
    
    if (queue.length === 0) return { success: 0, failed: 0 };
    
    let successCount = 0;
    let remainingQueue = [];
    
    for (const record of queue) {
      try {
        // Send to backend
        const res = await fetch(`${apiBaseUrl}${record.endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...record.payload, offline_record_id: record.id })
        });
        
        if (res.ok) {
          successCount++;
        } else {
          remainingQueue.push(record);
        }
      } catch (e) {
        remainingQueue.push(record);
      }
    }
    
    if (remainingQueue.length > 0) {
      const encryptedQueue = await encryptData(remainingQueue, key);
      localStorage.setItem("sankalp_offline_queue", encryptedQueue);
    } else {
      localStorage.removeItem("sankalp_offline_queue");
    }
    
    return { success: successCount, failed: remainingQueue.length };
  } catch (err) {
    console.error("Sync failed:", err);
    return { success: 0, failed: 0, error: err.message };
  }
};
