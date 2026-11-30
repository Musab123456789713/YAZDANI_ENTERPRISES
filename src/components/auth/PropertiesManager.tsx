import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Icon from '@/components/ui/Icon';
import { computePrice, type DemandUnit } from '@/lib/propertyFormat';
import { amountForForm, galleryUrlsFromText } from '@/lib/propertyForm';
import {
  createAdminProperty,
  deleteAdminProperty,
  getAdminProperties,
  updateAdminProperty,
  uploadPropertyImage,
  type Property,
  type PropertyStatus,
  type PropertyWrite,
} from '@/lib/properties';
import { getAdminSocieties, societyLabel, type Society } from '@/lib/societies';

type Feedback = { tone: 'success' | 'error'; message: string };

type PropertyFormState = {
  title: string;
  society_id: number | null;
  society_name: string;
  corridor: string;
  property_type: string;
  plot_size: string;
  price_amount: string;
  demand_unit: DemandUnit;
  status: PropertyStatus;
  is_verified: 0 | 1;
  is_featured: 0 | 1;
  location_details: string;
  description: string;
  featuresText: string;
  image_url: string;
  cloudinary_public_id: string;
  gallery_urls: string[];
  galleryText: string;
};

const PROPERTY_TYPES = ['Residential Plot', 'Commercial Plot', 'Plot File', 'Farmhouse'];
const PROPERTY_STATUSES: PropertyStatus[] = ['Available', 'Reserved', 'Sold'];

const EMPTY_FORM: PropertyFormState = {
  title: '',
  society_id: null,
  society_name: '',
  corridor: '',
  property_type: 'Residential Plot',
  plot_size: '',
  price_amount: '',
  demand_unit: 'Cr',
  status: 'Available',
  is_verified: 0,
  is_featured: 0,
  location_details: '',
  description: '',
  featuresText: '',
  image_url: '',
  cloudinary_public_id: '',
  gallery_urls: [],
  galleryText: '',
};

const inputClass =
  'h-10 w-full rounded border border-[#D4AF37]/20 bg-[#0B0B0B] px-3 font-body-sm text-[13px] text-[#F5F1E8] outline-none transition-colors placeholder:text-[#6E675C] focus:border-[#D4AF37]/60';
const labelClass = 'font-label-kicker text-[10px] uppercase tracking-[0.14em] text-[#B9B0A0]';

function formFromProperty(property: Property): PropertyFormState {
  return {
    title: property.title,
    society_id: property.society_id,
    society_name: property.society_name,
    corridor: property.corridor,
    property_type: property.property_type,
    plot_size: property.plot_size,
    price_amount: amountForForm(property),
    demand_unit: property.demand_unit,
    status: property.status,
    is_verified: property.is_verified === 1 ? 1 : 0,
    is_featured: property.is_featured === 1 ? 1 : 0,
    location_details: property.location_details,
    description: property.description,
    featuresText: property.features.join(', '),
    image_url: property.image_url,
    cloudinary_public_id: property.cloudinary_public_id,
    gallery_urls: [...property.gallery_urls],
    galleryText: property.gallery_urls.join('\n'),
  };
}

