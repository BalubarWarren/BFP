'use client';

import { useState } from 'react';
import { FileEdit, ClipboardList } from 'lucide-react';
import { GENERAL_CATEGORIES, SUB_CATEGORIES } from '../../../../../lib/constants';
import ReportFormShell, { FormSection } from '../../../../../components/reports/ReportFormShell';
import { useReportSubmission } from '../../../../../hooks/useReportSubmission';

const Required = () => <span className="text-bfp-red">*</span>;

export default function MinimalDamageFireIncidentReportForm() {
  const report = useReportSubmission();

  const [formData, setFormData] = useState({
    reportDate: new Date().toISOString().split('T')[0],
    dateOfIncident: new Date().toISOString().split('T')[0],
    timeOfIncident: '00:00',
    generalCategory: '',
    subCategory: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'generalCategory') {
      setFormData((prev) => ({ ...prev, generalCategory: value, subCategory: '' }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.generalCategory) { report.fail('Please select a fire category.'); return; }
    if (!formData.subCategory) { report.fail('Please select a sub-category.'); return; }
    if (!report.checkFiles()) return;

    await report.submit({
      fields: {
        reportType: 'MDFIR',
        reportDate: formData.reportDate,
        category: formData.generalCategory,
        content: JSON.stringify({
          reportName: 'Minimal Damage Fire Incident Report',
          dateOfIncident: formData.dateOfIncident,
          timeOfIncident: formData.timeOfIncident,
          generalCategory: formData.generalCategory,
          subCategory: formData.subCategory,
        }),
      },
      successMessage: 'MDFIR submitted successfully.',
      failureMessage: 'Failed to submit MDFIR.',
    });
  };

  return (
    <ReportFormShell
      report={report}
      icon={FileEdit}
      title="MDFIR"
      description="Minimal Damage Fire Incident Report for documented low-damage fire incidents."
      submitLabel="Submit MDFIR"
      onSubmit={handleSubmit}
      withEms={false}
      withSupportingDocs={false}
    >
      <FormSection icon={ClipboardList} title="Incident Details">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="form-label" htmlFor="mdfir-report-date">Report Date <Required /></label>
            <input id="mdfir-report-date" type="date" name="reportDate" value={formData.reportDate} onChange={handleChange} className="form-input" required />
          </div>
          <div>
            <label className="form-label" htmlFor="mdfir-category">General Category <Required /></label>
            <select id="mdfir-category" name="generalCategory" value={formData.generalCategory} onChange={handleChange} className="form-input" required>
              <option value="" className="text-gray-400">— Select —</option>
              {Object.keys(GENERAL_CATEGORIES).map((key) => (
                <option key={key} value={key}>{key.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          {formData.generalCategory && (
            <div>
              <label className="form-label" htmlFor="mdfir-subcategory">Sub-Category <Required /></label>
              <select id="mdfir-subcategory" name="subCategory" value={formData.subCategory} onChange={handleChange} className="form-input" required>
                <option value="" className="text-gray-400">— Select —</option>
                {(SUB_CATEGORIES[formData.generalCategory] || []).map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </FormSection>
    </ReportFormShell>
  );
}
