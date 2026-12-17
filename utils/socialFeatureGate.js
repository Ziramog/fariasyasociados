/**
 * Control centralizado de acceso y feature-gate (modo shadowed Pro) para:
 * - Publicador Instagram (Historias 9:16 + Carrusel Feed 4:5 + /w/[id])
 * - Social Studio 2.9 (Editor multi-formato + Copy IA + Retoque IA)
 *
 * Reglas:
 * - Visitantes públicos o rol `user`/`client`: `visible: false`, `enabled: false`.
 * - Rol `superadmin` (o env `ENABLE_SOCIAL_SUITE=true` o `SiteConfig.socialSuiteEnabled=true`):
 *   `visible: true`, `enabled: true`, `shadowed: false`.
 * - Rol `admin` cuando `socialSuiteEnabled` es `false`:
 *   `visible: true`, `enabled: false`, `shadowed: true` (UI visible pero bloqueada con hover Pro).
 */

export function extractRole(subject) {
  if (!subject) return null;
  return subject.role || subject.user?.role || null;
}

export function isSocialRoleAuthorized(subject) {
  const role = extractRole(subject);
  return role === 'superadmin' || role === 'admin';
}

export function getSocialSuiteAccess(subject, { socialSuiteEnabled = false } = {}) {
  const role = extractRole(subject);
  if (role !== 'superadmin' && role !== 'admin') {
    return {
      visible: false,
      enabled: false,
      shadowed: false,
      role: role || null,
    };
  }

  const envEnabled = process.env.ENABLE_SOCIAL_SUITE === 'true';
  const unlocked = role === 'superadmin' || envEnabled || Boolean(socialSuiteEnabled);

  return {
    visible: true,
    enabled: unlocked,
    shadowed: !unlocked,
    role,
  };
}
