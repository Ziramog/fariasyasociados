# ADR 002 — Suite Social Pro (Instagram Publisher + Social Studio 2.9) con Feature Gate Shadowed

## Contexto y Decisión
Se integraron los dos módulos de marketing visual provenientes de `property-pulse-nextjs`, rebrandeados para **Farias & Asociados** (`#fe8b01`, logos blancos y originales propios, ubicación base `San Francisco, Córdoba`, dominio `fariasyasociados.com.ar`):
1. **Publicador Automático de Instagram/Facebook:** Historias `9:16` (`1080×1920`) con acortador de WhatsApp [`app/w/[id]/route.js`](../../app/w/%5Bid%5D/route.js) y Carruseles Feed `4:5` / apaisados de hasta 7 láminas con procesamiento en navegador ([`utils/processImageInBrowser.js`](../../utils/processImageInBrowser.js), [`utils/convertBlobToJpeg.js`](../../utils/convertBlobToJpeg.js)) y generación de caption ([`utils/feedCaption.js`](../../utils/feedCaption.js)).
2. **Social Studio 2.9:** Estudio visual en [`app/admin/social-studio/page.jsx`](../../app/admin/social-studio/page.jsx) + [`data/social-studio/Farias_Social_Studio_2_9.html`](../../data/social-studio/Farias_Social_Studio_2_9.html) con 11 piezas sincronizadas, autoguardado en `IndexedDB` (`Farias_SocialStudio_DB`), copy IA y retoque fotográfico IA (`SocialStudioUsage` con límite mensual de 50 créditos).

El generador previo ([`components/admin/SocialStoryGenerator.jsx`](../../components/admin/SocialStoryGenerator.jsx) + `/api/generate-story/[id]`) se conserva intacto en producción sin regresiones.

## Mecanismo de Bloqueo "Shadowed Pro" (UI + Backend)
- **Fuente de verdad:** `SiteConfig.socialSuiteEnabled` (booleano, `false` por defecto) y variable opcional `ENABLE_SOCIAL_SUITE=true`.
- **Evaluación centralizada:** [`utils/socialFeatureGate.js`](../../utils/socialFeatureGate.js) y [`utils/socialServerGate.js`](../../utils/socialServerGate.js).
  - Visitantes públicos y usuarios regulares: `visible: false`, `enabled: false`.
  - `superadmin`: acceso completo (`visible: true`, `enabled: true`, `shadowed: false`) para pruebas y operación.
  - `admin` con `socialSuiteEnabled === false`: `visible: true`, `enabled: false`, `shadowed: true`.
- **Comportamiento UI (`ProFeatureGate`):**
  - En [`app/admin/page.jsx`](../../app/admin/page.jsx): tarjeta *Social Studio* atenuada con badge `Pro · Lista` y popover informativo al hacer hover.
  - En [`components/admin/AdminPropertyTable.jsx`](../../components/admin/AdminPropertyTable.jsx) (botón **Redes IG/FB**) y [`components/PropertyDetails.jsx`](../../components/PropertyDetails.jsx): el panel [`SocialSharePanel`](../../components/SocialSharePanel.jsx) muestra la vista previa real de los controles atenuados e inhabilitados, con overlay Pro al hacer hover (o tap en móvil).
- **Seguridad en Backend:** Todos los endpoints (`/api/story/[id]`, `/api/feed/[id]`, `/api/social-studio/*`, `/admin/social-studio`, `/admin/social-studio/embed`) validan `resolveServerSocialAccess()` y retornan `401`/`402`/`403` o redirigen a `/admin` si el módulo no está habilitado.
- **Activación comercial:** Desde `/superadmin/content` (`Módulo Social Pro`), solo `superadmin` puede activar/desactivar `SiteConfig.socialSuiteEnabled` sin redeploy.
