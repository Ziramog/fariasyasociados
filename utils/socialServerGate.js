import connectDB from '@/config/database';
import SiteConfig from '@/models/SiteConfig';
import { getSessionUser } from '@/utils/getSessionUser';
import { getSocialSuiteAccess } from '@/utils/socialFeatureGate';

/**
 * Resuelve en el servidor el acceso real a la Suite Social (rol + SiteConfig.socialSuiteEnabled).
 */
export async function resolveServerSocialAccess() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return { sessionUser: null, access: getSocialSuiteAccess(null) };
  }

  let socialSuiteEnabled = false;
  try {
    await connectDB();
    const config = await SiteConfig.findOne({}).select('socialSuiteEnabled').lean();
    socialSuiteEnabled = Boolean(config?.socialSuiteEnabled);
  } catch (err) {
    console.error('[socialFeatureGate] Error consultando SiteConfig:', err);
  }

  return {
    sessionUser,
    access: getSocialSuiteAccess(sessionUser, { socialSuiteEnabled }),
  };
}
