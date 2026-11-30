import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Icon from '@/components/ui/Icon';
import { SocietyIcon } from '@/components/ui/SocietyIcon';
import { SOCIETY_ICON_CHOICES, normalizeSocietyIconName } from '@/lib/societyIcons';
import {
  createAdminSociety,
  deleteAdminSociety,
  getAdminSocieties,
  updateAdminSociety,
  type Society,
  type SocietyPayload,
} from '@/lib/societies';

type Feedback = { tone: 'success' | 'error'; message: string };

const ICON_CHOICES = SOCIETY_ICON_CHOICES;

const EMPTY_FORM: SocietyPayload = {
  name: '',
  subtitle: '',
  active_plots_label: '',
  icon_name: 'building',
  overview: '',
  highlights: [],
  price_range: '',
  development_status: 'Possession & Leasing Open',
  display_order: 0,
  is_active: 1,
};

const inputClass =
  'h-10 w-full rounded border border-[#D4AF37]/20 bg-[#0B0B0B] px-3 font-body-sm text-[13px] text-[#F5F1E8] outline-none transition-colors placeholder:text-[#6E675C] focus:border-[#D4AF37]/60';
const labelClass = 'font-label-kicker text-[10px] uppercase tracking-[0.14em] text-[#B9B0A0]';

function formFromSociety(society: Society): SocietyPayload {
  return {
    name: society.name,
    subtitle: society.subtitle,
    active_plots_label: society.active_plots_label,
    icon_name: normalizeSocietyIconName(society.icon_name),
    overview: society.overview,
    highlights: [...society.highlights],
    price_range: society.price_range,
    development_status: society.development_status,
    display_order: society.display_order,
    is_active: society.is_active === 1 ? 1 : 0,
  };
}

