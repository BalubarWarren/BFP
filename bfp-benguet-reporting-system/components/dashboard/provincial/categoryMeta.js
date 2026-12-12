import { Home, Building2, TreePine, Truck, LayoutGrid } from 'lucide-react';

// Colours, label and icon for each incident category on the provincial dashboard.
export const CATEGORY_TILE_META = {
  residential: { label: 'Residential', accent: 'text-blue-800', chip: 'bg-blue-50', solid: 'bg-blue-600', ring: 'ring-blue-100', bar: 'bg-blue-500', icon: Home },
  nonResidential: { label: 'Non-Residential', accent: 'text-red-800', chip: 'bg-red-50', solid: 'bg-red-600', ring: 'ring-red-100', bar: 'bg-red-500', icon: Building2 },
  nonStructural: { label: 'Non-Structural', accent: 'text-orange-800', chip: 'bg-orange-50', solid: 'bg-orange-600', ring: 'ring-orange-100', bar: 'bg-orange-500', icon: TreePine },
  transport: { label: 'Transport', accent: 'text-green-800', chip: 'bg-green-50', solid: 'bg-green-600', ring: 'ring-green-100', bar: 'bg-green-500', icon: Truck },
  total: { label: 'Total', accent: 'text-bfp-navy', chip: 'bg-bfp-navy/10', solid: 'bg-bfp-navy', ring: 'ring-bfp-navy/10', bar: 'bg-bfp-navy', icon: LayoutGrid },
};

// The four categories, in display order (Total is separate).
export const CATEGORY_FIELDS = ['residential', 'nonResidential', 'nonStructural', 'transport'];

export const FIELD_LABELS = { residential: 'Residential', nonResidential: 'Non-Residential', nonStructural: 'Non-Structural', transport: 'Transport' };
