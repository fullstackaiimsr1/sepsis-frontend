import React, { useEffect, useMemo, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Pill, Square, Edit3, Trash2, Activity } from "lucide-react";

const COMMON_ABX = [
  "Piperacillin-Tazobactam", "Meropenem", "Imipenem-Cilastatin",
  "Ceftriaxone", "Cefepime", "Ceftazidime-Avibactam",
  "Vancomycin", "Linezolid", "Daptomycin", "Teicoplanin",
  "Levofloxacin", "Ciprofloxacin", "Moxifloxacin",
  "Azithromycin", "Clindamycin", "Doxycycline", "Metronidazole",
  "Amikacin", "Gentamicin", "Tobramycin",
  "Colistin", "Polymyxin B", "Tigecycline",
  "Fluconazole", "Caspofungin", "Anidulafungin", "Voriconazole",
  "Acyclovir", "Oseltamivir", "Cotrimoxazole",
];

const FREQUENCIES = [
  { value: "OD", label: "OD — once daily" },
  { value: "BD", label: "BD — twice daily" },
  { value: "TDS", label: "TDS — three times daily" },
  { value: "QID", label: "QID — four times daily" },
  { value: "Continuous", label: "Continuous infusion" },
];

const REASONS = ["Escalation", "De-escalation", "Adverse Event", "Organ Function Adjustment"];

function nowLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function durationDays(start, stop) {
  if (!start) return null;
  const s = new Date(start);
  const e = stop ? new Date(stop) : new Date();
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return null;
  const days = (e - s) / 86400000;
  if (days < 0) return 0;
  return days;
}

function formatDays(d) {
  if (d == null) return "—";
  if (d < 1) return `${(d * 24).toFixed(1)} h`;
  return `${d.toFixed(1)} d`;
}

function computeTimeToDeescalation(antibiotics) {
  // First empirical antibiotic start
  const empirical = antibiotics
    .filter((a) => a.indication_type === "Empirical")
    .map((a) => new Date(a.start_datetime))
    .filter((d) => !isNaN(d.getTime()));
  if (!empirical.length) return null;
  const firstEmpirical = new Date(Math.min(...empirical.map((d) => d.getTime())));

  // First time indication switches to Culture-Guided:
  // (a) any new antibiotic with indication Culture-Guided started AFTER firstEmpirical
  // (b) any modify event with new_indication_type = "Culture-Guided"
  const candidates = [];
  for (const a of antibiotics) {
    if (a.indication_type === "Culture-Guided" && a.start_datetime) {
      const t = new Date(a.start_datetime);
      if (!isNaN(t.getTime()) && t >= firstEmpirical) candidates.push(t);
    }
    for (const ev of (a.events || [])) {
      if (ev.new_indication_type === "Culture-Guided" && ev.change_datetime) {
        const t = new Date(ev.change_datetime);
        if (!isNaN(t.getTime()) && t >= firstEmpirical) candidates.push(t);
      }
    }
  }
  if (!candidates.length) return null;
  const firstDeesc = new Date(Math.min(...candidates.map((d) => d.getTime())));
  return (firstDeesc - firstEmpirical) / 3600000; // hours
}

