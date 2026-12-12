'use client';

import { useState } from 'react';
import SectionMenu from './SectionMenu';

// ── Benguet SVG Fire Rate Map ─────────────────────────────────────────────────
// Outlines are the official NAMRIA / PSA municipal boundaries (geoBoundaries PHL ADM3, CC BY 3.0
// IGO), projected into this SVG once — neighbouring municipalities share exact border points, so
// there are no gaps or overlaps. lx/ly is the label spot (the point farthest from the edges).
const BENGUET_MUNICIPALITIES = [
  { code: 'ATOK',     name: 'Atok',        lx: 140, ly: 236, points: '187.6,182.2 183,181.6 176.3,182.2 173.2,183.3 160.2,182.5 159.6,183.3 158.7,183 158,185.8 159.3,186.3 158.7,187.8 160,188.4 160.9,190.5 158.8,192.9 157.2,193.4 156.7,196.3 157.2,198.3 154.8,199.8 154.3,201.4 152.8,201.8 151.3,200.5 149.1,202.6 149.4,201.4 143.5,200.6 136.2,200.9 132,208.4 128.7,211.3 127.1,211.7 126.7,212.9 124.1,213.8 113.7,223.3 113.2,244.3 114.5,251.3 116.7,262.9 118.7,266.2 120.5,267.2 121.9,269.2 121.9,270.4 123.5,270.4 126.1,273.4 127,273.4 131.4,280.3 140.6,276 143.5,271.6 147.2,268.2 157.4,261.2 161,252.8 166.1,245.7 168.1,244.8 171.1,241.4 177.2,223.2 179,221.3 181.5,216 182.7,209.9 186.4,208.4 184.8,201.7 187.4,195.1 186.4,189.1 187.7,184.5' },
  { code: 'BAKUN',    name: 'Bakun',       lx: 132, ly: 92, points: '83.5,96.7 83,105.7 84.5,129.5 84.5,131.3 83.6,132.4 84.7,134.3 85.4,145.2 90.3,150.1 100.1,152.3 104.9,152.1 111.9,150.1 117.4,147.4 125.5,141.5 128.3,138 132,125.5 133.7,124.2 138.2,126.5 157.4,155.9 160.4,157.5 166.3,163.2 177.1,164.1 177.3,162.2 179.4,161.2 179.7,160.1 180.6,160.3 181.2,159.2 184.7,158.8 185.7,157.5 187.6,156.9 188.1,155 189.9,155.6 192.6,155.1 193,153.8 194.9,153.1 195.2,149.9 194.2,149.3 193.9,147.1 195.2,145.1 195,142.4 195.7,140.9 195.2,140.2 197.1,140.7 197.7,139.9 197.2,139.1 197.9,138.7 197.4,137.9 197.9,137.6 197,137.1 198.3,135.4 197.7,134.7 196.5,135.4 196.8,134.5 186.6,129.3 177.8,115.9 178.4,114.7 177.8,110.5 176.1,108.4 174.2,107.5 172.8,108.2 172.5,107 171.3,107.8 170.6,106.3 168.7,106.5 167.4,105.5 166.5,102.4 167.3,101.5 166.7,100.7 167.7,100.3 166.5,99.7 165.4,100.8 162.2,76.1 161.1,77 159.7,74.2 160.9,73.2 159.3,71.3 160.6,70.5 160.6,69.5 158,69.7 158.4,66 160.1,65.2 159.2,64.7 159.5,63.2 161.3,63.4 162.7,62.2 162.2,60.9 160.2,61 157.8,59.9 159.3,59.3 158.7,58.3 159.7,55.7 161.3,55.7 160.4,54.4 151.9,54.3 126.9,55.9 122,57.5 120.5,61.6 113.8,63.8 103.5,74.4 97.5,85.7 96,94.9' },
  { code: 'BOKOD',    name: 'Bokod',       lx: 195, ly: 288, points: '131.4,280.3 133.1,282.5 139.7,283.7 143,286.7 142.4,287.7 140.6,287.6 138.8,289.2 141,294.7 146.7,291.9 149.4,292.7 150,292.2 149.9,293.3 151.6,292.8 150.7,294 151.7,294.1 153.8,298 152.1,312.4 145.7,320.8 161.3,321.9 172.2,323.7 188.3,353.1 192.7,370.3 194.7,385.1 201.5,385.8 203,380.6 206.7,377.6 209.4,377 218.4,377.1 226.1,358.7 227.9,347.1 231.7,342 235.3,321.8 241.2,313.9 237.9,276.3 242.6,247.6 222.2,249 197.6,245 192.8,242.2 171.1,241.4 168.1,244.8 166.1,245.7 161,252.8 157.4,261.2 147.2,268.2 143.5,271.6 140.6,276' },
  { code: 'BUGUIAS',  name: 'Buguias',     lx: 219, ly: 157, points: '187.6,182.2 193.8,183.4 215.7,182.8 228.4,180.1 243.7,174.7 243.4,147.2 245.9,129.4 242.7,108.5 243,105.2 239.5,101.7 233.5,101.8 231.1,100.6 224.2,93.9 220.1,94.9 219.1,95.8 219.7,97 218.2,97.4 214.4,102.5 213.2,102 211.9,103.3 210.1,108.7 204,116.4 203.2,119.6 201.8,120.6 200.3,124.8 200.7,125.2 199.9,125.7 200.5,125.9 199.9,128.3 199,127.4 197.3,132.9 196.4,133.2 196.8,134.5 196.5,135.4 197.7,134.7 198.3,135.4 197,137.1 197.9,137.6 197.4,137.9 197.9,138.7 197.2,139.1 197.7,139.9 197.1,140.7 195.2,140.2 195.7,140.9 195,142.4 195.2,145.1 193.9,147.1 194.2,149.3 195.2,149.9 194.9,153.1 193,153.8 192.6,155.1 189.9,155.6 188.1,155 187.6,156.9 185.7,157.5 184.7,158.8 181.2,159.2 180.6,160.3 179.7,160.1 179.4,161.2 177.3,162.2 177.1,164.1 166.3,163.2 170.5,174.5 170.1,175.1 172,177 172,180.2 173.4,181.3 173.2,183.3 176.3,182.2 183,181.6' },
  { code: 'ITOGON',   name: 'Itogon',      lx: 155, ly: 383, points: '105.6,353.5 108.2,356.3 107.1,358.7 107.3,363.3 111.5,370 115.1,372.2 116.3,381.7 115,384.8 111.4,387.8 112,394.2 114.5,397.3 115.1,399.9 113.2,408.4 110.5,409.4 110,410.6 109.4,413.6 110.4,416.7 109.3,419.3 109.3,429.2 104,443 106.4,444 106,445.8 107.7,447.4 106.7,449.6 107.6,450.6 133.4,450.6 141.6,446.8 151.6,445.8 178.6,443 187.6,411.6 194.7,385.1 192.7,370.3 188.3,353.1 172.2,323.7 161.3,321.9 145.7,320.8 152.1,312.4 153.8,298 151.7,294.1 150.7,294 151.6,292.8 149.9,293.3 150,292.2 149.4,292.7 146.7,291.9 141,294.7 122.4,303.7 121.2,303.3 121.5,302 113.4,310.4 113.8,313 114.4,313.1 112.6,317.8 106.1,318 108,335.2 109.5,341 108.5,353.7' },
  { code: 'KABAYAN',  name: 'Kabayan',     lx: 219, ly: 215, points: '171.1,241.4 192.8,242.2 197.6,245 222.2,249 242.6,247.6 249,227.6 262,225 254.5,208.8 243.7,174.7 228.4,180.1 215.7,182.8 193.8,183.4 187.6,182.2 187.7,184.5 186.4,189.1 187.4,195.1 184.8,201.7 186.4,208.4 182.7,209.9 181.5,216 179,221.3 177.2,223.2' },
  { code: 'KAPANGAN', name: 'Kapangan',    lx: 84, ly: 225, points: '132,208.4 127.8,204.9 125.6,201.4 107.9,191.5 81.5,174.9 77.5,186.4 75.9,185.7 72.6,187.2 60.2,204.4 48.1,227.9 45,240.4 47.1,240.7 47.7,242.1 45.7,245.5 47.3,247.8 45.3,252 74.6,253.6 84.4,255.7 100.1,255.2 114.5,251.3 113.2,244.3 113.7,223.3 124.1,213.8 126.7,212.9 127.1,211.7 128.7,211.3' },
  { code: 'KIBUNGAN', name: 'Kibungan',    lx: 132, ly: 172, points: '173.2,183.3 173.4,181.3 172,180.2 172,177 170.1,175.1 170.5,174.5 166.3,163.2 160.4,157.5 157.4,155.9 138.2,126.5 133.7,124.2 132,125.5 128.3,138 125.5,141.5 117.4,147.4 111.9,150.1 104.9,152.1 100.1,152.3 90.3,150.1 81.5,174.9 107.9,191.5 125.6,201.4 127.8,204.9 132,208.4 136.2,200.9 143.5,200.6 149.4,201.4 149.1,202.6 151.3,200.5 152.8,201.8 154.3,201.4 154.8,199.8 157.2,198.3 156.7,196.3 157.2,193.4 158.8,192.9 160.9,190.5 160,188.4 158.7,187.8 159.3,186.3 158,185.8 158.7,183 159.6,183.3 160.2,182.5' },
  { code: 'LT',       name: 'La Trinidad', lx: 84, ly: 298, points: '106.1,318 112.6,317.8 114.4,313.1 113.8,313 113.4,310.4 121.5,302 118.4,301 118,298.9 117,299 116.5,297.8 106.4,295.3 101.2,284.8 92,280.7 90.1,281 89,280.1 84.7,278.9 81.9,276.8 79.1,271.9 78,272.3 77,274.1 75.1,274.9 70.2,273.7 66.2,298.4 64.2,302.6 62.7,308.8 61.4,313.6 62.3,314.8 78.9,315.1 82.2,316 88.2,315.8 89.9,316.6 92.1,316.4 92.1,317.3 94.9,316.3 98.3,318' },
  { code: 'MANKAYAN', name: 'Mankayan',    lx: 191, ly: 88, points: '196.8,134.5 196.4,133.2 197.3,132.9 199,127.4 199.9,128.3 200.5,125.9 199.9,125.7 200.7,125.2 200.3,124.8 201.8,120.6 203.2,119.6 204,116.4 210.1,108.7 211.9,103.3 213.2,102 214.4,102.5 218.2,97.4 219.7,97 219.1,95.8 220.1,94.9 224.2,93.9 224,87.3 221.7,85.3 222.9,83.6 221.9,81.9 221.2,76.3 220.7,65.6 221.2,63.5 220.1,61.9 216.2,58.8 205.8,61.5 200.8,64.4 195.3,63.1 192.7,62.2 187,50.8 179.4,50.9 173.3,48 167.4,48 167,49.6 163.9,52.8 162.8,53.7 161.6,53.1 160.4,54.4 161.3,55.7 159.7,55.7 158.7,58.3 159.3,59.3 157.8,59.9 160.2,61 162.2,60.9 162.7,62.2 161.3,63.4 159.5,63.2 159.2,64.7 160.1,65.2 158.4,66 158,69.7 160.6,69.5 160.6,70.5 159.3,71.3 160.9,73.2 159.7,74.2 161.1,77 162.2,76.1 165.4,100.8 166.5,99.7 167.7,100.3 166.7,100.7 167.3,101.5 166.5,102.4 167.4,105.5 168.7,106.5 170.6,106.3 171.3,107.8 172.5,107 172.8,108.2 174.2,107.5 176.1,108.4 177.8,110.5 178.4,114.7 177.8,115.9 186.6,129.3' },
  { code: 'SABLAN',   name: 'Sablan',      lx: 46, ly: 280, points: '24.4,305.6 39.4,306.9 44.8,308.2 59,309.2 59.4,308.6 62.7,308.8 64.2,302.6 66.2,298.4 70.2,273.7 75.1,274.9 77,274.1 78,272.3 78,270.5 73.4,259.8 74.6,253.6 45.3,252 32.6,257.1 27.5,263 27.9,266.9 22.7,274.7 21.8,277.8 23.8,286 24.1,290.3 24.8,294.1' },
  { code: 'TUBA',     name: 'Tuba',        lx: 77, ly: 386, points: '10,341 22.7,344.5 30.7,355.8 29.6,358.2 27.9,357.7 29.2,360.3 28.3,361.3 28.8,361.9 36,361.8 36.9,363.1 35.3,364.9 37.1,365.9 36.8,368.4 35,368.3 34.8,369.8 33.9,370.1 38.3,375.2 37.4,380.7 39.2,391.3 40.2,391.5 42.2,394.6 44.3,400.8 45.3,409.5 47.5,415.1 44.9,424.5 49.3,423.8 61,429.9 68.9,431.9 105.5,452.4 106.5,452.5 106.4,451.4 107.6,450.6 106.7,449.6 107.7,447.4 106,445.8 106.4,444 104,443 109.3,429.2 109.3,419.3 110.4,416.7 109.4,413.6 110,410.6 110.5,409.4 113.2,408.4 115.1,399.9 114.5,397.3 112,394.2 111.4,387.8 115,384.8 116.3,381.7 115.1,372.2 111.5,370 107.3,363.3 107.1,358.7 108.2,356.3 105.6,353.5 101.3,356.5 97,355.6 93.4,352.9 93.6,351.7 91.4,352.2 74.9,349.6 74.1,348.7 74.2,346.8 72,344.3 72.1,338.5 74,337.9 76.7,338.8 75.6,337.7 75.8,336.4 74.7,333.6 69.1,331.8 67.1,330.3 68.4,329.1 61.8,318.1 62.3,314.8 61.4,313.6 62.7,308.8 59.4,308.6 59,309.2 44.8,308.2 39.4,306.9 24.4,305.6 22.6,315.8 23.2,320 21.5,320.6 21.9,323.3 17.5,324.4 14.5,329.4 12.9,328.8 12.9,330.1 15.5,330.8 14.8,335.1 11.7,337.6 12.3,339.6 10.1,340.2' },
  { code: 'TUBLAY',   name: 'Tublay',      lx: 103, ly: 270, points: '114.5,251.3 100.1,255.2 84.4,255.7 74.6,253.6 73.4,259.8 78,270.5 78,272.3 79.1,271.9 81.9,276.8 84.7,278.9 89,280.1 90.1,281 92,280.7 101.2,284.8 106.4,295.3 116.5,297.8 117,299 118,298.9 118.4,301 121.5,302 121.2,303.3 122.4,303.7 141,294.7 138.8,289.2 140.6,287.6 142.4,287.7 143,286.7 139.7,283.7 133.1,282.5 131.4,280.3 127,273.4 126.1,273.4 123.5,270.4 121.9,270.4 121.9,269.2 120.5,267.2 118.7,266.2 116.7,262.9' },
];