export default function PropertiesManager() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busyIds, setBusyIds] = useState<number[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Property | null>(null);
  const [form, setForm] = useState<PropertyFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previews, setPreviews] = useState<{ url: string; name: string }[]>([]);
  const previewUrlsRef = useRef<string[]>([]);

  const releasePreviews = useCallback(() => {
    for (const url of previewUrlsRef.current) URL.revokeObjectURL(url);
    previewUrlsRef.current = [];
    setPreviews([]);
  }, []);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [nextProperties, nextSocieties] = await Promise.all([
        getAdminProperties(),
        getAdminSocieties(),
      ]);
      setProperties(nextProperties);
      setSocieties(nextSocieties);
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'Unable to load property data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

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

  useEffect(() => releasePreviews, [releasePreviews]);

  useEffect(() => {
    if (!formOpen) releasePreviews();
  }, [formOpen, releasePreviews]);

  function updateForm<K extends keyof PropertyFormState>(key: K, value: PropertyFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateGalleryText(text: string) {
    setForm((current) => ({
      ...current,
      galleryText: text,
      gallery_urls: galleryUrlsFromText(text),
    }));
  }

  function appendGalleryUrl(url: string) {
    setForm((current) => {
      if (current.gallery_urls.includes(url)) return current;
      const gallery_urls = [...current.gallery_urls, url];
      return { ...current, gallery_urls, galleryText: gallery_urls.join('\n') };
    });
  }

  function removeGalleryUrl(index: number) {
    setForm((current) => {
      const gallery_urls = current.gallery_urls.filter((_, itemIndex) => itemIndex !== index);
      return { ...current, gallery_urls, galleryText: gallery_urls.join('\n') };
    });
  }

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, gallery_urls: [] });
    setFeedback(null);
    setFormOpen(true);
  }

  function openEdit(property: Property) {
    setEditing(property);
    setForm(formFromProperty(property));
    setFeedback(null);
    setFormOpen(true);
  }

  async function handleDelete(property: Property) {
    if (!window.confirm(`Delete ${property.title}? This cannot be undone.`)) return;
    if (busyIds.includes(property.id)) return;

    setBusyIds((current) => [...current, property.id]);
    setFeedback(null);
    try {
      await deleteAdminProperty(property.id);
      setProperties((current) => current.filter((item) => item.id !== property.id));
      setFeedback({ tone: 'success', message: `${property.title} was removed.` });
    } catch (caught) {
      setFeedback({
        tone: 'error',
        message: caught instanceof Error ? caught.message : 'Unable to delete this property.',
      });
    } finally {
      setBusyIds((current) => current.filter((id) => id !== property.id));
    }
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const selectedFiles = Array.from(files);
    const nextPreviews = selectedFiles.map((file) => ({ url: URL.createObjectURL(file), name: file.name }));
    previewUrlsRef.current = [...previewUrlsRef.current, ...nextPreviews.map((preview) => preview.url)];
    setPreviews(nextPreviews);
    setUploading(true);
    setUploadProgress(0);
    setFeedback(null);

    try {
      for (let index = 0; index < selectedFiles.length; index += 1) {
        const result = await uploadPropertyImage(selectedFiles[index], setUploadProgress);
        if (index === 0) {
          setForm((current) => ({
            ...current,
            image_url: result.secure_url,
            cloudinary_public_id: result.public_id,
          }));
        } else {
          appendGalleryUrl(result.secure_url);
        }
      }
      setFeedback({
        tone: 'success',
        message:
          selectedFiles.length === 1
            ? 'Image uploaded to Cloudinary.'
            : `${selectedFiles.length} images uploaded to Cloudinary.`,
      });
    } catch (caught) {
      setFeedback({
        tone: 'error',
        message: caught instanceof Error ? caught.message : 'Unable to upload the image.',
      });
    } finally {
      releasePreviews();
      setUploading(false);
      setUploadProgress(0);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || uploading) return;

    const title = form.title.trim();
    const societyName = form.society_name.trim();
    if (!title || !societyName) {
      setFeedback({ tone: 'error', message: 'Title and society are required.' });
      return;
    }

    const price = computePrice(form.price_amount, form.demand_unit);
    if (!price) {
      setFeedback({ tone: 'error', message: 'Enter a valid demand amount.' });
      return;
    }

    const payload: PropertyWrite = {
      title,
      society_id: form.society_id,
      society_name: societyName,
      corridor: form.corridor.trim(),
      property_type: form.property_type,
      plot_size: form.plot_size.trim(),
      price_amount: form.price_amount.trim(),
      demand_unit: form.demand_unit,
      status: form.status,
      is_verified: form.is_verified,
      is_featured: form.is_featured,
      location_details: form.location_details.trim(),
      description: form.description.trim(),
      features: form.featuresText
        .split(',')
        .map((feature) => feature.trim())
        .filter(Boolean),
      image_url: form.image_url.trim(),
      cloudinary_public_id: form.cloudinary_public_id.trim(),
      gallery_urls: form.gallery_urls,
    };

    setSaving(true);
    setFeedback(null);
    try {
      const saved = editing
        ? await updateAdminProperty(editing.id, payload)
        : await createAdminProperty(payload);
      setProperties((current) => {
        const next = current.some((item) => item.id === saved.id)
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current];
        return [...next].sort((a, b) => b.is_featured - a.is_featured || b.id - a.id);
      });
      setFeedback({
        tone: 'success',
        message: editing ? `${saved.title} was updated.` : `${saved.title} was added.`,
      });
      setFormOpen(false);
    } catch (caught) {
      setFeedback({
        tone: 'error',
        message: caught instanceof Error ? caught.message : 'Unable to save this property.',
      });
    } finally {
      setSaving(false);
    }
  }

  const estimatedPrice = computePrice(form.price_amount, form.demand_unit);

  return (
    <section className="mt-6 rounded border border-[#D4AF37]/25 bg-[#141414] p-5 shadow-[0_20px_70px_rgba(0,0,0,0.45)] sm:p-6 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="font-label-kicker text-[10px] tracking-[0.2em] text-[#E5C158]">
            LISTINGS MANAGEMENT
          </span>
          <h2 className="mt-1 font-headline-sm text-[22px] font-semibold text-[#F5F1E8]">Properties Management</h2>
          <p className="mt-1 font-body-sm text-[13px] leading-relaxed text-[#B9B0A0]">
            Publish verified Karachi plots. Images upload directly to Cloudinary and appear on the live site.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadProperties()}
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
            Add Property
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
          Loading properties…
        </div>
      ) : properties.length === 0 ? (
        <p className="mt-5 font-body-sm text-[13px] text-[#B9B0A0]">
          No properties found. Add the first listing to publish it on the home page.
        </p>
      ) : (
        <div className="mt-5 flex max-h-[58vh] flex-col gap-3 overflow-y-auto pr-2 lg:min-h-0 lg:max-h-none lg:flex-1">
          {properties.map((property) => {
            const isBusy = busyIds.includes(property.id);
            return (
              <article
                key={property.id}
                className="flex flex-col gap-4 rounded border border-[#D4AF37]/15 bg-[#0B0B0B] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  {property.image_url ? (
                    <img
                      src={property.image_url}
                      alt=""
                      loading="lazy"
                      className="h-14 w-14 shrink-0 rounded border border-[#D4AF37]/20 object-cover"
                    />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[#D4AF37]/20 bg-[#141414] text-[#E5C158]">
                      <Icon name="domain" className="text-[22px]" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-title-md text-[15px] font-semibold text-[#F5F1E8]">{property.title}</span>
                      <span
                        className={`rounded-sm border px-2 py-0.5 font-label-kicker text-[9px] uppercase tracking-[0.12em] ${
                          property.status === 'Available'
                            ? 'border-[#7FA97A]/35 bg-[#7FA97A]/10 text-[#A8D6A1]'
                            : 'border-[#C9B98F]/25 bg-[#C9B98F]/10 text-[#C9B98F]'
                        }`}
                      >
                        {property.status}
                      </span>
                      {property.is_featured === 1 ? (
                        <span className="rounded-sm border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2 py-0.5 font-label-kicker text-[9px] uppercase tracking-[0.12em] text-[#E5C158]">
                          Featured
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 font-body-sm text-[12px] text-[#B9B0A0]">
                      {property.society_name}
                      {property.corridor ? ` • ${property.corridor}` : ''} • {property.property_type}
                    </p>
                    <p className="mt-0.5 font-body-sm text-[11px] text-[#7E7668]">
                      {property.price_display} • {property.plot_size || 'Size on request'} • {property.features.length} features
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEdit(property)}
                    className="h-9 rounded border border-[#D4AF37]/30 px-3 font-label-md text-[12px] uppercase tracking-[0.06em] text-[#E5C158] transition-colors hover:bg-[#D4AF37]/10 disabled:opacity-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelete(property)}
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

      <div
        aria-hidden={!formOpen}
        className={`${formOpen ? 'flex' : 'hidden'} fixed inset-0 z-[80] items-end justify-center p-4 sm:items-center`}
      >
        <button
          type="button"
          aria-label="Close property editor"
          onClick={() => setFormOpen(false)}
          className="absolute inset-0 animate-fade-in bg-[#060606]/85 backdrop-blur-sm"
        />
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded border border-[#D4AF37]/35 bg-[#121214] shadow-[0_30px_90px_rgba(0,0,0,0.8)] animate-slide-up"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#D4AF37]/15 bg-[#181818] px-5 py-4">
            <div>
              <span className="font-label-kicker text-[10px] uppercase tracking-[0.2em] text-[#E5C158]">
                {editing ? 'Edit Property' : 'Add Property'}
              </span>
              <h3 className="mt-1 font-headline-sm text-[20px] font-semibold text-[#F5F1E8]">
                {editing ? editing.title : 'Create a verified listing'}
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
                <span className={labelClass}>Title</span>
                <input
                  required
                  value={form.title}
                  onChange={(event) => updateForm('title', event.target.value)}
                  placeholder="West Open Park-Facing Plot"
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Society</span>
                <select
                  required
                  value={form.society_id ?? ''}
                  onChange={(event) => {
                    const selected = societies.find((item) => item.id === Number(event.target.value));
                    updateForm('society_id', selected?.id ?? null);
                    updateForm('society_name', selected?.name ?? '');
                    updateForm('corridor', selected?.subtitle ?? '');
                  }}
                  className={inputClass}
                >
                  <option value="">Select a society</option>
                  {societies.map((society) => (
                    <option key={society.id} value={society.id}>
                      {societyLabel(society)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Property Type</span>
                <select
                  value={form.property_type}
                  onChange={(event) => updateForm('property_type', event.target.value)}
                  className={inputClass}
                >
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Status</span>
                <select
                  value={form.status}
                  onChange={(event) => updateForm('status', event.target.value as PropertyStatus)}
                  className={inputClass}
                >
                  {PROPERTY_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Plot Size</span>
                <input
                  value={form.plot_size}
                  onChange={(event) => updateForm('plot_size', event.target.value)}
                  placeholder="250 Sq. Yds"
                  className={inputClass}
                />
              </label>

              <div className="flex gap-2">
                <label className="flex flex-1 flex-col gap-1.5">
                  <span className={labelClass}>Demand Amount</span>
                  <input
                    inputMode="decimal"
                    value={form.price_amount}
                    onChange={(event) => updateForm('price_amount', event.target.value)}
                    placeholder="1.85"
                    className={inputClass}
                  />
                </label>
                <label className="flex w-24 flex-col gap-1.5">
                  <span className={labelClass}>Unit</span>
                  <select
                    value={form.demand_unit}
                    onChange={(event) => updateForm('demand_unit', event.target.value as DemandUnit)}
                    className={inputClass}
                  >
                    <option value="Lac">Lac</option>
                    <option value="Cr">Cr</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Corridor</span>
                <input
                  value={form.corridor}
                  onChange={(event) => updateForm('corridor', event.target.value)}
                  placeholder="Scheme 33"
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Location Details</span>
                <input
                  value={form.location_details}
                  onChange={(event) => updateForm('location_details', event.target.value)}
                  placeholder="Corner plot near park"
                  className={inputClass}
                />
              </label>
            </div>

            <p className="mt-2 font-body-sm text-[12px] text-[#B9B0A0]">
              Estimated demand: {estimatedPrice?.price_display ?? '—'}
            </p>

            <label className="mt-4 flex flex-col gap-1.5">
              <span className={labelClass}>Description</span>
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) => updateForm('description', event.target.value)}
                placeholder="Location advantages, paperwork, and possession status…"
                className={`${inputClass} h-auto resize-y py-2.5 leading-relaxed`}
              />
            </label>

            <label className="mt-4 flex flex-col gap-1.5">
              <span className={labelClass}>Features</span>
              <input
                value={form.featuresText}
                onChange={(event) => updateForm('featuresText', event.target.value)}
                placeholder="Corner, Park Facing, Leased"
                className={inputClass}
              />
              <span className="font-body-sm text-[11px] text-[#7E7668]">Separate multiple features with commas.</span>
            </label>

            <div className="mt-4">
              <span className={labelClass}>Cloudinary Image</span>
              <input type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                disabled={uploading}
                onChange={(event) => void handleFiles(event.target.files)}
                className="mt-2 block w-full font-body-sm text-[12px] text-[#B9B0A0] file:mr-3 file:h-9 file:rounded file:border file:border-[#D4AF37]/30 file:bg-[#D4AF37]/10 file:px-3 file:font-label-md file:text-[11px] file:uppercase file:text-[#E5C158]"
              />
              {uploading ? (
                <p className="mt-1 font-body-sm text-[12px] text-[#E5C158]">Uploading… {uploadProgress}%</p>
              ) : null}
              <input
                value={form.image_url}
                onChange={(event) => updateForm('image_url', event.target.value)}
                placeholder="Primary image URL (or upload above)"
                className={`${inputClass} mt-2`}
              />

              {previews.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2" aria-label="Selected image previews">
                  {previews.map((preview) => (
                    <div key={preview.url} className="w-20">
                      <img
                        src={preview.url}
                        alt={preview.name}
                        className="h-20 w-20 rounded border border-[#D4AF37]/25 object-cover"
                      />
                      <p className="mt-1 truncate font-body-sm text-[10px] text-[#7E7668]">{preview.name}</p>
                    </div>
                  ))}
                </div>
              ) : null}

              <label className="mt-3 flex flex-col gap-1.5">
                <span className={labelClass}>Gallery URLs</span>
                <textarea
                  rows={3}
                  value={form.galleryText}
                  onChange={(event) => updateGalleryText(event.target.value)}
                  placeholder="Paste one gallery image URL per line"
                  className={`${inputClass} h-auto resize-y py-2.5 leading-relaxed`}
                />
                <span className="font-body-sm text-[11px] text-[#7E7668]">
                  One URL per line. Uploaded gallery images are appended here automatically.
                </span>
              </label>

              {form.gallery_urls.length > 0 ? (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {form.gallery_urls.map((url, index) => (
                    <div key={`${url}-${index}`} className="relative">
                      <img
                        src={url}
                        alt={`Gallery image ${index + 1}`}
                        loading="lazy"
                        className="h-16 w-full rounded border border-[#D4AF37]/20 object-cover"
                      />
                      <button
                        type="button"
                        aria-label={`Remove gallery image ${index + 1}`}
                        onClick={() => removeGalleryUrl(index)}
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-sm bg-[#0B0B0B]/85 text-[#FFB4AB] transition-colors hover:bg-[#FF8A80]/25"
                      >
                        <Icon name="close" className="text-[13px]" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-3 rounded border border-[#D4AF37]/20 bg-[#0B0B0B] p-3">
                <input
                  type="checkbox"
                  checked={form.is_verified === 1}
                  onChange={(event) => updateForm('is_verified', event.target.checked ? 1 : 0)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
                <span className="font-body-sm text-[13px] text-[#F5F1E8]">Verified listing</span>
              </label>
              <label className="flex items-center gap-3 rounded border border-[#D4AF37]/20 bg-[#0B0B0B] p-3">
                <input
                  type="checkbox"
                  checked={form.is_featured === 1}
                  onChange={(event) => updateForm('is_featured', event.target.checked ? 1 : 0)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
                <span className="font-body-sm text-[13px] text-[#F5F1E8]">Feature on the home page</span>
              </label>
            </div>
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
              disabled={saving || uploading}
              className="flex h-10 items-center gap-2 rounded border border-[#E5C158]/40 bg-[#D4AF37] px-4 font-label-md text-[12px] font-bold uppercase tracking-[0.06em] text-[#0B0B0C] transition-colors hover:bg-[#C9A32E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon name="save" className="text-[17px]" />
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Property'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
