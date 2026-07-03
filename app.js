import { calculateApache, calculateQsofa } from "./scoring.js";

const STORAGE_KEY = "icuq-score-form-v1";
const form = document.querySelector("#scoreForm");
const saveState = document.querySelector("#saveState");
const toast = document.querySelector("#toast");
let saveTimer;
let toastTimer;

const byId = (id) => document.getElementById(id);
const getCheckedValue = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value ?? "";
const getValidNumber = (id) => {
  const input = byId(id);
  return input.value !== "" && input.validity.valid ? input.value : "";
};

function collectData() {
  return {
    patientName: byId("patientName").value.trim(),
    patientId: byId("patientId").value.trim(),
    age: getValidNumber("age"),
    temperature: getValidNumber("temperature"),
    sbp: getValidNumber("sbp"),
    dbp: getValidNumber("dbp"),
    map: getValidNumber("map"),
    heartRate: getValidNumber("heartRate"),
    respiratoryRate: getValidNumber("respiratoryRate"),
    oxygenMode: getCheckedValue("oxygenMode"),
    oxygenValue: getValidNumber("oxygenValue"),
    acidMode: getCheckedValue("acidMode"),
    acidValue: getValidNumber("acidValue"),
    sodium: getValidNumber("sodium"),
    potassium: getValidNumber("potassium"),
    creatinine: getValidNumber("creatinine"),
    acuteRenalFailure: byId("acuteRenalFailure").checked,
    hematocrit: getValidNumber("hematocrit"),
    wbc: getValidNumber("wbc"),
    gcs: getValidNumber("gcs"),
    severeChronic: byId("severeChronic").checked,
    admissionType: getCheckedValue("admissionType"),
  };
}

function restoreData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved?.data) return;
    const data = saved.data;

    form.querySelectorAll("[data-save]").forEach((input) => {
      if (input.type === "radio") {
        if (data[input.name] !== undefined) input.checked = data[input.name] === input.value;
      } else if (input.type === "checkbox") {
        input.checked = Boolean(data[input.name]);
      } else if (data[input.name] !== undefined) {
        input.value = data[input.name];
      }
    });

    if (saved.updatedAt) {
      saveState.textContent = `Restored · ${new Date(saved.updatedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })}`;
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function saveData() {
  try {
    const updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ data: collectData(), updatedAt }));
    saveState.textContent = "Saved locally · now";
  } catch {
    saveState.textContent = "Local save unavailable";
  }
}

function scheduleSave() {
  window.clearTimeout(saveTimer);
  saveState.textContent = "Saving…";
  saveTimer = window.setTimeout(saveData, 180);
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2200);
}

function updateModeLabels(data) {
  const isGradient = data.oxygenMode === "aado2";
  byId("oxygenLabel").textContent = isGradient ? "A–aDO₂ gradient" : "PaO₂";
  byId("oxygenHelp").textContent = isGradient
    ? "Use the alveolar–arterial oxygen gradient when FiO₂ is 50% or above."
    : "Use arterial PaO₂ when FiO₂ is below 50%.";

  const usesBicarb = data.acidMode === "hco3";
  byId("acidLabel").textContent = usesBicarb ? "Serum bicarbonate" : "Arterial pH";
  byId("acidUnit").textContent = usesBicarb ? "mmol/L" : "pH";
  byId("acidHelp").textContent = usesBicarb
    ? "Use serum HCO₃⁻ only when no arterial blood gas is available."
    : "Use arterial pH when an ABG is available.";
  byId("acidValue").min = usesBicarb ? "0" : "6.5";
  byId("acidValue").max = usesBicarb ? "80" : "8";
  byId("acidValue").step = usesBicarb ? "0.1" : "0.01";

  const chronic = data.severeChronic;
  byId("admissionContext").hidden = !chronic;
  byId("admissionContext").disabled = !chronic;
}

function renderPointChips(scores) {
  document.querySelectorAll("[data-points-for]").forEach((chip) => {
    const score = scores[chip.dataset.pointsFor];
    const isAvailable = score !== null && score !== undefined;
    chip.textContent = isAvailable ? `${score} pt${score === 1 ? "" : "s"}` : "—";
    chip.classList.toggle("has-points", isAvailable && score > 0);
  });
}

function renderCriterion(element, value, measuredText, waitingText) {
  element.classList.toggle("met", value === true);
  element.querySelector("small").textContent = value === null ? waitingText : measuredText;
}

