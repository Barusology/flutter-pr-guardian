import { view } from '@forge/bridge';

/**
 * Reads the Marketplace license context supplied by Forge.
 *
 * Forge only includes context.license for paid apps running in production.
 * In development, custom environments, and free apps the property is absent,
 * so those environments must continue to work while the app is being tested.
 */
export async function getLicenseState() {
  const context = await view.getContext();

  return {
    // Treat an absent license object as allowed outside production. An explicit
    // false value is the signal that a production installation is unlicensed.
    licensed: context?.license?.active !== false,
  };
}
