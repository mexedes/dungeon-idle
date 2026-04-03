/**
 * AdService — rewarded ad integration stub.
 *
 * Replace the body of watchRewardedAd() with the real SDK call when targeting
 * production (e.g. Google AdSense for Games, CrazyGames SDK, Unity Ads).
 * The rest of the game code only calls this interface, so swapping the SDK
 * requires changes only in this file.
 */

/** Simulated ad play duration in ms (replaced by real SDK callback in prod). */
const STUB_AD_DURATION_MS = 1500;

export class AdService {
  private static _loading = false;

  /** True while an ad is currently being watched (prevents double-triggers). */
  static get isLoading(): boolean {
    return AdService._loading;
  }

  /**
   * Show a rewarded ad and resolve when the reward should be granted.
   * Resolves `true` on success, `false` if the ad was skipped or failed.
   */
  static watchRewardedAd(): Promise<boolean> {
    if (AdService._loading) return Promise.resolve(false);
    AdService._loading = true;

    // Stub: simulate ad play with a short delay.
    return new Promise(resolve => {
      setTimeout(() => {
        AdService._loading = false;
        resolve(true);
      }, STUB_AD_DURATION_MS);
    });
  }
}
