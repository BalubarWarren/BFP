'use client';

import { MessageSquare } from 'lucide-react';
import PageHeader from '../common/PageHeader';
import TextBlastHistory from './TextBlastHistory';

// The received text blasts page for the Fire Marshal and the Chief IIS roles (routes listed in
// TEXT_BLAST_INBOX_PATHS, lib/text-blast.js).
export default function TextBlastInboxPage() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        icon={MessageSquare}
        eyebrow="Communication"
        title="Text Blasts"
        description="Quick text reports investigators sent you. Click View to read the full message."
      />
      <section className="bg-white rounded-lg shadow-md p-4 sm:p-6">
        <TextBlastHistory mode="received" />
      </section>
    </div>
  );
}
