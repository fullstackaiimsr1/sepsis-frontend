import React, { useMemo, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Trash2, ChevronDown, ChevronRight, Pencil } from "lucide-react";
import { calculateSofa, sofaSeverityColor } from "@/lib/sofa";

const IMMUNO_FIELDS = [
  { key: "procalcitonin", label: "Procalcitonin (ng/mL)", min: 0, max: 100, step: "0.01" },
  { key: "c_reactive_protein", label: "C-Reactive Protein (mg/L)", min: 0, max: 500, step: "0.1" },
  { key: "wbc", label: "WBC (x10⁹/L)", min: 0, max: 200, step: "0.1" },
  { key: "neutrophil_count", label: "Neutrophil count (x10⁹/L)", min: 0, max: 200, step: "0.1" },
  { key: "lymphocyte_count", label: "Lymphocyte count (x10⁹/L)", min: 0, max: 50, step: "0.1" },
  { key: "platelets", label: "Platelets (x10⁹/L)", min: 0, max: 2000 },
  { key: "hemoglobin", label: "Hemoglobin (g/dL)", min: 0, max: 25, step: "0.1" },
  { key: "inr", label: "INR", min: 0, max: 20, step: "0.01" },
];

const METABOLIC_FIELDS = [
  { key: "creatinine", label: "Creatinine (mg/dL)", min: 0, max: 20, step: "0.01" },
  { key: "bun", label: "Blood Urea Nitrogen (mg/dL)", min: 0, max: 300, step: "0.1" },
  { key: "bilirubin", label: "Bilirubin Total (mg/dL)", min: 0, max: 60, step: "0.1" },
  { key: "albumin", label: "Albumin (g/dL)", min: 0, max: 10, step: "0.1" },
  { key: "sodium", label: "Sodium (mmol/L)", min: 100, max: 200, step: "0.1" },
  { key: "potassium", label: "Potassium (mmol/L)", min: 1, max: 10, step: "0.1" },
  { key: "chloride", label: "Chloride (mmol/L)", min: 60, max: 180, step: "0.1" },
  { key: "total_co2", label: "Total CO₂ (mmol/L)", min: 0, max: 50, step: "0.1" },
  { key: "lactate", label: "Lactate (mmol/L)", min: 0, max: 30, step: "0.1" },
];

const LAB_FIELDS = [...IMMUNO_FIELDS, ...METABOLIC_FIELDS];
const ABG_FIELDS = [
  { key: "ph", label: "pH", min: 6.5, max: 8, step: "0.01" },
  { key: "pao2", label: "PaO₂ (mmHg)", min: 0, max: 600 },
  { key: "paco2", label: "PaCO₂ (mmHg)", min: 0, max: 200 },
  { key: "hco3", label: "HCO₃⁻ (mmol/L)", min: 0, max: 60, step: "0.1" },
];
const LVEF_OPTIONS = ["Hyperdynamic >70%", "Normal 55-70%", "Mild 45-54%", "Moderate 30-44%", "Severe <30%"];

function toNumOrNull(v) { if (v === "" || v == null) return null; const n = Number(v); return isNaN(n) ? null : n; }

function nowLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function emptyLabForm() {
  return {
    lab_time: nowLocal(),
    // Immunosepsis & CBC
    procalcitonin: "", c_reactive_protein: "", wbc: "",
    neutrophil_count: "", lymphocyte_count: "", platelets: "",
    hemoglobin: "", inr: "",
    // Metabolic & Organ
    creatinine: "", bun: "", bilirubin: "", albumin: "",
    sodium: "", potassium: "", chloride: "", total_co2: "", lactate: "",
    // ABG
    ph: "", pao2: "", paco2: "", hco3: "",
    // Infection workup
    infection_identified: null,
    infection_source: "",
    infection_test: "",
  };
}

