import mobileAds, {
  AdEventType,
  AdsConsent,
  AgeRestrictedTreatment,
  InterstitialAd,
  MaxAdContentRating,
  TestIds,
} from 'react-native-google-mobile-ads';
import appConfig from '../../app.json';
import { Platform } from 'react-native';
import PurchaseSevice from './purchase.service';

const adsConfig = appConfig['react-native-google-mobile-ads'];
const UNIT_ID = __DEV__
  ? TestIds.INTERSTITIAL
  : adsConfig.androidInterstitialUnitId;

let started = false;
let interstitial: InterstitialAd | null = null;
let listenersAttached = false;
let loaded = false;
let loading = false;
let showing = false;
let wantsShow = false;
let pendingAction: (() => void) | null = null;

let adsReady = false;

const AD_PROGRESS_THRESHOLDS = [30, 60, 90];
const shownProgressAds = new Map<string, Set<number>>();

export const initAds = async () => {
  if (started) return;
  started = true;

  try {
    const childDirected = adsConfig.childDirectedOnly === true;

    // Consent aur request config — initialize() se PEHLE
    await mobileAds().setRequestConfiguration({
      maxAdContentRating: childDirected
        ? MaxAdContentRating.G
        : MaxAdContentRating.PG,
      ageRestrictedTreatment: childDirected
        ? AgeRestrictedTreatment.CHILD
        : AgeRestrictedTreatment.UNSPECIFIED,
    });

    let canRequestAds = true;

    try {
      await AdsConsent.gatherConsent();
      canRequestAds = (await AdsConsent.getConsentInfo()).canRequestAds;
    } catch (error) {
      console.warn('[ads] consent check skipped:', error);
    }

    if (canRequestAds) {
      await mobileAds().initialize();
      adsReady = true;
    }
  } catch (error) {
    console.warn('[ads] init failed:', error);
  }
};

const ensureAd = () => {
  if (!interstitial) {
    interstitial = InterstitialAd.createForAdRequest(UNIT_ID, {
      requestNonPersonalizedAdsOnly: true,
    });
  }
  return interstitial;
};

const loadAd = () => {
  if (!interstitial || loading || loaded) return;
  loading = true;
  interstitial.load();
};

const flushPendingAction = () => {
  const action = pendingAction;
  pendingAction = null;
  wantsShow = false;
  showing = false;
  action?.();
};

const showLoadedAd = () => {
  if (!interstitial || !loaded || !wantsShow || showing) return;

  wantsShow = false;
  showing = true;

  try {
    interstitial.show().catch(error => {
      console.warn('[ads] interstitial show threw:', error);
      loaded = false;
      flushPendingAction();
      loadAd();
    });
  } catch (error) {
    console.warn('[ads] interstitial show threw:', error);
    loaded = false;
    flushPendingAction();
    loadAd();
  }
};

export const initInterstitial = () => {
  if (!adsReady) return;

  const ad = ensureAd();
  if (listenersAttached) {
    loadAd();
    return;
  }

  listenersAttached = true;

  ad.addAdEventListener(AdEventType.LOADED, () => {
    loading = false;
    loaded = true;
    showLoadedAd();
  });

  ad.addAdEventListener(AdEventType.ERROR, error => {
    console.warn('[ads] interstitial error:', error);
    loading = false;
    loaded = false;
    wantsShow = false;
    flushPendingAction();
  });

  ad.addAdEventListener(AdEventType.CLOSED, () => {
    loaded = false;
    flushPendingAction();
    loadAd();
  });
  loadAd();
};

export const showInterstitial = (onDone?: () => void) => {
  if (PurchaseSevice.isPremium()) {
    onDone?.();
    return;
  }
  if (Platform.OS === 'ios') {
    if (showNativeInterstitial) showNativeInterstitial();
    onDone?.();
    return;
  }
  if (!adsReady) {
    onDone?.();
    return;
  }

  const ad = ensureAd();

  if (showing) return;

  wantsShow = true;
  pendingAction = onDone ?? null;

  if (loaded) {
    showLoadedAd();
  } else {
    loadAd();
  }
};

/**
 * Activity progress 30 / 60 / 90 cross hone par ek baar interstitial dikhao.
 * Ek hi jump me multiple thresholds cross ho to bhi sirf ek ad.
 */
export const maybeShowProgressAd = (key: string, progress: number) => {
  if (PurchaseSevice.isPremium()) return;
  if (!adsReady) return;

  // activity dobara shuru hui to thresholds reset
  if (progress < AD_PROGRESS_THRESHOLDS[0]) {
    shownProgressAds.delete(key);
    return;
  }

  let reached = shownProgressAds.get(key);
  if (!reached) {
    reached = new Set<number>();
    shownProgressAds.set(key, reached);
  }

  const crossed = AD_PROGRESS_THRESHOLDS.filter(t => progress >= t);
  if (crossed.length === 0) return;

  const next = crossed.find(t => !reached.has(t));
  if (!next) return;

  crossed.forEach(t => reached.add(t));

  showInterstitial();
};

let completedStoryCount = 0;

/**
 * Har 2 story complete hone ke baad interstitial dikhao.
 */
export const maybeShowStoryCompletionAd = () => {
  if (PurchaseSevice.isPremium()) return;
  if (!adsReady) return;
  completedStoryCount += 1;
  if (completedStoryCount % 2 === 0) {
    showInterstitial();
  }
};

let showNativeInterstitial: (() => void) | null = null;
export const setNativeInterstitialHandler = (fn: () => void) => {
  showNativeInterstitial = fn;
};
