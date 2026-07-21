import React, { useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const COMORBIDITIES = ["DM", "HTN", "COPD", "CKD", "IHD", "Cardiac illness", "Immunocompromised"];

function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function RegistrationTab({ patient, onSaved }) {
  const [form, setForm] = useState({
    patient_name: patient.patient_name || "",
    age: patient.age,
    gender: patient.gender,
    icu_bed_number: patient.icu_bed_number || "",
    cr_number: patient.cr_number || "",
    admission_time: toLocalInput(patient.admission_time),
    admission_diagnosis: patient.admission_diagnosis || "",
    comorbidities: patient.comorbidities || [],
  });
  const [saving, setSaving] = useState(false);

  function toggle(c) {
    setForm((f) => ({
      ...f,
      comorbidities: f.comorbidities.includes(c)
        ? f.comorbidities.filter((x) => x !== c)
        : [...f.comorbidities, c],
    }));
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/patients/${encodeURIComponent(patient.study_id)}`, {
        ...form,
        age: Number(form.age),
        icu_bed_number: form.icu_bed_number || null,
        cr_number: form.cr_number || null,
        admission_time: form.admission_time ? new Date(form.admission_time).toISOString() : undefined,
      });
      toast.success("Registration updated");
      onSaved();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white border border-clinical-border rounded-lg p-8">
      <div className="mb-6">
        <div className="clinical-label">Tab 1</div>
        <h2 className="font-heading text-2xl mt-1">Patient Registration</h2>
        <p className="text-sm text-clinical-subtle mt-2">
          Static demographics and admission profile. Study ID cannot be changed.
        </p>
      </div>
      <form onSubmit={save} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2 space-y-2">
          <Label className="clinical-label">Patient name</Label>
          <Input data-testid="reg-patient-name"
            value={form.patient_name}
            onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
            placeholder="First and last name" />
        </div>
        <div className="space-y-2">
          <Label className="clinical-label">Age</Label>
          <Input data-testid="reg-age" required type="number" min={18} max={120}
            value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label className="clinical-label">Gender</Label>
          <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
            <SelectTrigger data-testid="reg-gender"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="M">Male</SelectItem>
              <SelectItem value="F">Female</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label className="clinical-label">CR number</Label>
          <Input data-testid="reg-cr-number"
            value={form.cr_number}
            onChange={(e) => setForm({ ...form, cr_number: e.target.value })}
            placeholder="Hospital CR / MRN" />
        </div>
        <div className="space-y-2">
          <Label className="clinical-label">ICU bed number</Label>
          <Input data-testid="reg-bed-number"
            value={form.icu_bed_number}
            onChange={(e) => setForm({ ...form, icu_bed_number: e.target.value })}
            placeholder="e.g. ICU-B4" />
        </div>
        <div className="md:col-span-2 space-y-2">
          <Label className="clinical-label">Admission time</Label>
          <Input data-testid="reg-admission-time" type="datetime-local"
            value={form.admission_time}
            onChange={(e) => setForm({ ...form, admission_time: e.target.value })} />
        </div>
        <div className="md:col-span-2 space-y-2">
          <Label className="clinical-label">Admission diagnosis</Label>
          <Textarea data-testid="reg-diagnosis" rows={3}
            value={form.admission_diagnosis}
            onChange={(e) => setForm({ ...form, admission_diagnosis: e.target.value })} />
        </div>
        <div className="md:col-span-2 space-y-2">
          <Label className="clinical-label">Comorbidities</Label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-1">
            {COMORBIDITIES.map((c) => (
              <label key={c} className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox data-testid={`reg-comorbidity-${c}`}
                  checked={form.comorbidities.includes(c)}
                  onCheckedChange={() => toggle(c)} />
                <span>{c}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="md:col-span-2 pt-2">
          <Button
            data-testid="reg-save" type="submit" disabled={saving}
            className="bg-clinical-sage hover:bg-clinical-sageHover text-white"
          >
            {saving ? "Saving…" : "Save registration"}
          </Button>
        </div>
      </form>
    </div>
  );
}
