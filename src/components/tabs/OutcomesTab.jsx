import React, { useEffect, useMemo, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Activity, AlertTriangle } from "lucide-react";
import { calculateSofa } from "@/lib/sofa";
import { formatValue } from "../../constants/testIds/home";

function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function detectSepsisOnset(daily, hourly, admissionTime) {
  if (!admissionTime || !daily?.length) return null;
  const adm = new Date(admissionTime);
  if (isNaN(adm.getTime())) return null;
  const infectionLabs = daily
    .filter((d) => d.infection_identified === true && d.lab_time)
    .sort((a, b) => new Date(a.lab_time) - new Date(b.lab_time));
  for (const lab of infectionLabs) {
    const day = lab.study_day;
    const labsForDay = daily.filter((d) => d.study_day === day);
    const start = new Date(adm.getTime() + (day - 1) * 86400000);
    const end = new Date(start.getTime() + 86400000);
    const hourlyForDay = (hourly || []).filter((h) => {
      const t = new Date(h.log_time);
      return t >= start && t < end;
    });
    const sofa = calculateSofa(labsForDay, hourlyForDay);
    if (sofa.total >= 2) {
      return { time: lab.lab_time, sofa: sofa.total, source: lab.infection_source };
    }
  }
  return null;
}

export default function OutcomesTab({ studyId, outcomes, daily, hourly, admissionTime, onSaved }) {
  const [form, setForm] = useState({
    antibiotics_started_time: "",
    sepsis_onset_time: "",
    final_diagnosis: "",
    icu_days_stay: "",
    icu_outcome: "",
    recovered_ward: "",
  });
  const [saving, setSaving] = useState(false);

  const autoSepsis = useMemo(
    () => detectSepsisOnset(daily, hourly, admissionTime),
    [daily, hourly, admissionTime]
  );

  useEffect(() => {
    if (!outcomes) return;
    setForm({
      antibiotics_started_time: toLocalInput(outcomes.antibiotics_started_time),
      sepsis_onset_time: toLocalInput(outcomes.sepsis_onset_time),
      final_diagnosis: outcomes.final_diagnosis || "",
      icu_days_stay: outcomes.icu_days_stay ?? "",
      icu_outcome: outcomes.icu_outcome || "",
    });
  }, [outcomes]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const daysNum = form.icu_days_stay === "" ? null : Number(form.icu_days_stay);
      await api.put(`/patients/${encodeURIComponent(studyId)}/outcomes`, {
        antibiotics_started_time: form.antibiotics_started_time
          ? new Date(form.antibiotics_started_time).toISOString() : null,
        sepsis_onset_time: form.sepsis_onset_time
          ? new Date(form.sepsis_onset_time).toISOString() : null,
        final_diagnosis: form.final_diagnosis || null,
        icu_days_stay: Number.isFinite(daysNum) ? daysNum : null,
        icu_outcome: form.icu_outcome || null,
        recovered_ward: form.icu_outcome === "Recovered" ? (form.recovered_ward || null) : null,
      });
      toast.success("Outcomes saved");
      onSaved();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSaving(false);
    }
  }

  function copyAutoToPhysician() {
    if (!autoSepsis) return;
    setForm((f) => ({ ...f, sepsis_onset_time: toLocalInput(autoSepsis.time) }));
    toast.success("Copied auto-detected onset to physician field");
  }

  // Outcome object data tranceformed into an array
  const outcomesArray = outcomes
    ? Object.entries(outcomes)
      .filter(([key]) => key !== "id")
      .map(([key, value]) => ({
        name: key.replace(/_/g, " "),
        value: formatValue(value)
      }))
    : [];

  return (
    <div className="bg-white border border-clinical-border rounded-lg p-8 max-w-4xl">
      <div className="mb-6">
        <div className="clinical-label">Tab 4</div>
        <h2 className="font-heading text-2xl mt-1">Ground Truth & Outcomes</h2>
        <p className="text-sm text-clinical-subtle mt-2">
          Single, consolidated record of treatment milestones and final ICU outcome.
        </p>
      </div>

      {/* --- Sepsis Onset --- */}
      <section className="mb-8">
        <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">
          Sepsis Onset
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Auto-detected */}
          <div
            data-testid="auto-sepsis-card"
            className="border-2 rounded-md p-4"
            style={{
              borderColor: autoSepsis ? "#C25953" : "#E5E3DB",
              background: autoSepsis ? "rgba(194,89,83,0.05)" : "transparent",
            }}
          >
            <div className="flex items-center gap-2 mb-2">
              <Activity size={14} className="text-clinical-sage" />
              <div className="clinical-label">Auto-detected sepsis onset</div>
            </div>
            <div className="text-[0.7rem] text-clinical-subtle mb-3">
              Sepsis-3: first lab draw where infection is identified <em>and</em> SOFA ≥ 2 for that study day.
            </div>
            {autoSepsis ? (
              <>
                <div className="flex items-start gap-2">
                  <AlertTriangle size={16} className="text-clinical-critical mt-0.5" />
                  <div>
                    <div
                      data-testid="auto-sepsis-time"
                      className="font-mono text-base font-medium text-clinical-critical"
                    >
                      {new Date(autoSepsis.time).toLocaleString([], {
                        year: "numeric", month: "short", day: "2-digit",
                        hour: "2-digit", minute: "2-digit",
                      })}
                    </div>
                    <div className="text-xs text-clinical-subtle mt-1">
                      SOFA on that day = <span className="font-mono">{autoSepsis.sofa}</span>
                      {autoSepsis.source ? ` · source: ${autoSepsis.source}` : ""}
                    </div>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="copy-auto-to-physician"
                  onClick={copyAutoToPhysician}
                  className="mt-3 border-clinical-sage text-clinical-sage text-xs"
                >
                  Use as physician onset →
                </Button>
              </>
            ) : (
              <div
                data-testid="auto-sepsis-time"
                className="text-sm text-clinical-subtle italic"
              >
                Not yet detected — needs a lab draw with infection identified AND SOFA ≥ 2 on that day.
              </div>
            )}
          </div>

          {/* Physician-entered */}
          <div className="border-2 border-clinical-border rounded-md p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="clinical-label">Sepsis onset — per critical care physician</div>
            </div>
            <div className="text-[0.7rem] text-clinical-subtle mb-3">
              Clinical judgement by the treating intensivist (ground truth for the dataset).
            </div>
            <Input
              data-testid="out-sepsis-time"
              type="datetime-local"
              value={form.sepsis_onset_time}
              onChange={(e) => setForm({ ...form, sepsis_onset_time: e.target.value })}
            />
          </div>
        </div>
      </section>

      {/* --- Outcome entries --- */}
      {outcomesArray.length > 0 && (
        <section className="mb-8">
          <div className="font-heading text-lg mb-3 pb-2 border-b border-clinical-border">
            Outcome Entries
          </div>
          <div className="bg-white border border-clinical-border rounded-lg p-6">
            {outcomesArray.length > 0
              ? <div className="flex items-start gap-3">
                <div className="flex-1">
                  <div className="mt-3 flex flex-col gap-2 text-sm">
                    {outcomesArray?.map((item) => (
                      <div key={item.name} className="flex flex-wrap items-baseline gap-2">
                        <span className="clinical-label font-medium capitalize">
                          {item.name} :
                        </span>
                        <span className="text-xs text-gray-900 dark:text-gray-100 whitespace-pre-line">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              : <div className="text-sm text-clinical-subtle py-3">No Outcome details recorded yet for this day.</div>
            }
          </div>
        </section>
      )}

      <form onSubmit={submit} className="space-y-6">
        <div className="space-y-2">
          <Label className="clinical-label">Final diagnosis</Label>
          <Textarea
            data-testid="out-final-diagnosis" rows={3}
            value={form.final_diagnosis}
            onChange={(e) => setForm({ ...form, final_diagnosis: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label className="clinical-label">ICU length of stay (days)</Label>
            <Input
              data-testid="out-icu-days" type="number" min={0} max={365}
              value={form.icu_days_stay}
              onChange={(e) => setForm({ ...form, icu_days_stay: e.target.value })}
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label className="clinical-label">ICU outcome</Label>
            <Select
              value={form.icu_outcome}
              onValueChange={(v) => setForm({ ...form, icu_outcome: v })}
            >
              <SelectTrigger data-testid="out-outcome">
                <SelectValue placeholder="Select outcome" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Recovered">Recovered</SelectItem>
                <SelectItem value="Death">Death</SelectItem>
                <SelectItem value="Transferred">Transferred</SelectItem>
                <SelectItem value="LAMA">LAMA</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {form.icu_outcome === "Recovered" && (
          <div className="space-y-2 animate-fade-up border-l-4 border-clinical-sage pl-4 bg-clinical-muted/40 rounded-r-md py-3 pr-3">
            <Label className="clinical-label">Ward shifted to *</Label>
            <Input
              data-testid="out-recovered-ward"
              value={form.recovered_ward}
              onChange={(e) => setForm({ ...form, recovered_ward: e.target.value })}
              placeholder="e.g. General Medicine Ward 3B, Step-down Unit, HDU"
            />
            <div className="text-[0.7rem] text-clinical-subtle">
              Required when the patient is recovered and being shifted out of ICU.
            </div>
          </div>
        )}

        <Button type="submit" data-testid="out-save" disabled={saving}
          className="bg-clinical-sage hover:bg-clinical-sageHover text-white">
          {saving ? "Saving…" : "Save outcomes"}
        </Button>
      </form>
    </div>
  );
}