// Baguio City — an independent city enclave surrounded by La Trinidad/Tuba/Itogon, not a Benguet
// municipality and not part of the fire incident data above; drawn only for geographic context.
const BAGUIO_SHAPE = { markerX: 92, markerY: 331, labelX: 92, labelY: 340, points: '62.3,314.8 61.8,318.1 68.4,329.1 67.1,330.3 69.1,331.8 74.7,333.6 75.8,336.4 75.6,337.7 76.7,338.8 74,337.9 72.1,338.5 72,344.3 74.2,346.8 74.1,348.7 74.9,349.6 91.4,352.2 93.6,351.7 93.4,352.9 97,355.6 101.3,356.5 105.6,353.5 108.5,353.7 109.5,341 108,335.2 106.1,318 98.3,318 94.9,316.3 92.1,317.3 92.1,316.4 89.9,316.6 88.2,315.8 82.2,316 78.9,315.1' };

// A municipality's rank by total incidents, where ties share a rank: totals 33, 15, 15, 14 rank
// #1, #2, #2, #4. (Rank by sorted position would rank tied municipalities by alphabetical order.)
export function rankByTotal(rows, row) {
  return rows.filter((other) => (other.total || 0) > (row.total || 0)).length + 1;
}

export default function BenguetFireMap({ monitoringBoard, periodLabel, onPrint, onExport, onSelect }) {
  const [hovered, setHovered] = useState(null);

  const dataMap = {};
  monitoringBoard.forEach((m) => { dataMap[m.code] = m.total || 0; });

  const values = Object.values(dataMap).filter((v) => v > 0);
  const maxVal = values.length ? Math.max(...values) : 0;

  const getColor = (code) => {
    const val = dataMap[code] || 0;
    if (maxVal === 0 || val === 0) return '#e5e7eb';
    const ratio = val / maxVal;
    // green (#16a34a) → yellow (#eab308) → red (#dc2626)
    let r, g, b;
    if (ratio <= 0.5) {
      const t = ratio * 2;
      r = Math.round(22  + (234 - 22)  * t);
      g = Math.round(163 + (179 - 163) * t);
      b = Math.round(74  + (8   - 74)  * t);
    } else {
      const t = (ratio - 0.5) * 2;
      r = Math.round(234 + (220 - 234) * t);
      g = Math.round(179 + (38  - 179) * t);
      b = Math.round(8   + (38  - 8)   * t);
    }
    return `rgb(${r},${g},${b})`;
  };

  const rankMap = {};
  monitoringBoard.forEach((m) => { rankMap[m.code] = rankByTotal(monitoringBoard, m); });

  const labelFont = "'Georgia', 'Times New Roman', serif";

  return (
    <div id="section-fire-map" className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6">
      <div className="flex justify-between items-start gap-3 mb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-gray-900">Municipality Fire Incident Rate Map</h2>
          <p className="text-sm text-gray-500">
            {periodLabel && <span className="font-semibold text-bfp-navy">{periodLabel} · </span>}
            Color shows relative fire incident rate — green (lowest) to red (highest). Click a municipality for details.
          </p>
        </div>
        {onPrint && <SectionMenu onPrint={onPrint} onExport={onExport} />}
      </div>
      <div className="flex flex-wrap gap-6">
        {/* SVG Map */}
        <div className="relative mx-auto flex-shrink-0 sm:mx-0" style={{ width: 230 }}>
          <svg viewBox="0 0 270 462" width="100%">
            <text x="135" y="20" textAnchor="middle" style={{ fontSize: 11, fontWeight: 700, fill: '#1a3c6e', letterSpacing: 1, fontFamily: labelFont }}>
              PROVINCE OF BENGUET
            </text>

            {/* Compass rose — tucked into the empty corner above/left of Bakun */}
            <g transform="translate(40, 32)" style={{ pointerEvents: 'none' }}>
              <polygon points="0,-12 4,0 0,12 -4,0" fill="#CC0000" />
              <polygon points="-12,0 0,-4 12,0 0,4" fill="#4b5563" />
              <text x="0" y="-15" textAnchor="middle" style={{ fontSize: 8, fontWeight: 800, fill: '#1a3c6e' }}>N</text>
              <text x="0" y="20" textAnchor="middle" style={{ fontSize: 8, fontWeight: 800, fill: '#1a3c6e' }}>S</text>
              <text x="-16" y="3" textAnchor="middle" style={{ fontSize: 8, fontWeight: 800, fill: '#1a3c6e' }}>W</text>
              <text x="16" y="3" textAnchor="middle" style={{ fontSize: 8, fontWeight: 800, fill: '#1a3c6e' }}>E</text>
            </g>

            {BENGUET_MUNICIPALITIES.map((mun) => {
              const val = dataMap[mun.code] || 0;
              const fill = getColor(mun.code);
              const isHov = hovered?.code === mun.code;
              const small = mun.code === 'LT' || mun.code === 'TUBLAY';
              return (
                <g key={mun.code} style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  aria-label={`View ${mun.name} incident information`}
                  onClick={() => onSelect?.(mun.code)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.(mun.code); } }}
                  onMouseEnter={() => setHovered(mun)}
                  onMouseLeave={() => setHovered(null)}>
                  <polygon points={mun.points} fill={fill}
                    stroke="white" strokeWidth={isHov ? 3 : 1.5}
                    style={{ filter: isHov ? 'brightness(1.12)' : 'none', transition: 'filter 0.15s' }} />
                  <text x={mun.lx} y={mun.ly} textAnchor="middle"
                    style={{ fontSize: small ? 5.5 : 7, fontWeight: 700, fontStyle: 'italic', fontFamily: labelFont, fill: val === 0 ? '#6b7280' : '#fff', pointerEvents: 'none', paintOrder: 'stroke', stroke: val === 0 ? 'none' : 'rgba(0,0,0,0.25)', strokeWidth: 3 }}>
                    {mun.code === 'LT' ? '★ La Trinidad' : mun.name}
                  </text>
                  {val > 0 && (
                    <text x={mun.lx} y={mun.ly + (small ? 7 : 9)} textAnchor="middle"
                      style={{ fontSize: small ? 6 : 8.5, fontWeight: 800, fill: '#fff', pointerEvents: 'none', paintOrder: 'stroke', stroke: 'rgba(0,0,0,0.25)', strokeWidth: 3 }}>
                      {val}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Baguio City — independent city enclave, not a Benguet municipality and not part of the
                fire incident data above; shown only for geographic context, like the reference map. */}
            <g style={{ pointerEvents: 'none' }}>
              <polygon points={BAGUIO_SHAPE.points} fill="#fef3c7" stroke="white" strokeWidth={1.5} />
              <rect x={BAGUIO_SHAPE.markerX - 2.5} y={BAGUIO_SHAPE.markerY - 2.5} width="5" height="5" fill="#dc2626" stroke="#7f1d1d" strokeWidth={0.6} />
              <text x={BAGUIO_SHAPE.labelX} y={BAGUIO_SHAPE.labelY} textAnchor="middle" style={{ fontSize: 4.5, fontWeight: 700, fontStyle: 'italic', fontFamily: labelFont, fill: '#6b7280' }}>
                Baguio
              </text>
            </g>
          </svg>
          {/* Hover tooltip */}
          {hovered && (
            <div className="absolute top-6 left-2 bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm pointer-events-none" style={{ minWidth: 130 }}>
              <p className="font-semibold tracking-tight text-gray-900">{hovered.name}</p>
              <p className="text-gray-600 mt-0.5">Incidents: <span className="font-bold text-bfp-red">{dataMap[hovered.code] || 0}</span></p>
              {maxVal > 0 && (dataMap[hovered.code] || 0) > 0 && (
                <p className="text-gray-600">Rank: <span className="font-bold">#{rankMap[hovered.code]}</span> of 13</p>
              )}
            </div>
          )}
        </div>

        {/* Legend + Rankings */}
        <div className="flex flex-col gap-5 flex-1 min-w-[160px]">
          {/* Color legend */}
          <div>
            <p className="text-xs font-bold uppercase text-gray-500 mb-2">Color Scale</p>
            <div className="space-y-1.5">
              {[
                { color: '#e5e7eb', label: 'No incidents' },
                { color: '#16a34a', label: 'Lowest' },
                { color: '#86efac', label: 'Low' },
                { color: '#eab308', label: 'Medium' },
                { color: '#f97316', label: 'High' },
                { color: '#dc2626', label: 'Highest' },
              ].map((t) => (
                <div key={t.label} className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded flex-shrink-0 border border-gray-200" style={{ background: t.color }} />
                  <span className="text-xs text-gray-600">{t.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Map markers legend */}
          <div>
            <p className="text-xs font-bold uppercase text-gray-500 mb-2">Map Markers</p>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-5 flex-shrink-0 text-center text-bfp-gold">&#9733;</span>
                <span className="text-xs text-gray-600">Provincial capital (La Trinidad)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 flex-shrink-0 flex items-center justify-center">
                  <span className="w-2.5 h-2.5 bg-bfp-red border border-red-900" />
                </span>
                <span className="text-xs text-gray-600">Highly urbanized city (Baguio, independent — no data)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
