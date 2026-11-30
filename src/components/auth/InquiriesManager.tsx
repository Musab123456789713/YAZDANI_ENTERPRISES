import { useCallback, useEffect, useState } from 'react';
import Icon from '@/components/ui/Icon';
import {
  deleteAdminInquiry,
  getAdminInquiries,
  updateAdminInquiry,
  type Inquiry,
  type InquiryStatus,
} from '@/lib/inquiries';

type Feedback = { tone: 'success' | 'error'; message: string };
type StatusFilter = 'All' | InquiryStatus;

const STATUS_FILTERS: StatusFilter[] = ['All', 'New', 'Contacted', 'Closed'];
const STATUS_OPTIONS: InquiryStatus[] = ['New', 'Contacted', 'Visit Scheduled', 'Closed'];
const STATUS_CLASSES: Record<InquiryStatus, string> = {
  New: 'border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#F3D06B]',
  Contacted: 'border-[#7FA97A]/35 bg-[#7FA97A]/10 text-[#A8D6A1]',
  'Visit Scheduled': 'border-[#C9B98F]/30 bg-[#C9B98F]/10 text-[#D8C8A0]',
  Closed: 'border-white/10 bg-white/5 text-[#8E846F]',
};

function formatDateTime(value: string): string {
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function whatsappReplyLink(inquiry: Inquiry): string {
  const digits = inquiry.phone.replace(/\D/g, '');
  if (!digits) return '';
  const number = digits.startsWith('92')
    ? digits
    : digits.startsWith('0')
      ? `92${digits.slice(1)}`
      : digits.length === 10 && digits.startsWith('3')
        ? `92${digits}`
        : digits;
  const subject = inquiry.property_title || inquiry.society_name;
  const message = `Assalam-o-Alaikum ${inquiry.full_name}, thank you for your inquiry with Yazdani Enterprises${
    subject ? ` about ${subject}` : ''
  }. How can we assist you?`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export default function InquiriesManager() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busyIds, setBusyIds] = useState<number[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [search, setSearch] = useState('');
  const [notesOpenId, setNotesOpenId] = useState<number | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setInquiries(await getAdminInquiries());
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'Unable to load inquiries.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function withBusy(inquiryId: number, action: () => Promise<void>) {
    if (busyIds.includes(inquiryId)) return;
    setBusyIds((current) => [...current, inquiryId]);
    setFeedback(null);

    try {
      await action();
    } catch (caught) {
      setFeedback({
        tone: 'error',
        message: caught instanceof Error ? caught.message : 'Unable to update this inquiry.',
      });
    } finally {
      setBusyIds((current) => current.filter((id) => id !== inquiryId));
    }
  }

  async function handleStatusChange(inquiry: Inquiry, status: InquiryStatus) {
    if (status === inquiry.status) return;
    await withBusy(inquiry.id, async () => {
      const updated = await updateAdminInquiry(inquiry.id, { status });
      setInquiries((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback({ tone: 'success', message: `${updated.full_name} marked ${updated.status}.` });
    });
  }

  function openNotes(inquiry: Inquiry) {
    setNotesOpenId(inquiry.id);
    setNotesDraft(inquiry.admin_notes);
  }

  function closeNotes() {
    setNotesOpenId(null);
    setNotesDraft('');
  }

  async function handleSaveNotes(inquiry: Inquiry) {
    if (savingNotes) return;
    setSavingNotes(true);
    await withBusy(inquiry.id, async () => {
      const updated = await updateAdminInquiry(inquiry.id, { admin_notes: notesDraft });
      setInquiries((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback({ tone: 'success', message: `Internal notes saved for ${updated.full_name}.` });
      closeNotes();
    });
    setSavingNotes(false);
  }

  async function handleDelete(inquiry: Inquiry) {
    if (!window.confirm(`Delete the inquiry from ${inquiry.full_name}? This cannot be undone.`)) return;
    await withBusy(inquiry.id, async () => {
      await deleteAdminInquiry(inquiry.id);
      setInquiries((current) => current.filter((item) => item.id !== inquiry.id));
      if (notesOpenId === inquiry.id) closeNotes();
      setFeedback({ tone: 'success', message: `${inquiry.full_name}'s inquiry was removed.` });
    });
  }

  const needle = search.trim().toLowerCase();
  const visibleInquiries = inquiries.filter((inquiry) => {
    if (statusFilter !== 'All' && inquiry.status !== statusFilter) return false;
    if (!needle) return true;
    return [
      inquiry.full_name,
      inquiry.email,
      inquiry.phone,
      inquiry.message,
      inquiry.property_title,
      inquiry.society_name,
      inquiry.admin_notes,
    ]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });

  return (
    <section className="mt-6 rounded border border-[#D4AF37]/25 bg-[#141414] p-5 shadow-[0_20px_70px_rgba(0,0,0,0.45)] sm:p-6 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="font-label-kicker text-[10px] tracking-[0.2em] text-[#E5C158]">
            BUYER RELATIONS
          </span>
          <h2 className="mt-1 font-headline-sm text-[22px] font-semibold text-[#F5F1E8]">Inquiries Management</h2>
          <p className="mt-1 font-body-sm text-[13px] leading-relaxed text-[#B9B0A0]">
            Track buyer requests, WhatsApp follow-ups, and site visits from one desk.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadInquiries()}
          className="flex h-9 items-center gap-1.5 rounded border border-[#D4AF37]/30 px-3 font-label-md text-[12px] uppercase tracking-[0.06em] text-[#E5C158] transition-colors hover:bg-[#D4AF37]/10"
        >
          <Icon name="refresh" className="text-[17px]" />
          Refresh
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filter inquiries by status" className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((filter) => {
            const isActive = statusFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                aria-pressed={isActive}
                onClick={() => setStatusFilter(filter)}
                className={`h-8 rounded-sm border px-3 font-label-md text-[11px] uppercase tracking-[0.06em] transition-colors ${
                  isActive
                    ? 'border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#F3D06B]'
                    : 'border-white/10 text-[#9A9285] hover:border-[#D4AF37]/30 hover:text-[#E5C158]'
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>

        <label className="relative flex items-center sm:w-64">
          <span className="sr-only">Search inquiries</span>
          <Icon name="search" className="absolute left-2.5 text-[17px] text-[#7E7668]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, phone, property…"
            className="h-9 w-full rounded border border-[#D4AF37]/20 bg-[#0B0B0B] pl-8 pr-3 font-body-sm text-[12px] text-[#F5F1E8] outline-none transition-colors placeholder:text-[#6E675C] focus:border-[#D4AF37]/60"
          />
        </label>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`mt-4 flex items-center gap-2 rounded border px-3 py-2.5 font-body-sm text-[13px] ${
            feedback.tone === 'success'
              ? 'border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#E5C158]'
              : 'border-[#FF8A80]/30 bg-[#FF8A80]/10 text-[#FFB4AB]'
          }`}
        >
          <Icon name={feedback.tone === 'success' ? 'check_circle' : 'error_outline'} className="text-[18px]" />
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {loadError ? (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded border border-[#FF8A80]/30 bg-[#FF8A80]/10 px-3 py-2.5 font-body-sm text-[13px] text-[#FFB4AB]"
        >
          <Icon name="error_outline" className="text-[18px]" />
          <span>{loadError}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-5 flex items-center gap-2 font-body-sm text-[13px] text-[#B9B0A0]">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#D4AF37]/25 border-t-[#E5C158]" />
          Loading inquiries…
        </div>
      ) : visibleInquiries.length === 0 ? (
        <p className="mt-5 font-body-sm text-[13px] text-[#B9B0A0]">
          {inquiries.length === 0
            ? 'No inquiries yet. New buyer requests will appear here as they arrive.'
            : 'No inquiries match this view. Clear the filter or search to see all inquiries.'}
        </p>
      ) : (
        <div className="mt-5 flex max-h-[58vh] flex-col gap-3 overflow-y-auto pr-2 pb-2 lg:min-h-0 lg:max-h-none lg:flex-1">
          {visibleInquiries.map((inquiry) => {
            const isBusy = busyIds.includes(inquiry.id);
            const replyLink = whatsappReplyLink(inquiry);
            const notesOpen = notesOpenId === inquiry.id;

            return (
              <article
                key={inquiry.id}
                className="rounded border border-[#D4AF37]/15 bg-[#0B0B0B] p-4"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-title-md text-[15px] font-semibold text-[#F5F1E8]">
                        {inquiry.full_name}
                      </span>
                      <span
                        className={`rounded-sm border px-2 py-0.5 font-label-kicker text-[9px] uppercase tracking-[0.12em] ${STATUS_CLASSES[inquiry.status]}`}
                      >
                        {inquiry.status}
                      </span>
                      <span className="font-body-sm text-[11px] text-[#7E7668]">
                        {formatDateTime(inquiry.created_at)}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-body-sm text-[12px] text-[#B9B0A0]">
                      {inquiry.phone ? (
                        <a href={`tel:${inquiry.phone}`} className="flex items-center gap-1 transition-colors hover:text-[#E5C158]">
                          <Icon name="call" className="text-[15px]" />
                          {inquiry.phone}
                        </a>
                      ) : null}
                      {inquiry.email ? (
                        <a
                          href={`mailto:${inquiry.email}`}
                          className="flex min-w-0 items-center gap-1 transition-colors hover:text-[#E5C158]"
                        >
                          <Icon name="mail" className="text-[15px]" />
                          <span className="truncate">{inquiry.email}</span>
                        </a>
                      ) : null}
                    </div>

                    {inquiry.property_title || inquiry.society_name ? (
                      <p className="mt-1 flex items-center gap-1 font-body-sm text-[12px] text-[#C9B98F]">
                        <Icon name="domain" className="text-[15px] text-[#E5C158]" />
                        {inquiry.property_title || inquiry.society_name}
                        {inquiry.property_title && inquiry.society_name ? ` • ${inquiry.society_name}` : ''}
                      </p>
                    ) : null}

                    <p className="mt-2 whitespace-pre-line font-body-sm text-[12px] leading-relaxed text-[#C9B98F]">
                      {inquiry.message || 'No message provided.'}
                    </p>

                    {inquiry.admin_notes && !notesOpen ? (
                      <p className="mt-2 rounded-sm border border-white/10 bg-[#121214] px-2.5 py-2 font-body-sm text-[11px] leading-relaxed text-[#9A9285]">
                        <span className="text-[#E5C158]">Internal notes:</span> {inquiry.admin_notes}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:max-w-[190px] lg:justify-end">
                    <label className="flex items-center gap-1">
                      <span className="sr-only">Inquiry status</span>
                      <select
                        value={inquiry.status}
                        disabled={isBusy}
                        onChange={(event) => void handleStatusChange(inquiry, event.target.value as InquiryStatus)}
                        className="h-9 rounded border border-[#D4AF37]/25 bg-[#0B0B0B] px-2 font-body-sm text-[12px] text-[#F5F1E8] outline-none transition-colors focus:border-[#D4AF37]/60 disabled:opacity-50"
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </label>

                    {replyLink ? (
                      <a
                        href={replyLink}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-9 items-center gap-1.5 rounded border border-[#D4AF37]/30 px-3 font-label-md text-[11px] uppercase tracking-[0.06em] text-[#E5C158] transition-colors hover:bg-[#D4AF37]/10"
                      >
                        <Icon name="chat" className="text-[16px]" />
                        WhatsApp
                      </a>
                    ) : null}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => (notesOpen ? closeNotes() : openNotes(inquiry))}
                      className="flex h-9 items-center gap-1.5 rounded border border-white/10 px-3 font-label-md text-[11px] uppercase tracking-[0.06em] text-[#C9B98F] transition-colors hover:border-[#D4AF37]/35 hover:text-[#E5C158] disabled:opacity-50"
                    >
                      <Icon name="edit_note" className="text-[16px]" />
                      {notesOpen ? 'Close Notes' : 'Notes'}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(inquiry)}
                      className="flex h-9 items-center gap-1.5 rounded border border-[#FF8A80]/30 px-3 font-label-md text-[11px] uppercase tracking-[0.06em] text-[#FFB4AB] transition-colors hover:bg-[#FF8A80]/10 disabled:opacity-50"
                    >
                      <Icon name="delete" className="text-[16px]" />
                      Delete
                    </button>
                  </div>
                </div>

                {notesOpen ? (
                  <div className="mt-3 rounded border border-[#D4AF37]/20 bg-[#121214] p-3">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label-kicker text-[10px] uppercase tracking-[0.14em] text-[#B9B0A0]">
                        Internal Notes
                      </span>
                      <textarea
                        rows={3}
                        value={notesDraft}
                        onChange={(event) => setNotesDraft(event.target.value)}
                        placeholder="Log follow-up calls, visit timing, and next steps…"
                        className="w-full resize-y rounded border border-[#D4AF37]/20 bg-[#0B0B0B] px-3 py-2 font-body-sm text-[13px] leading-relaxed text-[#F5F1E8] outline-none transition-colors placeholder:text-[#6E675C] focus:border-[#D4AF37]/60"
                      />
                    </label>
                    <div className="mt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={closeNotes}
                        className="h-9 rounded border border-white/10 px-3 font-label-md text-[11px] uppercase tracking-[0.06em] text-[#B9B0A0] transition-colors hover:text-[#F5F1E8]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={savingNotes || isBusy}
                        onClick={() => void handleSaveNotes(inquiry)}
                        className="flex h-9 items-center gap-1.5 rounded border border-[#E5C158]/40 bg-[#D4AF37] px-3 font-label-md text-[11px] font-bold uppercase tracking-[0.06em] text-[#0B0B0C] transition-colors hover:bg-[#C9A32E] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Icon name="save" className="text-[16px]" />
                        {savingNotes ? 'Saving…' : 'Save Notes'}
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
