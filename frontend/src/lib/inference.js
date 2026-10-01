// Offline Inference Engine using exported model weights
export async function loadModelWeights() {
  try {
    const res = await fetch('/model_weights.json');
    if (!res.ok) throw new Error("Failed to load model weights");
    return await res.json();
  } catch (error) {
    console.error("Error loading model weights for offline inference:", error);
    return null;
  }
}

export function predictStressAndRisk(featuresData, modelWeights) {
  if (!modelWeights) return { riskLevel: "Unknown", stressScore: 0, drivers: [] };

  const { features, classes, coef, intercept, scaler_mean, scaler_scale, reg_coef, reg_intercept } = modelWeights;

  // Scale features
  const X = features.map((feat, i) => {
    const val = featuresData[feat] || 0;
    return (val - scaler_mean[i]) / scaler_scale[i];
  });

  // Predict Stress Score (Ridge Regression)
  let stressScore = reg_intercept[0] || reg_intercept;
  const drivers = [];
  
  for (let i = 0; i < X.length; i++) {
    const featureContrib = X[i] * reg_coef[i];
    stressScore += featureContrib;
    
    // Store for waterfall chart
    drivers.push({
      feature: features[i],
      contribution: featureContrib,
      originalValue: featuresData[features[i]]
    });
  }
  
  stressScore = Math.max(0, Math.min(100, stressScore));

  // Predict Risk Level (Logistic Regression Multinomial)
  const classScores = classes.map((cls, cIdx) => {
    let score = intercept[cIdx];
    for (let i = 0; i < X.length; i++) {
      score += X[i] * coef[cIdx][i];
    }
    return score;
  });

  // Softmax to get probabilities (optional, but we just need argmax)
  let maxScore = -Infinity;
  let maxIdx = 0;
  classScores.forEach((score, idx) => {
    if (score > maxScore) {
      maxScore = score;
      maxIdx = idx;
    }
  });

  const riskLevel = classes[maxIdx];

  drivers.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));

  return {
    riskLevel,
    stressScore,
    drivers // Array of objects { feature, contribution, originalValue }
  };
}

export function explainDrivers(drivers) {
  // Generate English and Hindi explanations
  const topDrivers = drivers.slice(0, 3).filter(d => d.contribution > 0); // Only positive contributions increase stress
  
  if (topDrivers.length === 0) {
    return {
      en: "Stress levels are stable. No major contributing factors detected.",
      hi: "तनाव का स्तर स्थिर है। कोई प्रमुख योगदान कारक नहीं पाया गया।"
    };
  }

  const enExplanations = topDrivers.map(d => {
    if (d.feature === 'sleep_hours') return "Low sleep duration";
    if (d.feature === 'consecutive_shifts') return "High number of consecutive shifts";
    if (d.feature === 'night_patrols') return "Frequent night patrols";
    if (d.feature === 'workload_index') return "Elevated workload index";
    if (d.feature === 'days_since_leave') return "Long duration since last leave";
    if (d.feature === 'checkin_scores') return "High self-reported stress in check-ins";
    if (d.feature === 'family_contact_gap_days') return "Lack of recent family contact";
    return d.feature;
  });

  const hiExplanations = topDrivers.map(d => {
    if (d.feature === 'sleep_hours') return "कम नींद";
    if (d.feature === 'consecutive_shifts') return "लगातार अधिक ड्यूटी शिफ्ट";
    if (d.feature === 'night_patrols') return "लगातार रात की गश्त";
    if (d.feature === 'workload_index') return "अधिक कार्यभार";
    if (d.feature === 'days_since_leave') return "पिछली छुट्टी के बाद से लंबा समय";
    if (d.feature === 'checkin_scores') return "स्वयं रिपोर्ट किया गया उच्च तनाव";
    if (d.feature === 'family_contact_gap_days') return "परिवार से संपर्क में कमी";
    return d.feature;
  });

  return {
    en: `Primary stress drivers identified: ${enExplanations.join(", ")}.`,
    hi: `प्रमुख तनाव कारकों की पहचान की गई: ${hiExplanations.join(", ")}.`
  };
}
