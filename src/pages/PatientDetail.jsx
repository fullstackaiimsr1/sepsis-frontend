import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import RegistrationTab from "@/components/tabs/RegistrationTab";
import HourlyLogTab from "@/components/tabs/HourlyLogTab";
import DailyAssessmentTab from "@/components/tabs/DailyAssessmentTab";
import AntibioticTab from "@/components/tabs/AntibioticTab";
import OutcomesTab from "@/components/tabs/OutcomesTab";

export default function PatientDetail() {
  const { studyId } = useParams();
  const [patient, setPatient] = useState(null);
  const [hourly, setHourly] = useState([]);
  const [daily, setDaily] = useState([]);
  const [pocus, setPocus] = useState([]);
  const [outcomes, setOutcomes] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    try {
      const [p, h, d, pc, o] = await Promise.all([
        api.get(`/patients/${encodeURIComponent(studyId)}`),
        api.get(`/patients/${encodeURIComponent(studyId)}/hourly`),
        api.get(`/patients/${encodeURIComponent(studyId)}/daily`),
        api.get(`/patients/${encodeURIComponent(studyId)}/pocus`),
        api.get(`/patients/${encodeURIComponent(studyId)}/outcomes`),
      ]);
      setPatient(p.data);
      setHourly(h.data);
      setDaily(d.data);
      setPocus(pc.data);
      setOutcomes(o.data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, [studyId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-clinical-bg text-clinical-subtle">
        Loading patient…
      </div>
    );
  }
  if (!patient) return null;

  // latest vitals for header
  const lastHourly = hourly.length ? hourly[hourly.length - 1] : null;

  return (
    <div className="min-h-screen bg-clinical-bg">
      <header className="border-b border-clinical-border bg-white sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 md:px-8 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-4">
            <Link to="/" data-testid="back-to-dashboard">
              <Button variant="ghost" size="sm" className="text-clinical-subtle">
                <ChevronLeft size={16} className="mr-1" /> Dashboard
              </Button>
            </Link>
            <div className="border-l border-clinical-border pl-4">
              <div className="clinical-label">Study ID</div>
              <div className="font-heading text-xl font-medium font-mono">{patient.study_id}</div>
            </div>
          </div>
          <div className="flex gap-6 text-xs">
            <div>
              <div className="clinical-label">CR #</div>
              <div className="font-mono font-medium">{patient.cr_number || "—"}</div>
            </div>
            <div>
              <div className="clinical-label">Bed</div>
              <div className="font-mono font-medium">{patient.icu_bed_number || "—"}</div>
            </div>
            <div>
              <div className="clinical-label">Age / Sex</div>
              <div className="font-mono font-medium">{patient.age} / {patient.gender}</div>
            </div>
            {lastHourly && (
              <>
                <div>
                  <div className="clinical-label">Last HR</div>
                  <div className="font-mono font-medium">{lastHourly.heart_rate ?? "—"}</div>
                </div>
                <div>
                  <div className="clinical-label">Last MAP</div>
                  <div className="font-mono font-medium">{lastHourly.map ?? "—"}</div>
                </div>
                <div>
                  <div className="clinical-label">Last SpO₂</div>
                  <div className="font-mono font-medium">{lastHourly.spo2 ?? "—"}</div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 md:px-8 py-8">
        <Tabs defaultValue="registration" className="w-full">
          <TabsList className="bg-white border border-clinical-border p-1 h-auto">
            <TabsTrigger value="registration" data-testid="tab-registration" className="data-[state=active]:bg-clinical-sage data-[state=active]:text-white px-4 py-2">
              1. Registration
            </TabsTrigger>
            <TabsTrigger value="hourly" data-testid="tab-hourly" className="data-[state=active]:bg-clinical-sage data-[state=active]:text-white px-4 py-2">
              2. Hourly Log <span className="ml-2 text-xs opacity-70">({hourly.length})</span>
            </TabsTrigger>
            <TabsTrigger value="daily" data-testid="tab-daily" className="data-[state=active]:bg-clinical-sage data-[state=active]:text-white px-4 py-2">
              3. Daily / SOFA
            </TabsTrigger>
            <TabsTrigger value="antibiotics" data-testid="tab-antibiotics" className="data-[state=active]:bg-clinical-sage data-[state=active]:text-white px-4 py-2">
              4. Antibiotic Stewardship
            </TabsTrigger>
            <TabsTrigger value="outcomes" data-testid="tab-outcomes" className="data-[state=active]:bg-clinical-sage data-[state=active]:text-white px-4 py-2">
              5. Outcomes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="registration" className="mt-8">
            <RegistrationTab patient={patient} onSaved={loadAll} />
          </TabsContent>
          <TabsContent value="hourly" className="mt-8">
            <HourlyLogTab studyId={patient.study_id} hourly={hourly} onChange={loadAll} />
          </TabsContent>
          <TabsContent value="daily" className="mt-8">
            <DailyAssessmentTab
              studyId={patient.study_id}
              daily={daily}
              pocus={pocus}
              hourly={hourly}
              admissionTime={patient.admission_time}
              onChange={loadAll}
            />
          </TabsContent>
          <TabsContent value="antibiotics" className="mt-8">
            <AntibioticTab studyId={patient.study_id} />
          </TabsContent>
          <TabsContent value="outcomes" className="mt-8">
            <OutcomesTab
              studyId={patient.study_id}
              outcomes={outcomes}
              daily={daily}
              hourly={hourly}
              admissionTime={patient.admission_time}
              onSaved={loadAll}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
