'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, FileText, User } from 'lucide-react';
import ReportFormShell, { FormSection } from '../../../../../components/reports/ReportFormShell';
import CaseSelect from '../../../../../components/reports/CaseSelect';
import RankSelect from '../../../../../components/common/RankSelect';
import { useReportSubmission } from '../../../../../hooks/useReportSubmission';
import { getSubmissionDeadline } from '../../../../../lib/report-timeliness';
import { CAUSES_OF_FIRE } from '../../../../../lib/incident-details';

const Required = () => <span className="text-bfp-red">*</span>;

export default function FinalInvestigationForm() {
  const searchParams = useSearchParams();
  const report = useReportSubmission();
  // The chosen case (its Spot/Progress reports), which sets this report's deadline.
  const [selectedCase, setSelectedCase] = useState(null);
  const deadline = selectedCase
    ? getSubmissionDeadline('FINAL_INVESTIGATION', { caseReports: [selectedCase.spot, ...(selectedCase.progressReports || [])] })
    : null;
  const isLate = !!(deadline && new Date() > deadline);

  const [formData, setFormData] = useState({
    reportDate: new Date().toISOString().split('T')[0],
    incidentId: searchParams.get('incidentId') || '',
    respondingUnits: '',
    respondingOfficer: '',
    reportingOfficerRank: '',
    stationCommanderName: '',
    casualtiesInjured: '',
    casualtiesFatalities: '',
    rescueOperations: '',
    causeOfFire: '',
    causeOfFireOther: '',
  });

  // Started from a Spot report's "Start ... Report" button: the case is fixed to that Spot report.
  const caseLocked = !!searchParams.get('incidentId');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Blank = keep the count recorded on the Spot report.
  const optionalCount = (key) => formData[key] !== '' && { [key]: Number(formData[key]) || 0 };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.incidentId) {
      report.fail('Select the case (from its Spot report) this report continues.', { scroll: true });
      return;
    }
    if (!formData.respondingOfficer) { report.fail('Please enter the reporting officer name.'); return; }
    if (!formData.causeOfFire || (formData.causeOfFire === 'Other' && !formData.causeOfFireOther.trim())) {
      report.fail('Please state the cause of fire.');
      return;
    }
    // Blank counts as 0 (Final report: keeps the Spot report's count).
    if (![formData.casualtiesInjured, formData.casualtiesFatalities].every((count) => Number.isInteger(Number(count)))) {
      report.fail('Casualty counts must be whole numbers', { scroll: true });
      return;
    }
    if (!report.checkFiles({ isLate })) return;

    await report.submit({
      fields: {
        reportType: 'FINAL_INVESTIGATION',
        incidentId: formData.incidentId || undefined,
        reportDate: formData.reportDate,
        respondingUnits: formData.respondingUnits,
        respondingOfficer: formData.respondingOfficer,
        reportingOfficerRank: formData.reportingOfficerRank,
        stationCommanderName: formData.stationCommanderName,
        content: JSON.stringify({
          ...optionalCount('casualtiesInjured'),
          ...optionalCount('casualtiesFatalities'),
          ...optionalCount('rescueOperations'),
          causeOfFire: formData.causeOfFire === 'Other' ? formData.causeOfFireOther.trim() : formData.causeOfFire,
        }),
      },
      isLate,
      successMessage: 'Final Investigation Report submitted successfully.',
    });
  };

  const officerDetails = (
    <FormSection icon={User} title="Officer Details">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="form-label" htmlFor="final-units">Responding Units</label>
          <input id="final-units" type="text" name="respondingUnits" value={formData.respondingUnits} onChange={handleChange} className="form-input" placeholder="Unit names / call signs" />
        </div>
        <div>
          <label className="form-label" htmlFor="final-officer">Reporting Officer <Required /></label>
          <input id="final-officer" type="text" name="respondingOfficer" value={formData.respondingOfficer} onChange={handleChange} className="form-input" placeholder="Full name" required />
        </div>
        <div>
          <label className="form-label" htmlFor="final-officer-rank">Officer Rank</label>
          <RankSelect id="final-officer-rank" name="reportingOfficerRank" value={formData.reportingOfficerRank} onChange={handleChange} />
        </div>
        <div>
          <label className="form-label" htmlFor="final-chief">Chief Incharge</label>
          <input id="final-chief" type="text" name="stationCommanderName" value={formData.stationCommanderName} onChange={handleChange} className="form-input" placeholder="Full name" />
        </div>
      </div>
    </FormSection>
  );

  const countField = (name, label, step, placeholder) => (
    <div>
      <label className="form-label" htmlFor={`final-${name}`}>{label}</label>
      <input id={`final-${name}`} type="number" name={name} value={formData[name]} onChange={handleChange} className="form-input" min="0" max="9999" step={step} inputMode="numeric" placeholder={placeholder} />
    </div>
  );

  return (
    <ReportFormShell
      report={report}
      icon={CheckCircle2}
      title="Final Investigation Report"
      description="Completed investigation report with cause of fire and final findings."
      submitLabel="Submit Final Investigation Report"
      onSubmit={handleSubmit}
      afterRecipient={officerDetails}
      isLate={isLate}
      deadline={deadline}
    >
      <FormSection icon={FileText} title="Report Information">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="form-label" htmlFor="final-report-date">Report Date <Required /></label>
            <input id="final-report-date" type="date" name="reportDate" value={formData.reportDate} onChange={handleChange} className="form-input" required />
          </div>
          <div>
            <label className="form-label" htmlFor="final-case">Linked Spot report (case) <Required /></label>
            <CaseSelect id="final-case" value={formData.incidentId} onChange={handleChange} reportType="FINAL_INVESTIGATION" locked={caseLocked} onCaseChange={setSelectedCase} />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="form-label" htmlFor="final-cause">Cause of Fire <Required /></label>
            <select id="final-cause" name="causeOfFire" value={formData.causeOfFire} onChange={handleChange} className="form-input" required>
              <option value="">— Select —</option>
              {CAUSES_OF_FIRE.map((cause) => (
                <option key={cause} value={cause}>{cause}</option>
              ))}
              <option value="Other">Other (specify)</option>
            </select>
          </div>
          {formData.causeOfFire === 'Other' && (
            <div>
              <label className="form-label" htmlFor="final-cause-other">Specify the cause <Required /></label>
              <input id="final-cause-other" type="text" name="causeOfFireOther" value={formData.causeOfFireOther} onChange={handleChange} className="form-input" maxLength={200} required />
            </div>
          )}
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {countField('casualtiesInjured', 'Final count: Injured', 'any', 'Leave blank to keep the Spot report count')}
          {countField('casualtiesFatalities', 'Final count: Fatalities', 'any', 'Leave blank to keep the Spot report count')}
          {countField('rescueOperations', 'Final count: Rescue Operations', '1', 'Leave blank to keep')}
        </div>
      </FormSection>
    </ReportFormShell>
  );
}
