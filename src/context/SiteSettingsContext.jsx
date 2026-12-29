import { createContext, useContext, useMemo } from 'react';
import ApiStatus from '../components/ApiStatus.jsx';
import { contact as fallbackContact } from '../data/site.js';
import useApiResource from '../hooks/useApiResource.js';

const SiteSettingsContext = createContext(null);

function readSetting(source, ...keys) {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return '';
}

function settingText(value) {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

function normalizeSettings(data) {
  const toSettingMap = (items) => Object.fromEntries(
    items.filter((item) => item?.key).map(({ key, value }) => [key, value]),
  );
  const settings = Array.isArray(data) ? toSettingMap(data) : data;
  const nested = settings?.site || settings?.settings || settings || {};
  const source = Array.isArray(nested) ? toSettingMap(nested) : nested;
  const contact = source.contact || source;
  const phone = settingText(readSetting(contact, 'phone', 'phoneNumber', 'contactPhone', 'contact_phone'));
  const email = settingText(readSetting(contact, 'email', 'contactEmail', 'contact_email'));
  const city = settingText(readSetting(contact, 'city', 'location', 'businessAddress', 'business_address', 'address'));
  const whatsappSetting = settingText(readSetting(contact, 'whatsapp', 'whatsappUrl', 'whatsapp_url', 'whatsappNumber') || phone);
  const whatsapp = String(whatsappSetting).startsWith('http')
    ? whatsappSetting
    : whatsappSetting
      ? `https://api.whatsapp.com/send?phone=${String(whatsappSetting).replace(/\D/g, '')}`
      : '';
  const phoneLink = String(readSetting(contact, 'phoneLink', 'phone_link') || phone).replace(/[^\d+]/g, '');

  const socialLinks = source.socials || source.socialLinks || source.social_links;
  const socials = (Array.isArray(socialLinks)
    ? socialLinks.map((link) => ({
      name: link?.name || link?.platform || link?.label || '',
      url: link?.url || link?.href || '',
    }))
    : socialLinks && typeof socialLinks === 'object'
      ? Object.entries(socialLinks).map(([name, value]) => ({
        name,
        url: typeof value === 'string' ? value : value?.url || value?.href || '',
      }))
      : []).filter(({ name, url }) => name && url);

  return {
    phone,
    phoneLink,
    email,
    city,
    whatsapp,
    siteName: settingText(readSetting(source, 'siteName')),
    siteDescription: settingText(readSetting(source, 'siteDescription')),
    seoTitle: settingText(readSetting(source, 'seoTitle')),
    seoDescription: settingText(readSetting(source, 'seoDescription')),
    toplineMessage: settingText(readSetting(source, 'toplineMessage')),
    headerCtaText: settingText(readSetting(source, 'headerCtaText')),
    headerCtaUrl: settingText(readSetting(source, 'headerCtaUrl')),
    footerDescription: settingText(readSetting(source, 'footerDescription')),
    footerExploreTitle: settingText(readSetting(source, 'footerExploreTitle')),
    footerServicesTitle: settingText(readSetting(source, 'footerServicesTitle')),
    footerContactTitle: settingText(readSetting(source, 'footerContactTitle')),
    googleReviewRating: settingText(readSetting(source, 'googleReviewRating')),
    googleReviewCount: settingText(readSetting(source, 'googleReviewCount')),
    googleReviewsUrl: settingText(readSetting(source, 'googleReviewsUrl')),
    socials,
  };
}

export function SiteSettingsProvider({ children }) {
  const { data, loading, error, retry } = useApiResource('/site-settings');
  const { data: sectionsData } = useApiResource('/page-sections?limit=100');
  const normalized = useMemo(() => data ? normalizeSettings(data) : {}, [data]);
  const sections = useMemo(() => Object.fromEntries(
    (Array.isArray(sectionsData) ? sectionsData : [])
      .filter((section) => section?.slug)
      .map((section) => [section.slug, section]),
  ), [sectionsData]);
  const settings = useMemo(() => ({
    ...fallbackContact,
    ...Object.fromEntries(Object.entries(normalized).filter(([key, value]) => (
      key === 'socials' ? value.length > 0 : Boolean(value)
    ))),
  }), [normalized]);
  const shapeError = !loading && !error && (
    !normalized.phone || !normalized.email || !normalized.city
  ) ? 'Public contact settings are incomplete.' : '';
  const value = useMemo(() => ({
    settings,
    sections,
    loading,
    error: error || shapeError,
    retry,
  }), [settings, sections, loading, error, shapeError, retry]);

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) throw new Error('useSiteSettings must be used inside SiteSettingsProvider.');
  return context;
}

export function useSiteSection(slug, fallback = {}) {
  const { sections } = useSiteSettings();
  return sections[slug] || fallback;
}

export function SiteSettingsStatus({ label = 'studio contact details' }) {
  const { error, retry } = useSiteSettings();
  return <ApiStatus error={error} onRetry={retry} label={label} />;
}
