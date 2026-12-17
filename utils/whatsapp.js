import { getPublicSiteUrl } from '@/config/site';
import { getStampDisplay } from '@/utils/propertyDisplay';

const WA_NUMBER = '5493564625246';

const MESSAGES = {
  hero: 'Hola! Estoy buscando una propiedad. ¿Me pueden asesorar?',
  seller: 'Hola! Quiero vender mi propiedad. ¿Me pueden dar información sobre su servicio de tasación?',
  rental: 'Hola! Estoy interesado en alquilar una propiedad. ¿Me pueden asesorar con las opciones disponibles?',
  float: 'Hola! Estoy navegando el sitio web de Farias & Asociados y tengo una consulta.',
  general: 'Hola! Quisiera información sobre propiedades disponibles.',
};

/**
 * Generate a WhatsApp deep link with pre-filled message.
 *
 * @param {object}  [options]
 * @param {object}  [options.property]      – Property object (card / detail)
 * @param {string}  [options.context]       – 'hero' | 'seller' | 'float' | 'general'
 * @param {string}  [options.customMessage] – Override auto-generated message
 * @returns {string} Full WhatsApp URL
 */
export function generateWhatsAppLink({ property, context = 'general', customMessage, origin } = {}) {
  let message;

  if (customMessage) {
    message = customMessage;
  } else if (property) {
    const url = origin
      ? `${origin.replace(/\/$/, '')}/properties/${property._id}`
      : getPublicSiteUrl(`/properties/${property._id}`);
    const stamp = getStampDisplay(property);
    if (context === 'story') {
      const loc = [property.location?.city, property.location?.state].filter(Boolean).join(', ');
      const locStr = loc ? `, ${loc}` : '';
      message = `Hola, estoy interesado en la propiedad ${property.name || 'publicada'}${locStr}, publicada por Farias & Asociados. Quisiera recibir más información: ${url}`;
    } else if (stamp?.status === 'VENDIDO') {
      message = `Hola! Vi la propiedad "${property.name}" (actualmente ${stamp.label.toLowerCase()}) en Farias & Asociados y me gustaría consultar por opciones similares.

${url}`;
    } else if (stamp?.status === 'ALQUILADO') {
      message = `Hola! Vi la propiedad "${property.name}" (actualmente ${stamp.label.toLowerCase()}) en Farias & Asociados y me gustaría consultar por alquileres similares disponibles.

${url}`;
    } else if (stamp?.status === 'RESERVADO') {
      message = `Hola! Vi la propiedad "${property.name}" (actualmente ${stamp.label.toLowerCase()}) en Farias & Asociados y me gustaría consultar disponibilidad u opciones similares.

${url}`;
    } else {
      message = `Hola! Vi la propiedad "${property.name}" en Farias & Asociados y me gustaría recibir más información.

${url}`;
    }
  } else {
    message = MESSAGES[context] || MESSAGES.general;
  }

  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
}

/**
 * URL corta compatible con el Sticker «Enlace» de Instagram Stories (~50-65 chars).
 * Redirige vía /w/[id] al deep-link completo de WhatsApp con todos los datos de la propiedad.
 */
export function generateStoryShortWhatsAppLink({ propertyId, origin } = {}) {
  if (!propertyId) return `https://wa.me/${WA_NUMBER}`;
  const isBrowserProd = typeof window !== 'undefined' && !window.location.hostname.includes('localhost');
  const baseOrigin =
    origin ||
    (isBrowserProd
      ? window.location.origin
      : getPublicSiteUrl(''));
  return `${baseOrigin.replace(/\/$/, '')}/w/${propertyId}`;
}

/** Expose the canonical number for tel: links */
export const WHATSAPP_NUMBER = WA_NUMBER;
export const PHONE_NUMBER = '3564417598';
export const PHONE_DISPLAY = '3564-417598';