function toLocalInput(iso) {
  if (!iso) return nowLocal();
  const d = new Date(iso);
  if (isNaN(d.getTime())) return nowLocal();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function labFormFromEntry(entry) {
  return {
    lab_time: toLocalInput(entry.lab_time),
    procalcitonin: entry.procalcitonin ?? "",
    c_reactive_protein: entry.c_reactive_protein ?? "",
    wbc: entry.wbc ?? "",
    neutrophil_count: entry.neutrophil_count ?? "",
    lymphocyte_count: entry.lymphocyte_count ?? "",
    platelets: entry.platelets ?? "",
    hemoglobin: entry.hemoglobin ?? "",
    inr: entry.inr ?? "",
    creatinine: entry.creatinine ?? "",
    bun: entry.bun ?? "",
    bilirubin: entry.bilirubin ?? "",
    albumin: entry.albumin ?? "",
    sodium: entry.sodium ?? "",
    potassium: entry.potassium ?? "",
    chloride: entry.chloride ?? "",
    total_co2: entry.total_co2 ?? "",
    lactate: entry.lactate ?? "",
    ph: entry.ph ?? "",
    pao2: entry.pao2 ?? "",
    paco2: entry.paco2 ?? "",
    hco3: entry.hco3 ?? "",
    infection_identified: entry.infection_identified ?? null,
    infection_source: entry.infection_source || "",
    infection_test: entry.infection_test || "",
  };
}

function dayOfDate(dateStr, admissionTime) {
  if (!admissionTime || !dateStr) return null;
  const adm = new Date(admissionTime); const d = new Date(dateStr);
  if (isNaN(adm.getTime()) || isNaN(d.getTime())) return null;
  return Math.floor((d - adm) / 86400000) + 1;
}

export default function DailyAssessmentTab({ studyId, daily, pocus, hourly, admissionTime, onChange }) {
  const days = useMemo(() => {
    const set = new Set(daily.map((d) => d.study_day));
    const max = Math.max(1, ...daily.map((d) => d.study_day));
    const today = dayOfDate(new Date().toISOString(), admissionTime) || 1;
    set.add(today);
    for (let i = 1; i <= Math.max(max, today); i++) set.add(i);
    return [...set].sort((a, b) => a - b);
  }, [daily, admissionTime]);

  const [selectedDay, setSelectedDay] = useState(days[0] || 1);
  React.useEffect(() => {
    if (!days.includes(selectedDay)) setSelectedDay(days[0] || 1);
  }, [days]); // eslint-disable-line

  const labsForDay = useMemo(
    () => daily.filter((d) => d.study_day === selectedDay).sort((a, b) => new Date(a.lab_time) - new Date(b.lab_time)),
    [daily, selectedDay]
  );
  const pocusForDay = pocus.filter((p) => p.study_day === selectedDay);

  const hourlyForDay = useMemo(() => {
    if (!admissionTime) return [];
    const adm = new Date(admissionTime);
    const start = new Date(adm.getTime() + (selectedDay - 1) * 86400000);
    const end = new Date(start.getTime() + 86400000);
    return hourly.filter((h) => { const t = new Date(h.log_time); return t >= start && t < end; });
  }, [hourly, admissionTime, selectedDay]);

  const [labForm, setLabForm] = useState(emptyLabForm());
  const [saving, setSaving] = useState(false);
  const [editingLabId, setEditingLabId] = useState(null);

  // SOFA computed from ALL labs for the day + hourly for the day
  // Also include the in-progress form values as a "candidate" entry so user sees live updates
  const sofa = useMemo(() => {
    const candidate = {
      platelets: toNumOrNull(labForm.platelets),
      bilirubin: toNumOrNull(labForm.bilirubin),
      creatinine: toNumOrNull(labForm.creatinine),
      pao2: toNumOrNull(labForm.pao2),
    };
    const hasAny = Object.values(candidate).some((v) => v != null);
    const all = hasAny ? [...labsForDay, candidate] : labsForDay;
    return calculateSofa(all, hourlyForDay);
  }, [labForm, labsForDay, hourlyForDay]);

  async function addLab(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        study_day: selectedDay,
        lab_time: new Date(labForm.lab_time).toISOString(),
        ...Object.fromEntries([...LAB_FIELDS, ...ABG_FIELDS].map((f) => [f.key, toNumOrNull(labForm[f.key])])),
        infection_identified: labForm.infection_identified,
        infection_source: labForm.infection_identified === true ? (labForm.infection_source || null) : null,
        infection_test: labForm.infection_identified === true ? (labForm.infection_test || null) : null,
      };
      if (editingLabId) {
        await api.put(`/daily/${editingLabId}`, payload);
        toast.success(`Day ${selectedDay} lab entry updated`);
      } else {
        await api.post(`/patients/${encodeURIComponent(studyId)}/daily`, payload);
        toast.success(`Day ${selectedDay} lab entry saved`);
      }
      setLabForm(emptyLabForm());
      setEditingLabId(null);
      onChange();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeLab(id) {
    if (!confirm("Delete this lab entry?")) return;
    try {
      await api.delete(`/daily/${id}`);
      toast.success("Lab entry deleted");
      onChange();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    }
  }

  function addNewDay() { setSelectedDay(Math.max(0, ...days) + 1); }
  function startEditLab(entry) {
    setSelectedDay(entry.study_day);
    setEditingLabId(entry.id);
    setLabForm(labFormFromEntry(entry));
  }
  function cancelLabEdit() {
    setEditingLabId(null);
    setLabForm(emptyLabForm());
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-clinical-border rounded-lg p-6 flex flex-wrap items-center gap-4 justify-between">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <div className="clinical-label">Study Day</div>
            <div className="flex items-center gap-2 mt-1">
              <Select value={String(selectedDay)} onValueChange={(v) => setSelectedDay(Number(v))}>
                <SelectTrigger className="w-32" data-testid="daily-day-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {days.map((d) => (<SelectItem key={d} value={String(d)}>Day {d}</SelectItem>))}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" size="sm" data-testid="daily-add-day"
                onClick={addNewDay} className="border-clinical-border">
                <Plus size={14} className="mr-1" /> New day
              </Button>
            </div>
          </div>
          <div className="border-l border-clinical-border pl-4">
            <div className="clinical-label">Hourly entries</div>
            <div className="font-mono text-lg mt-1">{hourlyForDay.length}</div>
          </div>
          <div className="border-l border-clinical-border pl-4">
            <div className="clinical-label">Lab draws</div>
            <div className="font-mono text-lg mt-1">{labsForDay.length}</div>
          </div>
        </div>

        <div
          className="px-6 py-4 rounded-lg border-2 min-w-[260px]"
          style={{ borderColor: sofaSeverityColor(sofa.total), background: "#FFFFFF" }}
          data-testid="sofa-score-card"
        >
          <div className="clinical-label">Daily SOFA Score (Sepsis-3)</div>
          <div className="flex items-baseline gap-2 mt-1">
            <span
              data-testid="sofa-score-total"
              className="font-heading text-5xl tracking-tight font-medium font-mono"
              style={{ color: sofaSeverityColor(sofa.total) }}
            >{sofa.total}</span>
            <span className="text-clinical-subtle text-sm">/ 24</span>
          </div>
          <div className="text-xs text-clinical-subtle mt-2 font-mono grid grid-cols-3 gap-x-3 gap-y-0.5">
            <span>Resp {sofa.respiration}</span>
            <span>Coag {sofa.coagulation}</span>
            <span>Liv {sofa.liver}</span>
            <span>CV {sofa.cardiovascular}</span>
            <span>CNS {sofa.cns}</span>
            <span>Ren {sofa.renal}</span>
          </div>
        </div>
      </div>

      {/* Existing lab entries for the day */}
      <div className="bg-white border border-clinical-border rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="clinical-label">Lab entries · Day {selectedDay}</div>
            <h3 className="font-heading text-xl mt-1">{labsForDay.length} entr{labsForDay.length === 1 ? "y" : "ies"}</h3>
          </div>
        </div>
        {labsForDay.length === 0 ? (
          <div className="text-sm text-clinical-subtle py-3">No lab draws recorded yet for this day.</div>
        ) : (
          <div className="space-y-3" data-testid="daily-labs-list">
            {labsForDay.map((l) => (
              <LabEntryCard key={l.id} entry={l} onDelete={removeLab} onEdit={startEditLab} />
            ))}
          </div>
        )}
      </div>

      {/* Add new lab draw */}
      <form onSubmit={addLab} className="bg-white border border-clinical-border rounded-lg p-8 space-y-8">
        <div>
          <div className="clinical-label">Tab 3 · Day {selectedDay}</div>
          <h2 className="font-heading text-2xl mt-1">
            {editingLabId ? "Edit lab draw" : "Add lab draw"}
          </h2>
          <p className="text-sm text-clinical-subtle mt-2">
            You can record multiple lab/ABG entries per day. SOFA uses the worst values across the day.
          </p>
        </div>
        {editingLabId ? (
          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={cancelLabEdit}>
              Cancel edit
            </Button>
          </div>
        ) : null}

        <div className="space-y-1.5 max-w-xs">
          <Label className="clinical-label">Lab time *</Label>
          <Input
            data-testid="daily-lab-time" type="datetime-local" required
            value={labForm.lab_time}
            onChange={(e) => setLabForm({ ...labForm, lab_time: e.target.value })}
          />
        </div>

        <section>
          <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">
            Immunosepsis Biomarkers & CBC
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
            {IMMUNO_FIELDS.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label className="clinical-label">{f.label}</Label>
                <Input data-testid={`daily-${f.key}`} type="number"
                  min={f.min} max={f.max} step={f.step || "any"}
                  value={labForm[f.key]}
                  onChange={(e) => setLabForm({ ...labForm, [f.key]: e.target.value })} />
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">
            Metabolic & Organ Labs
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
            {METABOLIC_FIELDS.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label className="clinical-label">{f.label}</Label>
                <Input data-testid={`daily-${f.key}`} type="number"
                  min={f.min} max={f.max} step={f.step || "any"}
                  value={labForm[f.key]}
                  onChange={(e) => setLabForm({ ...labForm, [f.key]: e.target.value })} />
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">Daily ABG</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {ABG_FIELDS.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label className="clinical-label">{f.label}</Label>
                <Input data-testid={`daily-${f.key}`} type="number"
                  min={f.min} max={f.max} step={f.step || "any"}
                  value={labForm[f.key]}
                  onChange={(e) => setLabForm({ ...labForm, [f.key]: e.target.value })} />
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">
            Infection Workup
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="clinical-label">Infection identified?</Label>
              <Select
                value={
                  labForm.infection_identified === true ? "yes"
                    : labForm.infection_identified === false ? "no" : ""
                }
                onValueChange={(v) => setLabForm({
                  ...labForm,
                  infection_identified: v === "yes" ? true : v === "no" ? false : null,
                  ...(v !== "yes" ? { infection_source: "", infection_test: "" } : {}),
                })}
              >
                <SelectTrigger data-testid="daily-infection-identified">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {labForm.infection_identified === true && (
              <>
                <div className="space-y-1.5">
                  <Label className="clinical-label">Source of infection</Label>
                  <Input
                    data-testid="daily-infection-source"
                    placeholder="e.g. Pulmonary, Urinary, Abdominal, CRBSI"
                    value={labForm.infection_source}
                    onChange={(e) => setLabForm({ ...labForm, infection_source: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">Test used to confirm</Label>
                  <Input
                    data-testid="daily-infection-test"
                    placeholder="e.g. Blood culture +ve, CXR consolidation, Urine c/s"
                    value={labForm.infection_test}
                    onChange={(e) => setLabForm({ ...labForm, infection_test: e.target.value })}
                  />
                </div>
              </>
            )}
          </div>
        </section>

        <Button type="submit" data-testid="daily-save" disabled={saving}
          className="bg-clinical-sage hover:bg-clinical-sageHover text-white">
          {editingLabId ? <Pencil size={16} className="mr-2" /> : <Plus size={16} className="mr-2" />}
          {saving ? "Saving…" : editingLabId ? `Update lab entry for Day ${selectedDay}` : `Add lab entry to Day ${selectedDay}`}
        </Button>
      </form>

      <PocusSection studyId={studyId} selectedDay={selectedDay} entries={pocusForDay} onChange={onChange} />
    </div>
  );
}

function PocusSection({ studyId, selectedDay, entries, onChange }) {
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);

  function startNew() {
    setEditingId(null);
    setDraft({
      pocus_datetime: nowLocal(),
      lung_findings: "",
      ivc_diameter_max_cm: "",
      ivc_collapsibility_index: "",
      lvef_estimate: "",
      rv_strain: false,
    });
  }

  async function save() {
    setSaving(true);
    try {
      const payload = {
        study_day: selectedDay,
        pocus_datetime: new Date(draft.pocus_datetime).toISOString(),
        lung_findings: draft.lung_findings || "",
        ivc_diameter_max_cm: toNumOrNull(draft.ivc_diameter_max_cm),
        ivc_collapsibility_index: toNumOrNull(draft.ivc_collapsibility_index),
        lvef_estimate: draft.lvef_estimate || null,
        rv_strain: !!draft.rv_strain,
      };
      if (editingId) {
        await api.put(`/pocus/${editingId}`, payload);
        toast.success("POCUS entry updated");
      } else {
        await api.post(`/patients/${encodeURIComponent(studyId)}/pocus`, payload);
        toast.success("POCUS entry added");
      }
      setDraft(null);
      setEditingId(null);
      onChange();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    if (!confirm("Delete this POCUS entry?")) return;
    try {
      await api.delete(`/pocus/${id}`);
      toast.success("Deleted");
      onChange();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    }
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setDraft({
      pocus_datetime: toLocalInput(entry.pocus_datetime),
      lung_findings: entry.lung_findings || "",
      ivc_diameter_max_cm: entry.ivc_diameter_max_cm ?? "",
      ivc_collapsibility_index: entry.ivc_collapsibility_index ?? "",
      lvef_estimate: entry.lvef_estimate || "",
      rv_strain: !!entry.rv_strain,
    });
  }

  return (
    <div className="bg-white border border-clinical-border rounded-lg p-8">
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="clinical-label">POCUS Assessments · Day {selectedDay}</div>
          <h3 className="font-heading text-xl mt-1">Point-of-Care Ultrasound</h3>
        </div>
        <Button type="button" data-testid="pocus-add" onClick={startNew} disabled={!!draft}
          className="bg-clinical-sage hover:bg-clinical-sageHover text-white">
          <Plus size={16} className="mr-2" /> Add New POCUS
        </Button>
      </div>

      <div className="space-y-3 mb-4">
        {entries.length === 0 && !draft && (
          <div className="text-sm text-clinical-subtle py-4">No POCUS entries on this day yet.</div>
        )}
        {entries.map((p) => {
          const dt = new Date(p.pocus_datetime);
          return (
            <div key={p.id} data-testid={`pocus-entry-${p.id}`}
              className="border border-clinical-border rounded-md p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-2">
                <div className="clinical-label">Datetime</div>
                <div className="font-mono text-sm">
                  {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
              <div className="md:col-span-4">
                <div className="clinical-label">Lung findings</div>
                <div className="text-sm whitespace-pre-wrap">{p.lung_findings || "—"}</div>
              </div>
              <div className="md:col-span-2">
                <div className="clinical-label">IVC</div>
                <div className="text-sm font-mono">
                  {p.ivc_diameter_max_cm ?? "—"} cm · {p.ivc_collapsibility_index ?? "—"}%
                </div>
              </div>
              <div className="md:col-span-3">
                <div className="clinical-label">LVEF / RV</div>
                <div className="text-sm">{p.lvef_estimate || "—"} {p.rv_strain ? "· RV+" : ""}</div>
              </div>
              <div className="md:col-span-1 flex items-start justify-end">
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" className="text-clinical-subtle hover:text-clinical-sage p-2"
                    onClick={() => startEdit(p)} data-testid={`pocus-edit-${p.id}`}>
                    <Pencil size={16} />
                  </button>
                  <button type="button" className="text-clinical-subtle hover:text-clinical-critical p-2"
                    onClick={() => remove(p.id)} data-testid={`pocus-delete-${p.id}`}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {draft && (
        <div className="border-2 border-clinical-sage rounded-md p-5 bg-clinical-muted/50 space-y-4 animate-fade-up">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5 md:col-span-3">
              <Label className="clinical-label">POCUS datetime *</Label>
              <Input data-testid="pocus-datetime" type="datetime-local" required
                value={draft.pocus_datetime}
                onChange={(e) => setDraft({ ...draft, pocus_datetime: e.target.value })} />
            </div>
            <div className="space-y-1.5 md:col-span-3">
              <Label className="clinical-label">Lung findings</Label>
              <Textarea
                data-testid="pocus-lung-findings"
                rows={3}
                placeholder="e.g. Bilateral B-lines in inferior zones, no consolidation, no pleural effusion"
                value={draft.lung_findings}
                onChange={(e) => setDraft({ ...draft, lung_findings: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="clinical-label">IVC max (cm)</Label>
              <Input data-testid="pocus-ivc-diameter" type="number" min={0} max={5} step="0.01"
                value={draft.ivc_diameter_max_cm}
                onChange={(e) => setDraft({ ...draft, ivc_diameter_max_cm: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="clinical-label">IVC collapsibility (%)</Label>
              <Input data-testid="pocus-ivc-collapse" type="number" min={0} max={100}
                value={draft.ivc_collapsibility_index}
                onChange={(e) => setDraft({ ...draft, ivc_collapsibility_index: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="clinical-label">LVEF estimate</Label>
              <Select value={draft.lvef_estimate} onValueChange={(v) => setDraft({ ...draft, lvef_estimate: v })}>
                <SelectTrigger data-testid="pocus-lvef"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {LVEF_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-3">
              <div className="flex items-center gap-2">
                <Switch data-testid="pocus-rv-strain" checked={draft.rv_strain}
                  onCheckedChange={(v) => setDraft({ ...draft, rv_strain: v })} />
                <Label className="text-sm">RV strain present</Label>
              </div>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" data-testid="pocus-cancel" onClick={() => { setDraft(null); setEditingId(null); }}>
              Cancel
            </Button>
            <Button type="button" data-testid="pocus-save" onClick={save} disabled={saving}
              className="bg-clinical-sage hover:bg-clinical-sageHover text-white">
              {saving ? "Saving…" : editingId ? "Update POCUS" : "Save POCUS"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}


function LabEntryCard({ entry: l, onDelete, onEdit }) {
  const [expanded, setExpanded] = React.useState(false);
  const dt = new Date(l.lab_time);
  const v = (key, suffix = "") =>
    l[key] == null ? <span className="text-clinical-subtle">—</span>
      : <span className="font-mono font-medium">{l[key]}{suffix && <span className="text-clinical-subtle text-xs ml-0.5">{suffix}</span>}</span>;
  let infCell = <span className="text-clinical-subtle">—</span>;
  if (l.infection_identified === true) {
    infCell = (
      <span className="text-clinical-critical">
        Yes{l.infection_source ? ` · ${l.infection_source}` : ""}
        {l.infection_test ? <span className="text-clinical-subtle"> · {l.infection_test}</span> : null}
      </span>
    );
  } else if (l.infection_identified === false) {
    infCell = <span>No</span>;
  }

  return (
    <div
      data-testid={`daily-lab-row-${l.id}`}
      className="border border-clinical-border rounded-md"
    >
      {/* Header — clickable to expand */}
      <button
        type="button"
        onClick={() => setExpanded((x) => !x)}
        data-testid={`daily-lab-toggle-${l.id}`}
        className="w-full text-left p-4 hover:bg-clinical-muted/40 transition-colors"
      >
        <div className="flex items-start gap-3">
          <span className="text-clinical-subtle pt-0.5">
            {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="clinical-label">Lab draw</div>
                <div className="font-mono text-sm font-medium">
                  {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                <button
                  type="button"
                  data-testid={`daily-lab-edit-${l.id}`}
                  onClick={(e) => { e.stopPropagation(); onEdit(l); }}
                  className="text-clinical-subtle hover:text-clinical-sage p-1"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  data-testid={`daily-lab-delete-${l.id}`}
                  onClick={(e) => { e.stopPropagation(); onDelete(l.id); }}
                  className="text-clinical-subtle hover:text-clinical-critical p-1"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* Summary row: CBC + Lactate + ABG */}
            <div className="mt-3 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-9 gap-x-4 gap-y-3 text-sm">
              <div><div className="clinical-label">WBC</div>{v("wbc")}</div>
              <div><div className="clinical-label">Neut</div>{v("neutrophil_count")}</div>
              <div><div className="clinical-label">Lymph</div>{v("lymphocyte_count")}</div>
              <div><div className="clinical-label">Plt</div>{v("platelets")}</div>
              <div><div className="clinical-label">Lactate</div>{v("lactate")}</div>
              <div><div className="clinical-label">pH</div>{v("ph")}</div>
              <div><div className="clinical-label">PaO₂</div>{v("pao2")}</div>
              <div><div className="clinical-label">PaCO₂</div>{v("paco2")}</div>
              <div><div className="clinical-label">HCO₃⁻</div>{v("hco3")}</div>
            </div>
          </div>
        </div>
      </button>

      {/* Expanded — additional parameters */}
      {expanded && (
        <div className="px-4 pb-4 pt-1 border-t border-clinical-border animate-fade-up space-y-4">
          <section>
            <div className="clinical-label mb-2 text-clinical-sage mt-3">Immunosepsis Biomarkers</div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 text-sm">
              <div><div className="clinical-label">PCT</div>{v("procalcitonin", "ng/mL")}</div>
              <div><div className="clinical-label">CRP</div>{v("c_reactive_protein", "mg/L")}</div>
            </div>
          </section>
          <section>
            <div className="clinical-label mb-2 text-clinical-sage">Metabolic & Organ Labs</div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-3 text-sm">
              <div><div className="clinical-label">Creat</div>{v("creatinine")}</div>
              <div><div className="clinical-label">BUN</div>{v("bun")}</div>
              <div><div className="clinical-label">Bili Total</div>{v("bilirubin")}</div>
              <div><div className="clinical-label">Albumin</div>{v("albumin")}</div>
              <div><div className="clinical-label">Na⁺</div>{v("sodium")}</div>
              <div><div className="clinical-label">K⁺</div>{v("potassium")}</div>
              <div><div className="clinical-label">Cl⁻</div>{v("chloride")}</div>
              <div><div className="clinical-label">Total CO₂</div>{v("total_co2")}</div>
            </div>
          </section>
          <section>
            <div className="clinical-label mb-1 text-clinical-sage">Infection workup</div>
            <div className="text-sm">{infCell}</div>
          </section>
        </div>
      )}
    </div>
  );
}
