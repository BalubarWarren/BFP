'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Clock, FileText } from 'lucide-react';
import ReportFormShell, { FormSection } from '../../../../../components/reports/ReportFormShell';
import CaseSelect from '../../../../../components/reports/CaseSelect';
import { useReportSubmission } from '../../../../../hooks/useReportSubmission';
import { getSubmissionDeadline } from '../../../../../lib/report-timeliness';

export default function ProgressInvestigationForm() {
  const searchParams = useSearchParams();
  const report = useReportSubmission();
  // The chosen case (its Spot/Progress reports), which sets this report's deadline.
  const [selectedCase, setSelectedCase] = useState(null);
  const deadline = selectedCase
    ? getSubmissionDeadline('PROGRESS_INVESTIGATION', { caseReports: [selectedCase.spot, ...(selectedCase.progressReports || [])] })
    : null;
  const isLate = !!(deadline && new Date() > deadline);

  const [formData, setFormData] = useState({
    reportDate: new Date().toISOString().split('T')[0],
    incidentId: searchParams.get('incidentId') || '',
  });

  // Started from a Spot report's "Start ... Report" button: the case is fixed to that Spot report.
  const caseLocked = !!searchParams.get('incidentId');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.incidentId) {
      report.fail('Select the case (from its Spot report) this report continues.', { scroll: true });
      return;
    }
    if (!report.checkFiles({ isLate })) return;

    await report.submit({
      fields: {
        reportType: 'PROGRESS_INVESTIGATION',
        incidentId: formData.incidentId || undefined,
        reportDate: formData.reportDate,
        content: JSON.stringify({}),
      },
      isLate,
      successMessage: 'Progress Investigation Report submitted successfully.',
    });
  };

  return (
    <ReportFormShell
      report={report}
      icon={Clock}
      title="Progress Investigation Report"
      description="Follow-up report on an ongoing fire investigation."
      submitLabel="Submit Progress Investigation Report"
      onSubmit={handleSubmit}
      isLate={isLate}
      deadline={deadline}
    >
      <FormSection icon={FileText} title="Report Information">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="form-label" htmlFor="progress-report-date">Report Date <span className="text-bfp-red">*</span></label>
            <input id="progress-report-date" type="date" name="reportDate" value={formData.reportDate} onChange={handleChange} className="form-input" required />
          </div>
          <div>
            <label className="form-label" htmlFor="progress-case">Linked Spot report (case) <span className="text-bfp-red">*</span></label>
            <CaseSelect id="progress-case" value={formData.incidentId} onChange={handleChange} reportType="PROGRESS_INVESTIGATION" locked={caseLocked} onCaseChange={setSelectedCase} />
          </div>
        </div>
      </FormSection>
    </ReportFormShell>
  );
}
