import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import ApiStatus from './ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { api, getApiErrorMessage } from '../lib/api.js';
import { normalizeService } from '../lib/normalizeService.js';
import { useSiteSettings } from '../context/SiteSettingsContext.jsx';

export default function BookingForm({ mode = 'enquiry' }) {
  const { settings } = useSiteSettings();
  const [status, setStatus] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [whatsAppUrl, setWhatsAppUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const { data: serviceData, loading: servicesLoading, error: servicesError, retry } = useApiResource('/services');
  const services = Array.isArray(serviceData) ? serviceData.map(normalizeService) : [];
  const serviceShapeError = !servicesLoading && !servicesError && (
    !Array.isArray(serviceData) || services.some((service) => !service.id || !service.slug || !service.name)
  )
    ? 'The service list is missing required details.'
    : '';
  const availabilityPath = mode === 'booking' && selectedServiceId && selectedDate
    ? `/availability?serviceId=${encodeURIComponent(selectedServiceId)}&date=${encodeURIComponent(selectedDate)}`
    : null;
  const {
    data: availabilityData,
    loading: availabilityLoading,
    error: availabilityError,
    retry: retryAvailability,
  } = useApiResource(availabilityPath, Boolean(availabilityPath));
  const availableSlots = Array.isArray(availabilityData) ? availabilityData : [];
  const availabilityShapeError = availabilityPath && !availabilityLoading && !availabilityError && (
    !Array.isArray(availabilityData) || availableSlots.some((slot) => !slot.id || !bookingTime(slot.startTime))
  ) ? 'The availability response is missing required slot details.' : '';

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const values = Object.fromEntries(formData.entries());
    const service = services.find((item) => String(item.id) === values.serviceId);
    if (!service) {
      setStatus('Please select a service from the available list.');
      return;
    }
    if (mode === 'booking' && !availableSlots.some((slot) => bookingTime(slot.startTime) === values.startTime)) {
      setStatus('Please select an available appointment time.');
      return;
    }
    setSubmitting(true);
    setStatus('');
    setSubmitError('');
    setWhatsAppUrl('');
    const lines = [
      'Hello Freeze Ur Memories, I would like to enquire about a casting.',
      `Name: ${values.name}`,
      `Phone: ${values.phone}`,
      `Email: ${values.email}`,
      `Service: ${service.name}`,
      `City: ${values.city}`,
      `Preferred date: ${values.date || 'Flexible'}`,
      ...(mode === 'booking' ? [`Time: ${values.startTime}`] : []),
      `Additional details: ${values.message || 'None'}`,
    ];
    try {
      const response = mode === 'booking'
        ? await api.post('/bookings', {
          serviceId: Number(service.id),
          name: values.name,
          email: values.email,
          phone: values.phone,
          date: values.date,
          startTime: values.startTime,
          notes: [`Location: ${values.city}`, values.message].filter(Boolean).join('\n'),
        })
        : await api.post('/enquiries', {
          name: values.name,
          email: values.email,
          phone: values.phone,
          subject: `Enquiry about ${service.name}`,
          message: [`Location: ${values.city}`, `Preferred date: ${values.date || 'Flexible'}`, values.message].filter(Boolean).join('\n'),
        });
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'The studio could not save your enquiry.');
      }
      const reference = response.data?.data?.reference;
      const bookingStatus = response.data?.data?.status;
      const successMessage = mode === 'booking'
        ? `Your booking request${reference ? ` (${reference})` : ''} was received${bookingStatus ? ` with status ${bookingStatus}` : ''}.`
        : 'Your enquiry has been received.';
      setStatus(successMessage);
      toast.success(successMessage);
      const url = settings.whatsapp
        ? `${settings.whatsapp}${settings.whatsapp.includes('?') ? '&' : '?'}text=${encodeURIComponent(lines.join('\n'))}`
        : '';
      setWhatsAppUrl(url);
      form.reset();
      setSelectedServiceId('');
      setSelectedDate('');
      setSelectedTime('');
    } catch (error) {
      const message = getApiErrorMessage(error);
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="booking-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label>Full name<input name="name" autoComplete="name" required placeholder="Your name" /></label>
        <label>Mobile number<input name="phone" type="tel" autoComplete="tel" required pattern="[+0-9() -]{8,18}" placeholder="+91" /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
        <label>Casting service<select name="serviceId" required value={selectedServiceId} onChange={(event) => { setSelectedServiceId(event.target.value); setSelectedTime(''); }} disabled={servicesLoading || Boolean(servicesError || serviceShapeError) || services.length === 0}><option value="" disabled>{servicesLoading ? 'Loading services…' : 'Select a service'}</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</select></label>
        <label>City / location<input name="city" autoComplete="address-level2" required placeholder="Your location" /></label>
        <label>{mode === 'booking' ? 'Appointment date' : 'Preferred date'}<input name="date" type="date" value={selectedDate} min={new Date().toISOString().slice(0, 10)} required={mode === 'booking'} onChange={(event) => { setSelectedDate(event.target.value); setSelectedTime(''); }} /></label>
        {mode === 'booking' && <label>Available time
          <select name="startTime" required value={selectedTime} onChange={(event) => setSelectedTime(event.target.value)} disabled={!availabilityPath || availabilityLoading || Boolean(availabilityError || availabilityShapeError) || availableSlots.length === 0}>
            <option value="" disabled>{!availabilityPath ? 'Choose a service and date' : availabilityLoading ? 'Loading times…' : 'Select a time'}</option>
            {availableSlots.map((slot) => <option key={slot.id} value={bookingTime(slot.startTime)}>{bookingTime(slot.startTime)}</option>)}
          </select>
        </label>}
        <label className="full-field">Additional details<textarea name="message" rows="3" required={mode === 'enquiry'} placeholder="Share a little about the moment you want to preserve" /></label>
      </div>
      {(servicesError || serviceShapeError) && <ApiStatus error={servicesError || serviceShapeError} onRetry={retry} label="casting services" />}
      {mode === 'booking' && availabilityPath && <ApiStatus loading={availabilityLoading} error={availabilityError || availabilityShapeError} onRetry={retryAvailability} label="available appointment times" />}
      {mode === 'booking' && availabilityPath && !availabilityLoading && !availabilityError && !availabilityShapeError && availableSlots.length === 0 && <p className="api-status">No appointment times are available for this date. Choose another date or contact the studio.</p>}
      {!servicesLoading && !servicesError && !serviceShapeError && services.length === 0 && <p className="api-status">No casting services are available yet.</p>}
      <button className="button button-dark" type="submit" disabled={submitting || servicesLoading || Boolean(servicesError || serviceShapeError) || services.length === 0 || (mode === 'booking' && (availabilityLoading || Boolean(availabilityError || availabilityShapeError) || availableSlots.length === 0))}>
        {submitting ? 'Sending…' : mode === 'booking' ? 'Request appointment' : 'Send enquiry'} <ArrowUpRight size={17} />
      </button>
      <p className={`form-note${submitError ? ' form-note-error' : ''}`} role={submitError ? 'alert' : 'status'}>
        {submitError || status || (servicesLoading ? 'Loading casting services…' : mode === 'booking' ? 'Choose an available time to request an appointment. The studio will confirm your booking.' : 'Your message goes directly to the studio.')}
      </p>
      {whatsAppUrl && <a className="booking-whatsapp-link" href={whatsAppUrl} target="_blank" rel="noreferrer">Continue in WhatsApp <ArrowUpRight size={15} /></a>}
    </form>
  );
}

function bookingTime(value) {
  const match = /^(\d{2}:\d{2})(?::\d{2})?$/.exec(String(value || ''));
  return match ? match[1] : '';
}