function renderResults(data, apache, qsofa) {
  const apacheDisplay = apache.hasAny ? apache.total : "—";
  const qsofaDisplay = qsofa.hasAny ? qsofa.total : "—";

  byId("apacheScore").textContent = apacheDisplay;
  byId("mobileApacheScore").textContent = apacheDisplay;
  byId("apsScore").textContent = apache.aps;
  byId("ageScore").textContent = apache.agePoints;
  byId("chronicScore").textContent = apache.chronicPoints;
  const mapInput = byId("map");
  if (!mapInput.value) {
    mapInput.placeholder = apache.estimatedMap === null ? "Auto" : apache.estimatedMap.toFixed(1);
  }
  byId("apacheProgress").style.width = `${(apache.completed / apache.required) * 100}%`;

  const apacheStatus = byId("apacheStatus");
  apacheStatus.textContent = apache.isComplete ? "Complete" : `${apache.missing} field${apache.missing === 1 ? "" : "s"} left`;
  apacheStatus.classList.toggle("complete", apache.isComplete);
  byId("apacheCaption").textContent = apache.isComplete
    ? "Complete APACHE II severity score. Interpret with diagnosis and clinical context."
    : apache.hasAny
      ? "Running total only. Complete all fields before clinical interpretation."
      : "Enter values to begin the acute severity score.";

  byId("qsofaScore").textContent = qsofaDisplay;
  byId("mobileQsofaScore").textContent = qsofa.hasAny ? `${qsofa.total}/3` : "—";
  const qsofaStatus = byId("qsofaStatus");
  qsofaStatus.textContent = qsofa.isElevated
    ? "2+ criteria"
    : qsofa.isComplete
      ? "Complete"
      : `${qsofa.missing} field${qsofa.missing === 1 ? "" : "s"} left`;
  qsofaStatus.classList.toggle("complete", qsofa.isComplete && !qsofa.isElevated);
  qsofaStatus.classList.toggle("alert", qsofa.isElevated);

  renderCriterion(
    byId("criterionSbp"),
    qsofa.criteria.sbp,
    data.sbp ? `${data.sbp} mmHg` : "Not met",
    "Waiting for value",
  );
  renderCriterion(
    byId("criterionRr"),
    qsofa.criteria.respiratoryRate,
    data.respiratoryRate ? `${data.respiratoryRate}/min` : "Not met",
    "Waiting for value",
  );
  renderCriterion(
    byId("criterionGcs"),
    qsofa.criteria.mentation,
    data.gcs ? `GCS ${data.gcs}` : "Not met",
    "Waiting for GCS",
  );

  const guidance = byId("qsofaGuidance");
  guidance.classList.toggle("alert", qsofa.isElevated);
  guidance.textContent = qsofa.isElevated
    ? "At least 2 criteria are present. Assess for organ dysfunction and escalate per local protocol."
    : qsofa.isComplete
      ? "Fewer than 2 criteria. qSOFA must not be used to rule out sepsis."
      : "Complete all three bedside criteria.";

  const mentation = byId("mentationStatus");
  mentation.classList.toggle("met", qsofa.criteria.mentation === true);
  mentation.lastElementChild.textContent =
    qsofa.criteria.mentation === null
      ? "qSOFA mentation criterion waiting for GCS"
      : qsofa.criteria.mentation
        ? "Altered mentation criterion met · GCS below 15"
        : "Alert mentation · qSOFA criterion not met";

  byId("resultPatient").textContent = data.patientName || "Unidentified patient";
  byId("resultPatientId").textContent = data.patientId ? `ID · ${data.patientId}` : "No patient ID";
  renderPointChips(apache.fieldScores);
}

function update() {
  updateModeLabels({
    oxygenMode: getCheckedValue("oxygenMode"),
    acidMode: getCheckedValue("acidMode"),
    severeChronic: byId("severeChronic").checked,
  });
  const data = collectData();
  const apache = calculateApache(data);
  const qsofa = calculateQsofa(data);
  renderResults(data, apache, qsofa);
  scheduleSave();
}

function buildSummary() {
  const data = collectData();
  const apache = calculateApache(data);
  const qsofa = calculateQsofa(data);
  const patient = data.patientName || "Unidentified patient";
  const patientId = data.patientId || "Not recorded";
  const apacheLabel = apache.hasAny ? `${apache.total}${apache.isComplete ? "" : " (partial)"}` : "Not calculated";
  const qsofaLabel = qsofa.hasAny ? `${qsofa.total}/3${qsofa.isComplete ? "" : " (partial)"}` : "Not calculated";
  const criterionMark = (value) => (value === null ? "?" : value ? "+" : "−");

  return [
    "ICUQ CLINICAL SCORE SUMMARY",
    `Patient: ${patient}`,
    `Patient ID: ${patientId}`,
    `APACHE II: ${apacheLabel} [APS ${apache.aps} + age ${apache.agePoints} + chronic ${apache.chronicPoints}]`,
    `qSOFA: ${qsofaLabel} [SBP ${criterionMark(qsofa.criteria.sbp)}; RR ${criterionMark(qsofa.criteria.respiratoryRate)}; mentation ${criterionMark(qsofa.criteria.mentation)}]`,
    `Recorded: ${new Date().toLocaleString()}`,
    "Decision support only—verify values and results before clinical use.",
  ].join("\n");
}

function handleFormEvent(event) {
  if (event.target.name === "oxygenMode") byId("oxygenValue").value = "";
  if (event.target.name === "acidMode") byId("acidValue").value = "";
  update();
}

form.addEventListener("input", handleFormEvent);
form.addEventListener("change", handleFormEvent);

document.querySelectorAll("[data-step]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = byId("gcs");
    const current = Number(input.value || 15);
    input.value = Math.max(3, Math.min(15, current + Number(button.dataset.step)));
    update();
  });
});

byId("alertButton").addEventListener("click", () => {
  byId("gcs").value = 15;
  update();
  showToast("GCS set to 15");
});

byId("clearButton").addEventListener("click", () => {
  if (!window.confirm("Clear all patient data and locally saved values?")) return;
  localStorage.removeItem(STORAGE_KEY);
  form.reset();
  byId("acidValue").value = "";
  byId("oxygenValue").value = "";
  saveState.textContent = "Form cleared";
  update();
  showToast("Patient record cleared");
});

byId("copyButton").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(buildSummary());
    showToast("Clinical summary copied");
  } catch {
    showToast("Clipboard access is unavailable");
  }
});

restoreData();
update();