export default function AntibioticTab({ studyId }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [modifyTarget, setModifyTarget] = useState(null);
  const [stopTarget, setStopTarget] = useState(null);
  const [antibioticsStartedTime, setAntibioticsStartedTime] = useState("");
  const [savingStart, setSavingStart] = useState(false);

  async function load() {
    try {
      const [{ data: list }, { data: outcomes }] = await Promise.all([
        api.get(`/patients/${encodeURIComponent(studyId)}/antibiotics`),
        api.get(`/patients/${encodeURIComponent(studyId)}/outcomes`),
      ]);
      setItems(list);
      if (outcomes && outcomes.antibiotics_started_time) {
        const d = new Date(outcomes.antibiotics_started_time);
        if (!isNaN(d.getTime())) {
          const pad = (n) => String(n).padStart(2, "0");
          setAntibioticsStartedTime(
            `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
          );
        }
      }
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoading(false);
    }
  }

  async function saveStartTime() {
    setSavingStart(true);
    try {
      await api.put(`/patients/${encodeURIComponent(studyId)}/outcomes`, {
        antibiotics_started_time: antibioticsStartedTime
          ? new Date(antibioticsStartedTime).toISOString() : null,
      });
      toast.success("Antibiotic therapy start time saved");
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSavingStart(false);
    }
  }

  useEffect(() => { load(); }, [studyId]);

  const timeToDeesc = useMemo(() => computeTimeToDeescalation(items), [items]);

  const activeCount = items.filter((a) => a.status === "Active").length;

  return (
    <div className="space-y-6">
      {/* Antibiotic therapy start time (moved from Outcomes) */}
      <div className="bg-white border border-clinical-border rounded-lg p-6">
        <div className="flex items-end gap-4 flex-wrap">
          <div className="flex-1 min-w-[280px] max-w-md space-y-2">
            <Label className="clinical-label">Antibiotic therapy first started</Label>
            <Input
              data-testid="abx-started-time" type="datetime-local"
              value={antibioticsStartedTime}
              onChange={(e) => setAntibioticsStartedTime(e.target.value)}
            />
            <div className="text-xs text-clinical-subtle">
              Treatment-milestone timestamp used for stewardship metrics and Sepsis-3 audit.
            </div>
          </div>
          <Button
            type="button"
            data-testid="abx-started-save"
            onClick={saveStartTime}
            disabled={savingStart}
            className="bg-clinical-sage hover:bg-clinical-sageHover text-white"
          >
            {savingStart ? "Saving…" : "Save start time"}
          </Button>
        </div>
      </div>

      {/* Summary header */}
      <div className="bg-white border border-clinical-border rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6 flex-wrap">
          <div>
            <div className="clinical-label">Active antibiotics</div>
            <div className="font-heading text-3xl mt-1 font-mono">{activeCount}</div>
          </div>
          <div className="border-l border-clinical-border pl-6">
            <div className="clinical-label">Total drugs (incl. stopped)</div>
            <div className="font-heading text-3xl mt-1 font-mono">{items.length}</div>
          </div>
          <div className="border-l border-clinical-border pl-6">
            <div className="clinical-label">Time to culture de-escalation</div>
            <div
              className="font-heading text-3xl mt-1 font-mono"
              data-testid="time-to-deescalation"
            >
              {timeToDeesc == null
                ? <span className="text-clinical-subtle text-base font-sans italic">—</span>
                : <span>{timeToDeesc.toFixed(1)} <span className="text-clinical-subtle text-sm">hrs</span></span>}
            </div>
            <div className="text-[0.65rem] text-clinical-subtle mt-1">
              First empirical start → first Culture-Guided start / switch
            </div>
          </div>
        </div>
        <Button
          type="button"
          data-testid="abx-add"
          onClick={() => setAddOpen(true)}
          className="bg-clinical-sage hover:bg-clinical-sageHover text-white"
        >
          <Plus size={16} className="mr-2" /> Add New Antibiotic
        </Button>
      </div>

      {/* Registry */}
      <div className="space-y-3" data-testid="abx-list">
        {loading ? (
          <div className="text-clinical-subtle text-sm">Loading…</div>
        ) : items.length === 0 ? (
          <div className="bg-white border border-clinical-border rounded-lg p-12 text-center text-clinical-subtle">
            <Pill className="mx-auto mb-3 text-clinical-subtle" size={28} />
            No antibiotics recorded yet. Click "Add New Antibiotic" to start the registry.
          </div>
        ) : (
          items.map((a) => (
            <AntibioticCard
              key={a.id}
              abx={a}
              onModify={() => setModifyTarget(a)}
              onStop={() => setStopTarget(a)}
              onReload={load}
            />
          ))
        )}
      </div>

      {addOpen && (
        <AddAntibioticDialog
          studyId={studyId}
          onClose={() => setAddOpen(false)}
          onCreated={() => { setAddOpen(false); load(); }}
        />
      )}
      {modifyTarget && (
        <ModifyAntibioticDialog
          abx={modifyTarget}
          onClose={() => setModifyTarget(null)}
          onSaved={() => { setModifyTarget(null); load(); }}
        />
      )}
      {stopTarget && (
        <StopAntibioticDialog
          abx={stopTarget}
          onClose={() => setStopTarget(null)}
          onSaved={() => { setStopTarget(null); load(); }}
        />
      )}
    </div>
  );
}

function AntibioticCard({ abx, onModify, onStop, onReload }) {
  const days = durationDays(abx.start_datetime, abx.stop_datetime);
  const startTxt = abx.start_datetime ? new Date(abx.start_datetime).toLocaleString([], {
    year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }) : "—";
  const stopTxt = abx.stop_datetime ? new Date(abx.stop_datetime).toLocaleString([], {
    year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }) : "—";
  const isActive = abx.status === "Active";
  const events = abx.events || [];

  async function remove() {
    if (!confirm(`Permanently delete record for ${abx.drug_name}?`)) return;
    try {
      await api.delete(`/antibiotics/${abx.id}`);
      toast.success("Antibiotic record deleted");
      onReload();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    }
  }

  return (
    <div
      className="bg-white border-2 rounded-lg p-5"
      style={{ borderColor: isActive ? "#4A5D4E" : "#E5E3DB" }}
      data-testid={`abx-card-${abx.id}`}
    >
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-md flex items-center justify-center"
            style={{
              background: isActive ? "#4A5D4E" : "#E5E3DB",
              color: isActive ? "white" : "#5C5C5C",
            }}
          >
            <Pill size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-heading text-xl">{abx.drug_name}</h3>
              <span
                className="text-[0.65rem] px-2 py-0.5 rounded-full font-semibold tracking-wide uppercase"
                style={{
                  background: isActive ? "rgba(74,93,78,0.1)" : "rgba(92,92,92,0.1)",
                  color: isActive ? "#4A5D4E" : "#5C5C5C",
                }}
                data-testid={`abx-status-${abx.id}`}
              >
                {abx.status}
              </span>
              <span
                className="text-[0.65rem] px-2 py-0.5 rounded-full font-semibold tracking-wide uppercase"
                style={{
                  background: abx.indication_type === "Empirical" ? "rgba(212,163,115,0.18)" : "rgba(69,123,157,0.18)",
                  color: abx.indication_type === "Empirical" ? "#A06832" : "#2C5E7C",
                }}
              >
                {abx.indication_type}
              </span>
            </div>
            <div className="text-sm text-clinical-subtle mt-1">
              {abx.dose_and_route || "—"} · {abx.frequency || "—"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          {isActive && (
            <>
              <Button type="button" variant="outline" size="sm"
                data-testid={`abx-modify-${abx.id}`}
                onClick={onModify}
                className="border-clinical-border">
                <Edit3 size={14} className="mr-1.5" /> Modify / Change
              </Button>
              <Button type="button" variant="outline" size="sm"
                data-testid={`abx-stop-${abx.id}`}
                onClick={onStop}
                className="border-clinical-critical text-clinical-critical hover:bg-clinical-critical hover:text-white">
                <Square size={14} className="mr-1.5" /> Stop
              </Button>
            </>
          )}
          <button type="button" onClick={remove}
            data-testid={`abx-delete-${abx.id}`}
            className="text-clinical-subtle hover:text-clinical-critical p-2">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-3 mt-4 pt-4 border-t border-clinical-border text-sm">
        <div>
          <div className="clinical-label">Started</div>
          <div className="font-mono text-xs mt-0.5">{startTxt}</div>
        </div>
        <div>
          <div className="clinical-label">Stopped</div>
          <div className="font-mono text-xs mt-0.5">{stopTxt}</div>
        </div>
        <div>
          <div className="clinical-label">Duration of therapy</div>
          <div
            className="font-mono text-sm font-semibold mt-0.5"
            data-testid={`abx-duration-${abx.id}`}
          >
            {formatDays(days)}{isActive ? <span className="text-clinical-sage text-xs font-sans ml-1">(running)</span> : null}
          </div>
        </div>
        <div>
          <div className="clinical-label">Change events</div>
          <div className="font-mono text-sm mt-0.5">{events.length}</div>
        </div>
      </div>

      {events.length > 0 && (
        <div className="mt-4 pt-3 border-t border-clinical-border">
          <div className="clinical-label mb-2">Event log</div>
          <ol className="space-y-2">
            {events.map((ev, i) => (
              <li
                key={i}
                data-testid={`abx-event-${abx.id}-${i}`}
                className="text-xs border-l-2 border-clinical-info pl-3 py-1"
              >
                <div className="flex items-center gap-2">
                  <Activity size={12} className="text-clinical-info" />
                  <span className="font-mono font-medium">
                    {ev.change_datetime ? new Date(ev.change_datetime).toLocaleString([], { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—"}
                  </span>
                  <span className="font-semibold">{ev.reason_for_change}</span>
                </div>
                <div className="text-clinical-subtle mt-0.5 pl-5">
                  {ev.new_drug_name ? `→ ${ev.new_drug_name}` : ""}
                  {ev.new_dose_and_route ? ` · ${ev.new_dose_and_route}` : ""}
                  {ev.new_frequency ? ` · ${ev.new_frequency}` : ""}
                  {ev.new_indication_type ? ` · ${ev.new_indication_type}` : ""}
                  {ev.notes ? ` · ${ev.notes}` : ""}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {abx.stop_reason && !isActive && (
        <div className="mt-3 pt-3 border-t border-clinical-border text-xs text-clinical-subtle">
          <span className="clinical-label mr-2">Stop reason:</span>{abx.stop_reason}
        </div>
      )}
    </div>
  );
}

function AddAntibioticDialog({ studyId, onClose, onCreated }) {
  const [form, setForm] = useState({
    drug_name: "",
    indication_type: "Empirical",
    start_datetime: nowLocal(),
    dose_and_route: "",
    frequency: "OD",
  });
  const [saving, setSaving] = useState(false);

  async function save(e) {
    e.preventDefault();
    if (!form.drug_name.trim()) { toast.error("Drug name is required"); return; }
    setSaving(true);
    try {
      await api.post(`/patients/${encodeURIComponent(studyId)}/antibiotics`, {
        drug_name: form.drug_name.trim(),
        indication_type: form.indication_type,
        start_datetime: new Date(form.start_datetime).toISOString(),
        dose_and_route: form.dose_and_route || "",
        frequency: form.frequency,
      });
      toast.success("Antibiotic added to registry");
      onCreated();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={true} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle className="font-heading">Add antibiotic</DialogTitle></DialogHeader>
        <form onSubmit={save} className="grid grid-cols-2 gap-4 pt-2">
          <div className="col-span-2 space-y-2">
            <Label className="clinical-label">Drug name *</Label>
            <Input
              list="common-abx"
              data-testid="abx-add-drug"
              required
              value={form.drug_name}
              onChange={(e) => setForm({ ...form, drug_name: e.target.value })}
              placeholder="e.g. Piperacillin-Tazobactam"
            />
            <datalist id="common-abx">
              {COMMON_ABX.map((a) => <option key={a} value={a} />)}
            </datalist>
          </div>
          <div className="space-y-2">
            <Label className="clinical-label">Indication *</Label>
            <Select value={form.indication_type}
              onValueChange={(v) => setForm({ ...form, indication_type: v })}>
              <SelectTrigger data-testid="abx-add-indication"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Empirical">Empirical</SelectItem>
                <SelectItem value="Culture-Guided">Culture-Guided</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="clinical-label">Start time *</Label>
            <Input
              data-testid="abx-add-start" required type="datetime-local"
              value={form.start_datetime}
              onChange={(e) => setForm({ ...form, start_datetime: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label className="clinical-label">Dose & route</Label>
            <Input
              data-testid="abx-add-dose"
              value={form.dose_and_route}
              onChange={(e) => setForm({ ...form, dose_and_route: e.target.value })}
              placeholder="e.g. 4.5g IV"
            />
          </div>
          <div className="space-y-2">
            <Label className="clinical-label">Frequency</Label>
            <Select value={form.frequency} onValueChange={(v) => setForm({ ...form, frequency: v })}>
              <SelectTrigger data-testid="abx-add-frequency"><SelectValue /></SelectTrigger>
              <SelectContent>
                {FREQUENCIES.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="col-span-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" data-testid="abx-add-submit" disabled={saving}
              className="bg-clinical-sage hover:bg-clinical-sageHover text-white">
              {saving ? "Saving…" : "Add antibiotic"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ModifyAntibioticDialog({ abx, onClose, onSaved }) {
  const [form, setForm] = useState({
    change_datetime: nowLocal(),
    reason_for_change: "De-escalation",
    new_drug_name: abx.drug_name,
    new_dose_and_route: abx.dose_and_route || "",
    new_frequency: abx.frequency || "OD",
    new_indication_type: abx.indication_type,
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/antibiotics/${abx.id}/modify`, {
        change_datetime: new Date(form.change_datetime).toISOString(),
        reason_for_change: form.reason_for_change,
        new_drug_name: form.new_drug_name || null,
        new_dose_and_route: form.new_dose_and_route || null,
        new_frequency: form.new_frequency || null,
        new_indication_type: form.new_indication_type || null,
        notes: form.notes || null,
      });
      toast.success("Change logged");
      onSaved();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={true} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading">Modify / change · {abx.drug_name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="grid grid-cols-2 gap-4 pt-2">
          <div className="space-y-2">
            <Label className="clinical-label">Change time *</Label>
            <Input
              data-testid="abx-modify-time" required type="datetime-local"
              value={form.change_datetime}
              onChange={(e) => setForm({ ...form, change_datetime: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label className="clinical-label">Reason *</Label>
            <Select value={form.reason_for_change}
              onValueChange={(v) => setForm({ ...form, reason_for_change: v })}>
              <SelectTrigger data-testid="abx-modify-reason"><SelectValue /></SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-2">
            <Label className="clinical-label">New drug name</Label>
            <Input
              list="common-abx-2"
              data-testid="abx-modify-drug"
              value={form.new_drug_name}
              onChange={(e) => setForm({ ...form, new_drug_name: e.target.value })}
            />
            <datalist id="common-abx-2">
              {COMMON_ABX.map((a) => <option key={a} value={a} />)}
            </datalist>
          </div>
          <div className="space-y-2">
            <Label className="clinical-label">New dose & route</Label>
            <Input
              data-testid="abx-modify-dose"
              value={form.new_dose_and_route}
              onChange={(e) => setForm({ ...form, new_dose_and_route: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label className="clinical-label">New frequency</Label>
            <Select value={form.new_frequency}
              onValueChange={(v) => setForm({ ...form, new_frequency: v })}>
              <SelectTrigger data-testid="abx-modify-frequency"><SelectValue /></SelectTrigger>
              <SelectContent>
                {FREQUENCIES.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-2">
            <Label className="clinical-label">New indication</Label>
            <Select value={form.new_indication_type}
              onValueChange={(v) => setForm({ ...form, new_indication_type: v })}>
              <SelectTrigger data-testid="abx-modify-indication"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Empirical">Empirical</SelectItem>
                <SelectItem value="Culture-Guided">Culture-Guided</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-2">
            <Label className="clinical-label">Notes</Label>
            <Textarea
              data-testid="abx-modify-notes" rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <DialogFooter className="col-span-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" data-testid="abx-modify-submit" disabled={saving}
              className="bg-clinical-sage hover:bg-clinical-sageHover text-white">
              {saving ? "Saving…" : "Log change"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StopAntibioticDialog({ abx, onClose, onSaved }) {
  const [stop_datetime, setStopDt] = useState(nowLocal());
  const [stop_reason, setStopReason] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/antibiotics/${abx.id}/stop`, {
        stop_datetime: new Date(stop_datetime).toISOString(),
        stop_reason: stop_reason || null,
      });
      toast.success("Antibiotic stopped");
      onSaved();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={true} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">Stop · {abx.drug_name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label className="clinical-label">Stop time *</Label>
            <Input
              data-testid="abx-stop-time" required type="datetime-local"
              value={stop_datetime}
              onChange={(e) => setStopDt(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label className="clinical-label">Reason (optional)</Label>
            <Textarea
              data-testid="abx-stop-reason" rows={2}
              value={stop_reason}
              onChange={(e) => setStopReason(e.target.value)}
              placeholder="e.g. Source control achieved, course completed"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" data-testid="abx-stop-submit" disabled={saving}
              className="bg-clinical-critical hover:bg-clinical-critical/90 text-white">
              {saving ? "Saving…" : "Stop antibiotic"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
