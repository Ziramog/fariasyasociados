'use client';
import StoryShareButton from './StoryShareButton';
import FeedShareButton from './FeedShareButton';
import ProFeatureGate from './admin/ProFeatureGate';

/**
 * Panel reutilizable con exportación a Instagram/Facebook (Historia 9:16 y Carrusel Feed 4:5).
 * Cuando `shadowed = true`, muestra los controles completos atenuados y bloqueados con overlay Pro en hover.
 */
export default function SocialSharePanel({
  property,
  variant = 'dark',
  shadowed = false,
  className = '',
}) {
  if (!property) return null;

  const content = (
    <div className="p-1">
      <StoryShareButton property={property} variant={variant} disabled={shadowed} />
      <FeedShareButton property={property} variant={variant} disabled={shadowed} />
    </div>
  );

  return (
    <div className={className}>
      <ProFeatureGate
        shadowed={shadowed}
        variant="panel"
        badgeText="Feature Pro · Lista"
        title="Publicador Instagram & Facebook Pro"
        description="Generá Historias 9:16 con enlace corto a WhatsApp y Carruseles de Feed 4:5 (hasta 7 láminas con copy automático). Función lista para activar en tu plan."
      >
        {content}
      </ProFeatureGate>
    </div>
  );
}
