const numeric = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export function calculateMap(sbp, dbp) {
  const systolic = numeric(sbp);
  const diastolic = numeric(dbp);
  if (systolic === null || diastolic === null) return null;
  return (systolic + 2 * diastolic) / 3;
}

export function scoreTemperature(value) {
  const v = numeric(value);
  if (v === null) return null;
  if (v >= 41) return 4;
  if (v >= 39) return 3;
  if (v >= 38.5) return 1;
  if (v >= 36) return 0;
  if (v >= 34) return 1;
  if (v >= 32) return 2;
  if (v >= 30) return 3;
  return 4;
}

export function scoreMap(value) {
  const v = numeric(value);
  if (v === null) return null;
  if (v >= 160) return 4;
  if (v >= 130) return 3;
  if (v >= 110) return 2;
  if (v >= 70) return 0;
  if (v >= 50) return 2;
  return 4;
}

export function scoreHeartRate(value) {
  const v = numeric(value);
  if (v === null) return null;
  if (v >= 180) return 4;
  if (v >= 140) return 3;
  if (v >= 110) return 2;
  if (v >= 70) return 0;
  if (v >= 55) return 2;
  if (v >= 40) return 3;
  return 4;
}

export function scoreRespiratoryRate(value) {
  const v = numeric(value);
  if (v === null) return null;
  if (v >= 50) return 4;
  if (v >= 35) return 3;
  if (v >= 25) return 1;
  if (v >= 12) return 0;
  if (v >= 10) return 1;
  if (v >= 6) return 2;
  return 4;
}

export function scoreOxygen(value, mode = "pao2") {
  const v = numeric(value);
  if (v === null) return null;
  if (mode === "aado2") {
    if (v >= 500) return 4;
    if (v >= 350) return 3;
    if (v >= 200) return 2;
    return 0;
  }
  if (v > 70) return 0;
  // The published integer band is 61–70 mm Hg. Treat decimal ABG values
  // continuously so that values above 60 (for example, 60.5) enter this band.
  if (v > 60) return 1;
  if (v >= 55) return 3;
  return 4;
}

export function scoreAcidBase(value, mode = "ph") {
  const v = numeric(value);
  if (v === null) return null;
  if (mode === "hco3") {
    if (v >= 52) return 4;
    if (v >= 41) return 3;
    if (v >= 32) return 1;
    if (v >= 22) return 0;
    if (v >= 18) return 2;
    if (v >= 15) return 3;
    return 4;
  }
  if (v >= 7.7) return 4;
  if (v >= 7.6) return 3;
  if (v >= 7.5) return 1;
  if (v >= 7.33) return 0;
  if (v >= 7.25) return 2;
  if (v >= 7.15) return 3;
  return 4;
}

export function scoreSodium(value) {
  const v = numeric(value);
  if (v === null) return null;
  if (v >= 180) return 4;
  if (v >= 160) return 3;
  if (v >= 155) return 2;
  if (v >= 150) return 1;
  if (v >= 130) return 0;
  if (v >= 120) return 2;
  if (v >= 111) return 3;
  return 4;
}

export function scorePotassium(value) {
  const v = numeric(value);
  if (v === null) return null;
  if (v >= 7) return 4;
  if (v >= 6) return 3;
  if (v >= 5.5) return 1;
  if (v >= 3.5) return 0;
  if (v >= 3) return 1;
  if (v >= 2.5) return 2;
  return 4;
}

export function scoreCreatinine(value, acuteRenalFailure = false) {
  const v = numeric(value);
  if (v === null) return null;
  let score;
  if (v >= 3.5) score = 4;
  else if (v >= 2) score = 3;
  else if (v >= 1.5) score = 2;
  else if (v >= 0.6) score = 0;
  else score = 2;
  return acuteRenalFailure ? score * 2 : score;
}

export function scoreHematocrit(value) {
  const v = numeric(value);
  if (v === null) return null;
  if (v >= 60) return 4;
  if (v >= 50) return 2;
  if (v >= 46) return 1;
  if (v >= 30) return 0;
  if (v >= 20) return 2;
  return 4;
}

export function scoreWbc(value) {
  const v = numeric(value);
  if (v === null) return null;
  if (v >= 40) return 4;
  if (v >= 20) return 2;
  if (v >= 15) return 1;
  if (v >= 3) return 0;
  if (v >= 1) return 2;
  return 4;
}

export function scoreGcs(value) {
  const v = numeric(value);
  if (v === null) return null;
  return Math.max(0, Math.min(12, 15 - v));
}

export function scoreAge(value) {
  const v = numeric(value);
  if (v === null) return null;
  if (v >= 75) return 6;
  if (v >= 65) return 5;
  if (v >= 55) return 3;
  if (v >= 45) return 2;
  return 0;
}

export function scoreChronicHealth(severeChronic, admissionType = "nonoperative") {
  if (!severeChronic) return 0;
  return admissionType === "elective" ? 2 : 5;
}

export function calculateApache(data) {
  const recordedMap = numeric(data.map);
  const estimatedMap = calculateMap(data.sbp, data.dbp);
  const map = recordedMap ?? estimatedMap;
  const fieldScores = {
    temperature: scoreTemperature(data.temperature),
    map: scoreMap(map),
    heartRate: scoreHeartRate(data.heartRate),
    respiratoryRate: scoreRespiratoryRate(data.respiratoryRate),
    oxygen: scoreOxygen(data.oxygenValue, data.oxygenMode),
    acidBase: scoreAcidBase(data.acidValue, data.acidMode),
    sodium: scoreSodium(data.sodium),
    potassium: scorePotassium(data.potassium),
    creatinine: scoreCreatinine(data.creatinine, data.acuteRenalFailure),
    hematocrit: scoreHematocrit(data.hematocrit),
    wbc: scoreWbc(data.wbc),
    gcs: scoreGcs(data.gcs),
  };
  const physiologyValues = Object.values(fieldScores);
  const completedPhysiology = physiologyValues.filter((score) => score !== null).length;
  const aps = physiologyValues.reduce((sum, score) => sum + (score ?? 0), 0);
  const age = scoreAge(data.age);
  const chronicHealth = scoreChronicHealth(data.severeChronic, data.admissionType);
  const completed = completedPhysiology + (age !== null ? 1 : 0);

  return {
    map,
    estimatedMap,
    mapSource: recordedMap === null ? (estimatedMap === null ? null : "estimated") : "recorded",
    fieldScores: { ...fieldScores, age, chronicHealth },
    aps,
    agePoints: age ?? 0,
    chronicPoints: chronicHealth,
    total: aps + (age ?? 0) + chronicHealth,
    completed,
    required: 13,
    missing: 13 - completed,
    isComplete: completed === 13,
    hasAny: completed > 0 || chronicHealth > 0,
  };
}

export function calculateQsofa(data) {
  const sbp = numeric(data.sbp);
  const respiratoryRate = numeric(data.respiratoryRate);
  const gcs = numeric(data.gcs);
  const criteria = {
    sbp: sbp === null ? null : sbp <= 100,
    respiratoryRate: respiratoryRate === null ? null : respiratoryRate >= 22,
    mentation: gcs === null ? null : gcs < 15,
  };
  const values = Object.values(criteria);
  const completed = values.filter((value) => value !== null).length;
  const total = values.filter(Boolean).length;

  return {
    criteria,
    total,
    completed,
    required: 3,
    missing: 3 - completed,
    isComplete: completed === 3,
    hasAny: completed > 0,
    isElevated: total >= 2,
  };
}
