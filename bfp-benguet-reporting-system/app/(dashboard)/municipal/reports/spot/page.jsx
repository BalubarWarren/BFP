'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, ClipboardList } from 'lucide-react';
import { GENERAL_CATEGORIES, SUB_CATEGORIES } from '../../../../../lib/constants';
import ReportFormShell, { FormSection } from '../../../../../components/reports/ReportFormShell';
import FieldIcon from '../../../../../components/reports/FieldIcon';
import { useReportSubmission } from '../../../../../hooks/useReportSubmission';
import { getBarangays } from '../../../../../lib/barangays';
import { getSubmissionDeadline } from '../../../../../lib/report-timeliness';

const Required = () => <span className="text-bfp-red">*</span>;
const today = () => new Date().toISOString().split('T')[0];

export default function SpotInvestigationForm() {
  const report = useReportSubmission();
  const { user } = report;
  // The investigator's municipality's barangays, for the Barangay dropdown. Empty until loaded
  // (or if the municipality isn't on the list), in which case the field falls back to free text.
  const [barangayOptions, setBarangayOptions] = useState([]);

  useEffect(() => {
    if (!user?.municipalityId) return;
    let cancelled = false;
    axios
      .get('/api/municipalities', { headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` } })
      .then((res) => {
        const own = (res.data.municipalities || []).find((m) => m.id === user.municipalityId);
        if (!cancelled) setBarangayOptions(getBarangays(own?.name));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.municipalityId]);

  const [formData, setFormData] = useState({
    reportDate: today(),
    dateOfIncident: today(),
    timeOfIncident: '',
    category: '',
    subCategory: '',
    barangay: '',
    address: '',
    casualtiesInjured: '0',
    casualtiesFatalities: '0',
    rescueOperations: '0',
    description: '',
  });

  // The Spot report is due within 24 hours of the fire (lib/report-timeliness.js); past that, an
  // explanation for the late submission is required.
  const deadline = getSubmissionDeadline('SPOT_INVESTIGATION', {
    incident: { dateOfIncident: formData.dateOfIncident, timeOfIncident: formData.timeOfIncident || '00:00' },
  });
  const isLate = !!(formData.timeOfIncident && deadline && new Date() > deadline);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'category') {
      setFormData((prev) => ({ ...prev, category: value, subCategory: '' }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.category) { report.fail('Please select a fire category.'); return; }
    if (!formData.subCategory) { report.fail('Please select a sub-category.'); return; }
    if (!formData.barangay.trim()) { report.fail('Please enter the barangay where the fire happened.'); return; }
    if (!formData.timeOfIncident) { report.fail('Please enter the time of the fire.'); return; }
    if (![formData.casualtiesInjured, formData.casualtiesFatalities].every((count) => Number.isInteger(Number(count)))) {
      report.fail('Casualty counts must be whole numbers', { scroll: true });
      return;
    }
    if (!report.checkFiles({ isLate })) return;

    await report.submit({
      fields: {
        reportType: 'SPOT_INVESTIGATION',
        reportDate: formData.reportDate,
        category: formData.category,
        subCategory: formData.subCategory,
        content: JSON.stringify({
          dateOfIncident: formData.dateOfIncident,
          timeOfIncident: formData.timeOfIncident,
          description: formData.description,
          barangay: formData.barangay.trim(),
          address: formData.address.trim(),
          casualtiesInjured: Number(formData.casualtiesInjured) || 0,
          casualtiesFatalities: Number(formData.casualtiesFatalities) || 0,
          rescueOperations: Number(formData.rescueOperations) || 0,
        }),
      },
      isLate,
      successMessage: 'Spot Investigation Report submitted successfully.',
    });
  };

  const countField = (name, label, step, required) => (
    <div>
      <label className="form-label" htmlFor={`spot-${name}`}>{label} {required && <Required />}</label>
      <input id={`spot-${name}`} type="number" name={name} value={formData[name]} onChange={handleChange} className="form-input" min="0" max="9999" step={step} inputMode="numeric" placeholder="0" required={required} />
    </div>
  );

  return (
    <ReportFormShell
      report={report}
      icon={Search}
      title="Spot Investigation Report"
      description="On-site preliminary investigation of a fire incident."
      submitLabel="Submit Spot Investigation Report"
      onSubmit={handleSubmit}
      recipientWithIcon
      isLate={isLate}
      deadline={deadline}
      lateFieldFirst={false}
    >
      <FormSection icon={ClipboardList} title="Incident Details">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="form-label" htmlFor="spot-report-date">Report Date</label>
            <div className="form-field-icon-wrap">
              <FieldIcon src="/icons/calendar.svg" />
              <input id="spot-report-date" type="date" name="reportDate" value={formData.reportDate} onChange={handleChange} className="form-input-icon" required />
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="spot-fire-date">Date of Fire <Required /></label>
            <div className="form-field-icon-wrap">
              <FieldIcon src="/icons/calendar.svg" />
              <input id="spot-fire-date" type="date" name="dateOfIncident" value={formData.dateOfIncident} onChange={handleChange} className="form-input-icon" max={today()} required />
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="spot-fire-time">Time of Fire <Required /></label>
            <input id="spot-fire-time" type="time" name="timeOfIncident" value={formData.timeOfIncident} onChange={handleChange} className="form-input" required />
          </div>
          <div>
            <label className="form-label" htmlFor="spot-category">Category</label>
            <div className="form-field-icon-wrap">
              <FieldIcon src="/icons/category.svg" />
              <select id="spot-category" name="category" value={formData.category} onChange={handleChange} className="form-select-icon" required>
                <option value="" className="text-gray-400">— Select —</option>
                {Object.keys(GENERAL_CATEGORIES).map((k) => (
                  <option key={k} value={k}>{k.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          </div>
          {formData.category && (
            <div>
              <label className="form-label" htmlFor="spot-subcategory">Sub-Category</label>
              <div className="form-field-icon-wrap">
                <FieldIcon src="/icons/subcategory.svg" />
                <select id="spot-subcategory" name="subCategory" value={formData.subCategory} onChange={handleChange} className="form-select-icon" required>
                  <option value="" className="text-gray-400">— Select —</option>
                  {(SUB_CATEGORIES[formData.category] || []).map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="form-label" htmlFor="spot-barangay">Barangay <Required /></label>
            <div className="form-field-icon-wrap">
              <FieldIcon src="/icons/location.svg" />
              {barangayOptions.length ? (
                <select id="spot-barangay" name="barangay" value={formData.barangay} onChange={handleChange} className="form-select-icon" required>
                  <option value="" className="text-gray-400">— Select barangay —</option>
                  {barangayOptions.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              ) : (
                <input id="spot-barangay" type="text" name="barangay" value={formData.barangay} onChange={handleChange} className="form-input-icon" placeholder="e.g. Poblacion" maxLength={100} required />
              )}
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="spot-address">Exact Location</label>
            <div className="form-field-icon-wrap">
              <FieldIcon src="/icons/location.svg" />
              <input id="spot-address" type="text" name="address" value={formData.address} onChange={handleChange} className="form-input-icon" placeholder="Street, sitio or landmark" maxLength={200} />
            </div>
          </div>
        </div>
        <p className="mt-1 text-xs text-gray-500">The place of the fire becomes the report&apos;s title, shared by its Progress and Final reports.</p>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {countField('casualtiesInjured', 'Casualties: Injured', 'any', true)}
          {countField('casualtiesFatalities', 'Casualties: Fatalities', 'any', true)}
          {countField('rescueOperations', 'Rescue Operations', '1', false)}
        </div>
        <div className="mt-4">
          <label className="form-label" htmlFor="spot-description">Description of Incident</label>
          <div className="form-field-icon-wrap">
            <FieldIcon src="/icons/description.svg" />
            <textarea id="spot-description" name="description" value={formData.description} onChange={handleChange} rows={3} className="form-textarea-icon" placeholder="Brief description of what happened..." />
          </div>
        </div>
      </FormSection>
    </ReportFormShell>
  );
}
