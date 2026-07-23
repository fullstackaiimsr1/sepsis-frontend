import React, { useMemo, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Trash2, Plus, X, LineChart as LineChartIcon, Pencil } from "lucide-react";
import { toast } from "sonner";
import { fToC } from "@/lib/news";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceArea,
} from "recharts";

const VASOPRESSORS = [
  { key: "vaso_ne_dose", label: "Norepinephrine (mcg/kg/min)", min: 0, max: 10, step: "0.01" },
  { key: "vaso_adr_dose", label: "Adrenaline / Epinephrine (mcg/kg/min)", min: 0, max: 10, step: "0.01" },
  { key: "vaso_vasopressin_dose", label: "Vasopressin (U/min)", min: 0, max: 10, step: "0.01" },
  { key: "vaso_dopamine_dose", label: "Dopamine (mcg/kg/min)", min: 0, max: 50, step: "0.1" },
  { key: "vaso_dobutamine_dose", label: "Dobutamine (mcg/kg/min)", min: 0, max: 50, step: "0.1" },
];

function emptyForm() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return {
    log_time: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`,
    heart_rate: "", systolic_bp: "", diastolic_bp: "", map: "", map_override: false,
    resp_rate: "", temp_f: "", spo2: "", gcs: "",
    mech_vent: false, on_o2_supplement: false, vent_mode: "",
    fio2: "", peep: "", p_peak: "",
    urine_output_ml_hr: "",
    intake_fluid_ml_hr: "",
    intake_feed_ml_hr: "",
    other_notes: "",
    vaso_ne_dose: "", vaso_adr_dose: "", vaso_vasopressin_dose: "",
    vaso_dopamine_dose: "", vaso_dobutamine_dose: "",
  };
}

function toLocalInput(iso) {
  if (!iso) return emptyForm().log_time;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return emptyForm().log_time;
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formFromEntry(entry) {
  return {
    log_time: toLocalInput(entry.log_time),
    heart_rate: entry.heart_rate ?? "",
    systolic_bp: entry.systolic_bp ?? "",
    diastolic_bp: entry.diastolic_bp ?? "",
    map: entry.map ?? "",
    map_override: entry.map != null,
    resp_rate: entry.resp_rate ?? "",
    temp_f: entry.temp_f ?? "",
    spo2: entry.spo2 ?? "",
    gcs: entry.gcs ?? "",
    mech_vent: !!entry.mech_vent,
    on_o2_supplement: !!entry.on_o2_supplement,
    vent_mode: entry.vent_mode || "",
    fio2: entry.fio2 ?? "",
    peep: entry.peep ?? "",
    p_peak: entry.p_peak ?? "",
    urine_output_ml_hr: entry.urine_output_ml_hr ?? "",
    intake_fluid_ml_hr: entry.intake_fluid_ml_hr ?? "",
    intake_feed_ml_hr: entry.intake_feed_ml_hr ?? "",
    other_notes: entry.other_notes || "",
    vaso_ne_dose: entry.vaso_ne_dose ?? "",
    vaso_adr_dose: entry.vaso_adr_dose ?? "",
    vaso_vasopressin_dose: entry.vaso_vasopressin_dose ?? "",
    vaso_dopamine_dose: entry.vaso_dopamine_dose ?? "",
    vaso_dobutamine_dose: entry.vaso_dobutamine_dose ?? "",
  };
}

function toNumOrNull(v) {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return isNaN(n) ? null : n;
}

export default function HourlyLogTab({ studyId, hourly, onChange }) {
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [windowHrs, setWindowHrs] = useState("24");
  const [editingId, setEditingId] = useState(null);

  // Auto MAP
  const autoMap = useMemo(() => {
    const sbp = toNumOrNull(form.systolic_bp);
    const dbp = toNumOrNull(form.diastolic_bp);
    if (sbp == null || dbp == null) return "";
    return ((2 * dbp + sbp) / 3).toFixed(1);
  }, [form.systolic_bp, form.diastolic_bp]);
  const displayedMap = form.map_override ? form.map : autoMap;

  // °C derived from °F
  const tempC = useMemo(() => {
    const c = fToC(form.temp_f);
    return c == null ? "" : c.toFixed(1);
  }, [form.temp_f]);

  const sorted = useMemo(
    () => [...hourly].sort((a, b) => new Date(b.log_time) - new Date(a.log_time)),
    [hourly]
  );

  const selectedEntry = useMemo(
    () => sorted.find((h) => h.id === selectedId) || null,
    [sorted, selectedId]
  );

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const mapVal = form.map_override ? toNumOrNull(form.map) : toNumOrNull(autoMap);
      const payload = {
        log_time: new Date(form.log_time).toISOString(),
        mech_vent: !!form.mech_vent,
        on_o2_supplement: !!form.on_o2_supplement,
        vent_mode: form.vent_mode || null,
        heart_rate: toNumOrNull(form.heart_rate),
        systolic_bp: toNumOrNull(form.systolic_bp),
        diastolic_bp: toNumOrNull(form.diastolic_bp),
        map: mapVal,
        resp_rate: toNumOrNull(form.resp_rate),
        temp_f: toNumOrNull(form.temp_f),
        spo2: toNumOrNull(form.spo2),
        gcs: toNumOrNull(form.gcs),
        fio2: toNumOrNull(form.fio2),
        peep: toNumOrNull(form.peep),
        p_peak: toNumOrNull(form.p_peak),
        urine_output_ml_hr: toNumOrNull(form.urine_output_ml_hr),
        intake_fluid_ml_hr: toNumOrNull(form.intake_fluid_ml_hr),
        intake_feed_ml_hr: toNumOrNull(form.intake_feed_ml_hr),
        other_notes: form.other_notes?.trim() || "",
        vaso_ne_dose: toNumOrNull(form.vaso_ne_dose),
        vaso_adr_dose: toNumOrNull(form.vaso_adr_dose),
        vaso_vasopressin_dose: toNumOrNull(form.vaso_vasopressin_dose),
        vaso_dopamine_dose: toNumOrNull(form.vaso_dopamine_dose),
        vaso_dobutamine_dose: toNumOrNull(form.vaso_dobutamine_dose),
      };
      if (editingId) {
        await api.put(`/hourly/${editingId}`, payload);
        toast.success("Hourly entry updated");
      } else {
        await api.post(`/patients/${encodeURIComponent(studyId)}/hourly`, payload);
        toast.success("Hourly entry added");
      }
      setForm(emptyForm());
      setEditingId(null);
      onChange();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    if (!confirm("Delete this hourly entry?")) return;
    try {
      await api.delete(`/hourly/${id}`);
      toast.success("Entry deleted");
      onChange();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    }
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setSelectedId(entry.id);
    setForm(formFromEntry(entry));
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm());
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
      <aside className="bg-white border border-clinical-border rounded-lg p-5 h-fit">
        <div className="clinical-label mb-3">Timeline · {sorted.length} entries</div>
        <ol className="space-y-2 max-h-[600px] overflow-y-auto" data-testid="hourly-timeline">
          {sorted.length === 0 ? (
            <li className="text-sm text-clinical-subtle">No entries yet.</li>
          ) : sorted.map((h) => {
            const dt = new Date(h.log_time);
            return (
              <li
                key={h.id}
                onClick={() => setSelectedId(h.id)}
                data-testid={`hourly-entry-${h.id}`}
                className={`p-3 border rounded-md cursor-pointer transition-colors group ${
                  selectedId === h.id
                    ? "border-clinical-sage bg-clinical-muted"
                    : "border-clinical-border hover:bg-clinical-muted/60"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-sm font-medium">
                      {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                    <div className="text-xs text-clinical-subtle mt-1">
                      HR {h.heart_rate ?? "—"} · MAP {h.map ?? "—"} · SpO₂ {h.spo2 ?? "—"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); startEdit(h); }}
                    className="text-clinical-subtle hover:text-clinical-sage opacity-0 group-hover:opacity-100 transition-opacity"
                    data-testid={`edit-hourly-${h.id}`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); remove(h.id); }}
                    className="text-clinical-subtle hover:text-clinical-critical opacity-0 group-hover:opacity-100 transition-opacity"
                    data-testid={`delete-hourly-${h.id}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </aside>

      <section className="space-y-6">
        {selectedEntry && <SelectedEntryCard entry={selectedEntry} onClose={() => setSelectedId(null)} />}

        <VitalsTrendCard hourly={hourly} windowHrs={windowHrs} setWindowHrs={setWindowHrs} />

        <div className="bg-white border border-clinical-border rounded-lg p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <div className="clinical-label">Tab 2</div>
              <h2 className="font-heading text-2xl mt-1">
                {editingId ? "Edit Hourly Clinical Log" : "New Hourly Clinical Log"}
              </h2>
            </div>
            {editingId ? (
              <Button type="button" variant="outline" onClick={cancelEdit}>
                Cancel edit
              </Button>
            ) : null}
          </div>

          <form onSubmit={submit} className="space-y-8">
            <div className="space-y-2">
              <Label className="clinical-label">Log time *</Label>
              <Input
                data-testid="hourly-log-time" type="datetime-local" required
                value={form.log_time}
                onChange={(e) => setForm({ ...form, log_time: e.target.value })}
              />
            </div>

            <section>
              <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">Vitals</div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label className="clinical-label">Heart Rate (bpm)</Label>
                  <Input data-testid="hourly-heart_rate" type="number" min={0} max={300}
                    value={form.heart_rate}
                    onChange={(e) => setForm({ ...form, heart_rate: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">Resp Rate (/min)</Label>
                  <Input data-testid="hourly-resp_rate" type="number" min={0} max={80}
                    value={form.resp_rate}
                    onChange={(e) => setForm({ ...form, resp_rate: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">SpO₂ (%)</Label>
                  <Input data-testid="hourly-spo2" type="number" min={0} max={100}
                    value={form.spo2}
                    onChange={(e) => setForm({ ...form, spo2: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">Systolic BP (mmHg)</Label>
                  <Input data-testid="hourly-systolic_bp" type="number" min={0} max={300}
                    value={form.systolic_bp}
                    onChange={(e) => setForm({ ...form, systolic_bp: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">Diastolic BP (mmHg)</Label>
                  <Input data-testid="hourly-diastolic_bp" type="number" min={0} max={200}
                    value={form.diastolic_bp}
                    onChange={(e) => setForm({ ...form, diastolic_bp: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label flex items-center justify-between">
                    <span>MAP (mmHg)</span>
                    {!form.map_override ? (
                      <span className="text-[0.6rem] text-clinical-sage normal-case tracking-normal font-medium">auto</span>
                    ) : null}
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      data-testid="hourly-map" type="number" min={0} max={250} step="0.1"
                      value={displayedMap}
                      readOnly={!form.map_override}
                      onChange={(e) => setForm({ ...form, map: e.target.value, map_override: true })}
                      className={!form.map_override ? "bg-clinical-muted text-clinical-subtle" : ""}
                    />
                    {form.map_override && (
                      <Button type="button" variant="outline" size="sm" data-testid="hourly-map-reset"
                        onClick={() => setForm({ ...form, map: "", map_override: false })}
                        className="border-clinical-border text-xs whitespace-nowrap">Auto</Button>
                    )}
                  </div>
                  <div className="text-[0.65rem] text-clinical-subtle">MAP = (2·DBP + SBP) / 3</div>
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">Temp (°F)</Label>
                  <Input data-testid="hourly-temp_f" type="number" min={68} max={113} step="0.1"
                    value={form.temp_f}
                    onChange={(e) => setForm({ ...form, temp_f: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label flex items-center justify-between">
                    <span>Temp (°C)</span>
                    <span className="text-[0.6rem] text-clinical-sage normal-case tracking-normal font-medium">auto</span>
                  </Label>
                  <Input
                    data-testid="hourly-temp_c"
                    type="text" readOnly value={tempC}
                    className="bg-clinical-muted text-clinical-subtle"
                  />
                  <div className="text-[0.65rem] text-clinical-subtle">°C = (°F − 32) × 5/9</div>
                </div>
              </div>
            </section>

            <section>
              <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">Neurological</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label className="clinical-label">GCS (3-15)</Label>
                  <Input data-testid="hourly-gcs" type="number" min={3} max={15}
                    value={form.gcs}
                    onChange={(e) => setForm({ ...form, gcs: e.target.value })} />
                </div>
              </div>
            </section>

            <section>
              <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border flex flex-wrap items-center gap-4">
                <span>Respiratory Support</span>
                <span className="flex items-center gap-2 text-sm font-normal normal-case tracking-normal text-clinical-text">
                  <Switch
                    id="on_o2_supplement"
                    data-testid="hourly-on-o2"
                    checked={form.on_o2_supplement}
                    onCheckedChange={(v) => setForm({ ...form, on_o2_supplement: v })}
                  />
                  <Label htmlFor="on_o2_supplement" className="text-sm font-normal normal-case tracking-normal text-clinical-text">On supplemental O₂</Label>
                </span>
                <span className="flex items-center gap-2 text-sm font-normal normal-case tracking-normal text-clinical-text">
                  <Switch
                    id="mech_vent"
                    data-testid="hourly-mech-vent"
                    checked={form.mech_vent}
                    onCheckedChange={(v) => setForm({ ...form, mech_vent: v })}
                  />
                  <Label htmlFor="mech_vent" className="text-sm font-normal normal-case tracking-normal text-clinical-text">On ventilator</Label>
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label className="clinical-label">Mode</Label>
                  <Input data-testid="hourly-vent-mode" placeholder="e.g. AC/VC"
                    value={form.vent_mode}
                    onChange={(e) => setForm({ ...form, vent_mode: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">FiO₂ (21-100)</Label>
                  <Input data-testid="hourly-fio2" type="number" min={21} max={100}
                    value={form.fio2}
                    onChange={(e) => setForm({ ...form, fio2: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">PEEP (cmH₂O)</Label>
                  <Input data-testid="hourly-peep" type="number" min={0} max={30}
                    value={form.peep}
                    onChange={(e) => setForm({ ...form, peep: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">P-Peak (cmH₂O)</Label>
                  <Input data-testid="hourly-ppeak" type="number" min={0} max={60}
                    value={form.p_peak}
                    onChange={(e) => setForm({ ...form, p_peak: e.target.value })} />
                </div>
              </div>
            </section>

            <section>
              <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">Vasopressors & Inotropes</div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {VASOPRESSORS.map((f) => (
                  <div key={f.key} className="space-y-1.5">
                    <Label className="clinical-label">{f.label}</Label>
                    <Input data-testid={`hourly-${f.key}`} type="number"
                      min={f.min} max={f.max} step={f.step || "any"}
                      value={form[f.key]}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">Intake / Output</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label className="clinical-label">Urine output (mL/hr)</Label>
                  <Input data-testid="hourly-urine" type="number" min={0} max={2000}
                    value={form.urine_output_ml_hr}
                    onChange={(e) => setForm({ ...form, urine_output_ml_hr: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">Intake — Fluid (mL/hr)</Label>
                  <Input data-testid="hourly-intake-fluid" type="number" min={0} max={2000}
                    value={form.intake_fluid_ml_hr}
                    onChange={(e) => setForm({ ...form, intake_fluid_ml_hr: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="clinical-label">Intake — Feed (mL/hr)</Label>
                  <Input data-testid="hourly-intake-feed" type="number" min={0} max={2000}
                    value={form.intake_feed_ml_hr}
                    onChange={(e) => setForm({ ...form, intake_feed_ml_hr: e.target.value })} />
                </div>
              </div>
            </section>

            <section>
              <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">Other</div>
              <div className="space-y-1.5">
                <Label className="clinical-label">Surgery / procedure notes</Label>
                <Textarea
                  data-testid="hourly-other-notes"
                  rows={3}
                  placeholder="e.g. Patient in surgery from 14:00 to 16:30 for source control"
                  value={form.other_notes}
                  onChange={(e) => setForm({ ...form, other_notes: e.target.value })}
                />
              </div>
            </section>

            <Button type="submit" data-testid="hourly-submit" disabled={saving}
              className="bg-clinical-sage hover:bg-clinical-sageHover text-white">
              {editingId ? <Pencil size={16} className="mr-2" /> : <Plus size={16} className="mr-2" />}
              {saving ? "Saving…" : editingId ? "Update hourly entry" : "Add hourly entry"}
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}

function VitalsTrendCard({ hourly, windowHrs, setWindowHrs }) {
  const data = useMemo(() => {
    const cutoff = windowHrs === "all" ? null : Date.now() - Number(windowHrs) * 3600000;
    return hourly
      .filter((h) => h.log_time && (!cutoff || new Date(h.log_time).getTime() >= cutoff))
      .map((h) => ({
        t: new Date(h.log_time).getTime(),
        label: new Date(h.log_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        heart_rate: h.heart_rate ?? null,
        systolic_bp: h.systolic_bp ?? null,
        diastolic_bp: h.diastolic_bp ?? null,
        map: h.map ?? null,
        spo2: h.spo2 ?? null,
        resp_rate: h.resp_rate ?? null,
        temp_f: h.temp_f ?? null,
        gcs: h.gcs ?? null,
      }))
      .sort((a, b) => a.t - b.t);
  }, [hourly, windowHrs]);

  const empty = data.length < 1;

  return (
    <div
      className="bg-white border border-clinical-border rounded-lg p-6"
      data-testid="vitals-trend-card"
    >
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-clinical-sage text-white flex items-center justify-center">
            <LineChartIcon size={16} />
          </div>
          <div>
            <div className="clinical-label">Trends</div>
            <h3 className="font-heading text-xl leading-none mt-1">
              Vitals over time <span className="text-clinical-subtle text-sm">· {data.length} point{data.length === 1 ? "" : "s"}</span>
            </h3>
          </div>
        </div>
        <Select value={windowHrs} onValueChange={setWindowHrs}>
          <SelectTrigger className="w-40" data-testid="trends-window">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="6">Last 6 hours</SelectItem>
            <SelectItem value="12">Last 12 hours</SelectItem>
            <SelectItem value="24">Last 24 hours</SelectItem>
            <SelectItem value="48">Last 48 hours</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {empty ? (
        <div className="text-sm text-clinical-subtle py-10 text-center">
          No hourly entries in this window yet. Add an entry below to see the trend.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <MiniChart
            title="Heart Rate (bpm)" data={data} dataKey="heart_rate"
            color="#C25953" normalBand={[51, 90]} testid="trend-hr"
          />
          <MiniChart
            title="MAP (mmHg)" data={data} dataKey="map"
            color="#4A5D4E" normalBand={[65, 110]} testid="trend-map"
            extraSeries={[
              { key: "systolic_bp", color: "#5C5C5C", dashed: true, label: "SBP" },
              { key: "diastolic_bp", color: "#A0A0A0", dashed: true, label: "DBP" },
            ]}
          />
          <MiniChart
            title="SpO₂ (%)" data={data} dataKey="spo2"
            color="#457B9D" normalBand={[94, 100]} domain={[80, 100]} testid="trend-spo2"
          />
          <MiniChart
            title="Respiratory Rate (/min)" data={data} dataKey="resp_rate"
            color="#D4A373" normalBand={[12, 20]} testid="trend-rr"
          />
          <MiniChart
            title="Temperature (°F)" data={data} dataKey="temp_f"
            color="#A06832" normalBand={[97.0, 100.4]} domain={[95, 106]} testid="trend-temp"
          />
          <MiniChart
            title="GCS" data={data} dataKey="gcs"
            color="#2C5E7C" normalBand={[14, 15]} domain={[3, 15]} testid="trend-gcs"
          />
        </div>
      )}
    </div>
  );
}

function MiniChart({ title, data, dataKey, color, normalBand, domain, testid, extraSeries }) {
  return (
    <div data-testid={testid} className="border border-clinical-border rounded-md p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="clinical-label">{title}</div>
        <div className="text-xs text-clinical-subtle font-mono">
          {(() => {
            const vals = data.map((d) => d[dataKey]).filter((x) => x != null);
            if (!vals.length) return "—";
            return `${Math.min(...vals)}–${Math.max(...vals)}`;
          })()}
        </div>
      </div>
      <div style={{ width: "100%", height: 140 }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 6, right: 10, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DB" />
            <XAxis
              dataKey="label" tick={{ fontSize: 10, fill: "#5C5C5C" }}
              interval="preserveStartEnd" minTickGap={28}
            />
            <YAxis tick={{ fontSize: 10, fill: "#5C5C5C" }} domain={domain || ["auto", "auto"]} />
            {normalBand && (
              <ReferenceArea y1={normalBand[0]} y2={normalBand[1]} fill="#4A5D4E" fillOpacity={0.07} />
            )}
            <Tooltip
              contentStyle={{
                background: "#FFFFFF", border: "1px solid #E5E3DB",
                borderRadius: 6, fontSize: 12,
              }}
              labelStyle={{ color: "#5C5C5C" }}
            />
            <Line
              type="monotone" dataKey={dataKey}
              stroke={color} strokeWidth={2}
              dot={{ r: 3, fill: color, stroke: color }}
              activeDot={{ r: 5 }}
              connectNulls
              isAnimationActive={false}
            />
            {extraSeries && extraSeries.map((s) => (
              <Line
                key={s.key} type="monotone" dataKey={s.key}
                stroke={s.color} strokeWidth={1.4}
                strokeDasharray={s.dashed ? "4 4" : undefined}
                dot={{ r: 2, fill: s.color }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {extraSeries && (
        <div className="text-[0.65rem] text-clinical-subtle flex gap-3 mt-1">
          <span><span className="inline-block w-3 h-0.5 align-middle mr-1" style={{ background: color }} /> {title.split(" ")[0]}</span>
          {extraSeries.map((s) => (
            <span key={s.key}><span className="inline-block w-3 h-0.5 align-middle mr-1" style={{ background: s.color, borderTop: s.dashed ? `2px dashed ${s.color}` : "none" }} /> {s.label}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function SelectedEntryCard({ entry, onClose }) {
  const dt = new Date(entry.log_time);
  const f = entry.temp_f;
  const tC = f == null ? null : ((Number(f) - 32) * 5 / 9).toFixed(1);
  const Cell = ({ label, value, suffix }) => (
    <div>
      <div className="clinical-label">{label}</div>
      {value == null || value === "" ? (
        <span className="text-clinical-subtle">—</span>
      ) : (
        <span className="font-mono font-medium">{value}{suffix && <span className="text-clinical-subtle text-xs ml-0.5">{suffix}</span>}</span>
      )}
    </div>
  );

  return (
    <div
      className="bg-white border-2 border-clinical-sage rounded-lg p-6 animate-fade-up"
      data-testid="hourly-entry-detail"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="clinical-label">Selected entry</div>
          <div className="font-heading text-xl mt-1 font-mono">
            {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          data-testid="hourly-entry-detail-close"
          className="text-clinical-subtle hover:text-clinical-text"
        >
          <X size={18} />
        </button>
      </div>

      <div className="space-y-5">
        <section>
          <div className="clinical-label mb-2 text-clinical-sage">Vitals</div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-3 text-sm">
            <Cell label="HR" value={entry.heart_rate} suffix="bpm" />
            <Cell label="Resp Rate" value={entry.resp_rate} suffix="/min" />
            <Cell label="SpO₂" value={entry.spo2} suffix="%" />
            <Cell label="SBP" value={entry.systolic_bp} suffix="mmHg" />
            <Cell label="DBP" value={entry.diastolic_bp} suffix="mmHg" />
            <Cell label="MAP" value={entry.map} suffix="mmHg" />
            <Cell label="Temp" value={entry.temp_f} suffix="°F" />
            <Cell label="Temp" value={tC} suffix="°C" />
          </div>
        </section>

        <section>
          <div className="clinical-label mb-2 text-clinical-sage">Neurological</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 text-sm">
            <Cell label="GCS" value={entry.gcs} />
          </div>
        </section>

        <section>
          <div className="clinical-label mb-2 text-clinical-sage">Respiratory support</div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-3 text-sm">
            <Cell label="On ventilator" value={entry.mech_vent ? "Yes" : "No"} />
            <Cell label="On supplemental O₂" value={entry.on_o2_supplement ? "Yes" : "No"} />
            <Cell label="Mode" value={entry.vent_mode} />
            <Cell label="FiO₂" value={entry.fio2} suffix="%" />
            <Cell label="PEEP" value={entry.peep} suffix="cmH₂O" />
            <Cell label="P-Peak" value={entry.p_peak} suffix="cmH₂O" />
          </div>
        </section>

        <section>
          <div className="clinical-label mb-2 text-clinical-sage">Vasopressors / Inotropes</div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-3 text-sm">
            <Cell label="Norepinephrine" value={entry.vaso_ne_dose} suffix="mcg/kg/min" />
            <Cell label="Adrenaline" value={entry.vaso_adr_dose} suffix="mcg/kg/min" />
            <Cell label="Vasopressin" value={entry.vaso_vasopressin_dose} suffix="U/min" />
            <Cell label="Dopamine" value={entry.vaso_dopamine_dose} suffix="mcg/kg/min" />
            <Cell label="Dobutamine" value={entry.vaso_dobutamine_dose} suffix="mcg/kg/min" />
          </div>
        </section>

        <section>
          <div className="clinical-label mb-2 text-clinical-sage">Intake / Output</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 text-sm">
            <Cell label="Urine output" value={entry.urine_output_ml_hr} suffix="mL/hr" />
            <Cell label="Fluid intake" value={entry.intake_fluid_ml_hr} suffix="mL/hr" />
            <Cell label="Feed intake" value={entry.intake_feed_ml_hr} suffix="mL/hr" />
          </div>
        </section>

        <section>
          <div className="clinical-label mb-2 text-clinical-sage">Other</div>
          <div className="text-sm whitespace-pre-wrap">
            {entry.other_notes || <span className="text-clinical-subtle">—</span>}
          </div>
        </section>
      </div>
    </div>
  );
}