export default function SocietiesManager() {
  const [societies, setSocieties] = useState<Society[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busyIds, setBusyIds] = useState<number[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Society | null>(null);
  const [form, setForm] = useState<SocietyPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadSocieties = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setSocieties(await getAdminSocieties());
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'Unable to load societies.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSocieties();
  }, [loadSocieties]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!formOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFormOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [formOpen]);

  function updateForm<K extends keyof SocietyPayload>(key: K, value: SocietyPayload[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, highlights: [] });
    setFeedback(null);
    setFormOpen(true);
  }

  function openEdit(society: Society) {
    setEditing(society);
    setForm(formFromSociety(society));
    setFeedback(null);
    setFormOpen(true);
  }

  async function handleDelete(society: Society) {
    if (!window.confirm(`Delete ${society.name}? This cannot be undone.`)) return;
    if (busyIds.includes(society.id)) return;

    setBusyIds((current) => [...current, society.id]);
    setFeedback(null);
    try {
      await deleteAdminSociety(society.id);
      setSocieties((current) => current.filter((item) => item.id !== society.id));
      setFeedback({ tone: 'success', message: `${society.name} was removed.` });
    } catch (caught) {
      setFeedback({
        tone: 'error',
        message: caught instanceof Error ? caught.message : 'Unable to delete this society.',
      });
    } finally {
      setBusyIds((current) => current.filter((id) => id !== society.id));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const name = form.name.trim();
    const subtitle = form.subtitle.trim();
    const activePlotsLabel = form.active_plots_label.trim();
    if (!name || !subtitle || !activePlotsLabel) {
      setFeedback({ tone: 'error', message: 'Name, corridor, and active plots label are required.' });
      return;
    }

    const payload: SocietyPayload = {
      ...form,
      name,
      subtitle,
      active_plots_label: activePlotsLabel,
      icon_name: normalizeSocietyIconName(form.icon_name),
      overview: form.overview.trim(),
      price_range: form.price_range.trim(),
      development_status: form.development_status.trim() || 'Possession & Leasing Open',
      highlights: form.highlights.map((item) => item.trim()).filter(Boolean),
      display_order: Number.isFinite(form.display_order) ? Math.trunc(form.display_order) : 0,
    };

    setSaving(true);
    setFeedback(null);
    try {
      const saved = editing
        ? await updateAdminSociety(editing.id, payload)
        : await createAdminSociety(payload);

      setSocieties((current) => {
        const next = current.some((item) => item.id === saved.id)
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [...current, saved];
        return [...next].sort((a, b) => a.display_order - b.display_order || a.id - b.id);
      });
      setFeedback({
        tone: 'success',
        message: editing ? `${saved.name} was updated.` : `${saved.name} was added.`,
      });
      setFormOpen(false);
    } catch (caught) {
      setFeedback({
        tone: 'error',
        message: caught instanceof Error ? caught.message : 'Unable to save this society.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-6 mb-4 rounded border border-[#D4AF37]/25 bg-[#141414] p-5 shadow-[0_20px_70px_rgba(0,0,0,0.45)] sm:p-6 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="font-label-kicker text-[10px] tracking-[0.2em] text-[#E5C158]">
            CONTENT MANAGEMENT
          </span>
          <h2 className="mt-1 font-headline-sm text-[22px] font-semibold text-[#F5F1E8]">Societies &amp; Corridors</h2>
          <p className="mt-1 font-body-sm text-[13px] leading-relaxed text-[#B9B0A0]">
            Curate the Premier Growth Corridors cards, detail views, and Hero Quick Finder options.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadSocieties()}
            className="flex h-9 items-center gap-1.5 rounded border border-[#D4AF37]/30 px-3 font-label-md text-[12px] uppercase tracking-[0.06em] text-[#E5C158] transition-colors hover:bg-[#D4AF37]/10"
          >
            <Icon name="refresh" className="text-[17px]" />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="flex h-9 items-center gap-1.5 rounded border border-[#E5C158]/40 bg-[#D4AF37] px-3 font-label-md text-[12px] font-bold uppercase tracking-[0.06em] text-[#0B0B0C] transition-colors hover:bg-[#C9A32E]"
          >
            <Icon name="add" className="text-[17px]" />
            Add New Society
          </button>
        </div>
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
          Loading societies…
        </div>
      ) : societies.length === 0 ? (
        <p className="mt-5 font-body-sm text-[13px] text-[#B9B0A0]">
          No societies found. Add the first corridor to publish it on the home page.
        </p>
      ) : (
        <div className="mt-5 flex max-h-[58vh] flex-col gap-3 overflow-y-auto pr-2 pb-2 lg:min-h-0 lg:max-h-none lg:flex-1">
          {societies.map((society) => {
            const isBusy = busyIds.includes(society.id);
            return (
              <article
                key={society.id}
                className="flex flex-col gap-4 rounded border border-[#D4AF37]/15 bg-[#0B0B0B] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[#D4AF37]/30 bg-[#D4AF37]/10">
                    <SocietyIcon name={society.icon_name} className="h-5 w-5 text-[#D4AF37]" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-title-md text-[15px] font-semibold text-[#F5F1E8]">{society.name}</span>
                      <span
                        className={`rounded-sm border px-2 py-0.5 font-label-kicker text-[9px] uppercase tracking-[0.12em] ${
                          society.is_active === 1
                            ? 'border-[#7FA97A]/35 bg-[#7FA97A]/10 text-[#A8D6A1]'
                            : 'border-[#C9B98F]/25 bg-[#C9B98F]/10 text-[#C9B98F]'
                        }`}
                      >
                        {society.is_active === 1 ? 'Active' : 'Hidden'}
                      </span>
                    </div>
                    <p className="mt-1 font-body-sm text-[12px] text-[#B9B0A0]">
                      {society.subtitle || 'No corridor'} • {society.active_plots_label || 'No inventory label'}
                    </p>
                    <p className="mt-0.5 font-body-sm text-[11px] text-[#7E7668]">
                      Order {society.display_order} • {society.price_range || 'Price on request'} • {society.development_status}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEdit(society)}
                    className="h-9 rounded border border-[#D4AF37]/30 px-3 font-label-md text-[12px] uppercase tracking-[0.06em] text-[#E5C158] transition-colors hover:bg-[#D4AF37]/10 disabled:opacity-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelete(society)}
                    className="h-9 rounded border border-[#FF8A80]/30 px-3 font-label-md text-[12px] uppercase tracking-[0.06em] text-[#FFB4AB] transition-colors hover:bg-[#FF8A80]/10 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {formOpen ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-4 sm:items-center">
          <button
            type="button"
            aria-label="Close society editor"
            onClick={() => setFormOpen(false)}
            className="absolute inset-0 animate-fade-in bg-[#060606]/85 backdrop-blur-sm"
          />
          <form
            onSubmit={(event) => void handleSubmit(event)}
            className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded border border-[#D4AF37]/35 bg-[#121214] shadow-[0_30px_90px_rgba(0,0,0,0.8)] animate-slide-up"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#D4AF37]/15 bg-[#181818] px-5 py-4">
              <div>
                <span className="font-label-kicker text-[10px] uppercase tracking-[0.2em] text-[#E5C158]">
                  {editing ? 'Edit Society' : 'Add New Society'}
                </span>
                <h3 className="mt-1 font-headline-sm text-[20px] font-semibold text-[#F5F1E8]">
                  {editing ? editing.name : 'Create a growth corridor'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setFormOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-white/10 bg-[#0B0B0B] text-[#B9B0A0] transition-colors hover:border-[#D4AF37]/40 hover:text-[#F5F1E8]"
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Name</span>
                  <input
                    required
                    value={form.name}
                    onChange={(event) => updateForm('name', event.target.value)}
                    placeholder="Gulshan-e-Room"
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Corridor / Subtitle</span>
                  <input
                    required
                    value={form.subtitle}
                    onChange={(event) => updateForm('subtitle', event.target.value)}
                    placeholder="Scheme 33"
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Active Plots Label</span>
                  <input
                    required
                    value={form.active_plots_label}
                    onChange={(event) => updateForm('active_plots_label', event.target.value)}
                    placeholder="180+ Active Plots"
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Price / Demand Range</span>
                  <input
                    value={form.price_range}
                    onChange={(event) => updateForm('price_range', event.target.value)}
                    placeholder="PKR 85 Lac – 3.2 Cr"
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Development Status</span>
                  <input
                    value={form.development_status}
                    onChange={(event) => updateForm('development_status', event.target.value)}
                    placeholder="Possession & Leasing Open"
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Display Order</span>
                  <input
                    type="number"
                    value={form.display_order}
                    onChange={(event) => updateForm('display_order', Number(event.target.value))}
                    className={inputClass}
                  />
                </label>
              </div>

              <fieldset className="mt-4">
                <legend className={labelClass}>Icon</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ICON_CHOICES.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      aria-pressed={normalizeSocietyIconName(form.icon_name) === icon}
                      onClick={() => updateForm('icon_name', icon)}
                      className={`flex h-10 items-center gap-1.5 rounded border px-3 font-body-sm text-[12px] transition-colors ${
                        normalizeSocietyIconName(form.icon_name) === icon
                          ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F3D06B]'
                          : 'border-white/10 bg-[#0B0B0B] text-[#B9B0A0] hover:border-[#D4AF37]/30'
                      }`}
                    >
                      <SocietyIcon name={icon} />
                      {icon}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="mt-4 flex flex-col gap-1.5">
                <span className={labelClass}>Overview / Investment Details</span>
                <textarea
                  rows={4}
                  value={form.overview}
                  onChange={(event) => updateForm('overview', event.target.value)}
                  placeholder="Location advantages, infrastructure, and investment potential…"
                  className={`${inputClass} h-auto resize-y py-2.5 leading-relaxed`}
                />
              </label>

              <div className="mt-4">
                <span className={labelClass}>Key Highlights</span>
                <div className="mt-2 flex flex-col gap-2">
                  {form.highlights.map((highlight, index) => (
                    <div key={`highlight-${index}`} className="flex items-center gap-2">
                      <input
                        value={highlight}
                        onChange={(event) => {
                          const next = [...form.highlights];
                          next[index] = event.target.value;
                          updateForm('highlights', next);
                        }}
                        placeholder="e.g. SBCA & MDA Approved"
                        className={inputClass}
                      />
                      <button
                        type="button"
                        aria-label={`Remove highlight ${index + 1}`}
                        onClick={() => updateForm('highlights', form.highlights.filter((_, itemIndex) => itemIndex !== index))}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#FF8A80]/25 text-[#FFB4AB] transition-colors hover:bg-[#FF8A80]/10"
                      >
                        <Icon name="close" className="text-[18px]" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => updateForm('highlights', [...form.highlights, ''])}
                  className="mt-2 flex h-9 items-center gap-1.5 rounded border border-[#D4AF37]/25 px-3 font-label-md text-[11px] uppercase tracking-[0.08em] text-[#E5C158] transition-colors hover:bg-[#D4AF37]/10"
                >
                  <Icon name="add" className="text-[16px]" />
                  Add Highlight
                </button>
              </div>

              <label className="mt-5 flex items-center gap-3 rounded border border-[#D4AF37]/20 bg-[#0B0B0B] p-3">
                <input
                  type="checkbox"
                  checked={form.is_active === 1}
                  onChange={(event) => updateForm('is_active', event.target.checked ? 1 : 0)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
                <span className="font-body-sm text-[13px] text-[#F5F1E8]">
                  Active — publish on the home page and Hero Quick Finder
                </span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#D4AF37]/15 bg-[#181818] px-5 py-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="h-10 rounded border border-white/10 px-4 font-label-md text-[12px] uppercase tracking-[0.06em] text-[#B9B0A0] transition-colors hover:text-[#F5F1E8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex h-10 items-center gap-2 rounded border border-[#E5C158]/40 bg-[#D4AF37] px-4 font-label-md text-[12px] font-bold uppercase tracking-[0.06em] text-[#0B0B0C] transition-colors hover:bg-[#C9A32E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Icon name="save" className="text-[17px]" />
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Society'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
