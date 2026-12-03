import React, { memo, useCallback, useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  LinearTransition,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import { rf } from '../../utils/responsive';

// ─── Theme ──────────────────────────────────────────────────────────

const FONTS = {
  bold: 'Fredoka-Bold',
  medium: 'Fredoka-Medium',
};

const SUNSET = {
  gradient: ['#FFB13B', '#FF6A3D', '#FF3D8B'],
  thanksGradient: ['#34C46A', '#1FA85A', '#0F8F6E'],
  accent: '#FF5A3D',
  thanksAccent: '#1FA85A',
  cta: '#E8432F',
  ctaBase: '#FFC7B0',
  iconBase: '#FFD2B8',
  thanksIconBase: '#C6F0D5',
  tag: '#C2275E',
  subtitle: '#FFF1E8',
  note: '#FFE3D6',
};

const GOLD = {
  gradient: ['#FFD23F', '#FFA51F'],
  base: '#C67A00',
  icon: '#E08A00',
  title: '#1E1557',
  sub: '#5A3A00',
  bubble: 'rgba(255,255,255,0.35)',
};

const WHITE = '#FFFFFF';
const BUBBLE = 'rgba(255,255,255,0.18)';
const SHINE_COLORS = ['rgba(255,255,255,0)', 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0)'];

// ─── Sizes & timing ─────────────────────────────────────────────────

const ICON_TILE = rf(58);
const CTA_HEIGHT = rf(50);
const CTA_DEPTH = rf(5);
const SHINE_WIDTH = rf(46);

const SHINE_PAUSE_MS = 3500;
const SHINE_SWEEP_MS = 900;
const TWINKLE_MS = 900;
const TWINKLE_PAUSE_MS = 3000;
const THANKS_DURATION_MS = 3000;

const circle = (size: number) => ({ width: size, height: size, borderRadius: size / 2 });
const centered = { alignItems: 'center', justifyContent: 'center' } as const;

// ─── Section ────────────────────────────────────────────────────────

type Props = {
  isAdFree: boolean;
  justPurchased: boolean;
  onThanksDone: () => void;
  onBuyPress: () => void; // opens the parental gate, never the purchase directly
  onRestorePress?: () => void;
  price?: string;         // localized store price, e.g. "₹299"
  buying?: boolean;
  kidName?: string;
};

export default function AdFreeSection({
  isAdFree,
  justPurchased,
  onThanksDone,
  onBuyPress,
  onRestorePress,
  price,
  buying,
  kidName,
}: Props) {
  const reduceMotion = useReducedMotion();

  // Right after purchase isAdFree is already true, so keep the banner
  // on screen until the parent taps "Awesome!".
  const showBadge = isAdFree && !justPurchased;

  // Both states stay mounted; only opacity changes, so the switch cannot
  // unmount native views (which can crash Fabric mid-transaction).
  const badgeOpacity = useSharedValue(showBadge ? 1 : 0);
  const bannerOpacity = useSharedValue(showBadge ? 0 : 1);

  useEffect(() => {
    if (reduceMotion) {
      badgeOpacity.value = showBadge ? 1 : 0;
      bannerOpacity.value = showBadge ? 0 : 1;
      return;
    }

    const config = { duration: 320, easing: Easing.inOut(Easing.cubic) };
    badgeOpacity.value = withTiming(showBadge ? 1 : 0, config);
    bannerOpacity.value = withTiming(showBadge ? 0 : 1, config);
  }, [showBadge, reduceMotion, badgeOpacity, bannerOpacity]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
    transform: [
      { scale: interpolate(badgeOpacity.value, [0, 1], [0.94, 1]) },
      { translateY: interpolate(badgeOpacity.value, [0, 1], [12, 0]) },
    ],
  }));
  const bannerStyle = useAnimatedStyle(() => ({
    opacity: bannerOpacity.value,
    transform: [
      { scale: interpolate(bannerOpacity.value, [0, 1], [0.98, 1]) },
      { translateY: interpolate(bannerOpacity.value, [0, 1], [6, 0]) },
    ],
  }));

  return (
    <Animated.View layout={LinearTransition.duration(320)}>
      <Animated.View
        pointerEvents={showBadge ? 'auto' : 'none'}
        style={[
          showBadge ? undefined : styles.stateOverlay,
          badgeStyle,
        ]}
      >
        <AdFreeBadge />
      </Animated.View>
      <Animated.View
        pointerEvents={showBadge ? 'none' : 'auto'}
        style={[
          showBadge ? styles.stateOverlay : undefined,
          bannerStyle,
        ]}
      >
        <GoAdFreeBanner
          justPurchased={justPurchased}
          kidName={kidName}
          price={price}
          loading={buying}
          onBuyPress={onBuyPress}
          onRestorePress={onRestorePress}
          onDone={onThanksDone}
        />
      </Animated.View>
    </Animated.View>
  );
}

// ─── Buy banner / thank-you card ────────────────────────────────────

type BannerProps = {
  justPurchased: boolean;
  kidName?: string;
  price?: string;
  loading?: boolean;
  onBuyPress: () => void;
  onRestorePress?: () => void;
  onDone: () => void;
};

function GoAdFreeBanner({ justPurchased, kidName, price, loading, onBuyPress, onRestorePress, onDone }: BannerProps) {
  const reduceMotion = useReducedMotion();
  const twinkle = useSharedValue(reduceMotion ? 1 : 0.4);
  const scale = useSharedValue(1);
  const thanksProgress = useSharedValue(justPurchased ? 1 : 0);

  const ctaLoading = justPurchased ? false : !!loading;
  // Sparkle twinkle, loops forever
  useEffect(() => {
    if (reduceMotion) return;
    twinkle.value = withRepeat(
      withSequence(
        withTiming(1, { duration: TWINKLE_MS }),
        withTiming(0.4, { duration: TWINKLE_MS }),
        withDelay(TWINKLE_PAUSE_MS, withTiming(0.4, { duration: 0 })),
      ),
      -1,
    );
    return () => cancelAnimation(twinkle);
  }, [reduceMotion, twinkle]);

  // Pop when the card turns into the thank-you state
  useEffect(() => {
    if (!justPurchased || reduceMotion) return;
    scale.value = withSequence(
      withTiming(0.9, { duration: 0 }),
      withSpring(1, { damping: 10, stiffness: 140 }),
    );
  }, [justPurchased, reduceMotion, scale]);

  // Smoothly crossfade the buy and thank-you states (colors + content)
  useEffect(() => {
    if (reduceMotion) {
      thanksProgress.value = justPurchased ? 1 : 0;
      return;
    }
    thanksProgress.value = withTiming(justPurchased ? 1 : 0, {
      duration: 380,
      easing: Easing.inOut(Easing.cubic),
    });
  }, [justPurchased, reduceMotion, thanksProgress]);

  // Always call the latest onDone without restarting the timer on re-renders
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  // Auto-dismiss the thank-you card (skipped when a screen reader is on,
  // so those parents get as long as they need)
  useEffect(() => {
    if (!justPurchased) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    AccessibilityInfo.isScreenReaderEnabled().then(enabled => {
      if (cancelled || enabled) return;
      timer = setTimeout(() => onDoneRef.current(), THANKS_DURATION_MS);
    });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [justPurchased]);

  const sparkleStyle = useAnimatedStyle(() => ({ opacity: twinkle.value }));
  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const thanksGradientStyle = useAnimatedStyle(() => ({
    opacity: thanksProgress.value,
  }));
  const buyContentStyle = useAnimatedStyle(() => ({
    opacity: 1 - thanksProgress.value,
    transform: [{ translateY: interpolate(thanksProgress.value, [0, 1], [0, -10]) }],
  }));
  const thanksContentStyle = useAnimatedStyle(() => ({
    opacity: thanksProgress.value,
    transform: [{ translateY: interpolate(thanksProgress.value, [0, 1], [10, 0]) }],
  }));
  const buyExtrasStyle = useAnimatedStyle(() => ({
    opacity: 1 - thanksProgress.value,
    maxHeight: interpolate(thanksProgress.value, [0, 1], [200, 0]),
  }));

  const a11yLabel = justPurchased
    ? "You're ad-free! Tap to continue."
    : `Go ad-free. Remove ads${price ? ` for ${price}` : ''}. Parent check required.`;

  return (
    <Pressable
      onPress={justPurchased ? onDone : onBuyPress}
      disabled={ctaLoading}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      // accessibilityState={{ busy: !!loading, disabled: !!loading }}
        accessibilityState={{ busy: ctaLoading, disabled: ctaLoading }}
    >
      {({ pressed }) => (
        <Animated.View style={[styles.bannerWrap, cardStyle]}>
          <View style={styles.banner}>
            <LinearGradient
              colors={SUNSET.gradient}
              locations={[0, 0.5, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Animated.View style={[StyleSheet.absoluteFill, thanksGradientStyle]}>
              <LinearGradient
                colors={SUNSET.thanksGradient}
                locations={[0, 0.5, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            <View style={{ padding: rf(15) }}>
              <View style={[styles.bubble, styles.bannerBubbleBig]} />
              <View style={[styles.bubble, styles.bannerBubbleSmall]} />
              <Animated.View style={[styles.sparkle, sparkleStyle]}>
                <FontAwesome6 name="star" iconStyle="solid" size={rf(18)} color={WHITE} />
              </Animated.View>
              <FontAwesome6
                name="star"
                iconStyle="solid"
                size={rf(10)}
                color="rgba(255,255,255,0.7)"
                style={styles.sparkleSmall}
              />

              <Animated.View layout={LinearTransition.duration(380)}>
                <Animated.View
                  pointerEvents={justPurchased ? 'none' : 'auto'}
                  style={[justPurchased ? styles.stateOverlay : undefined, buyContentStyle]}
                >
                  <BuyContent />
                </Animated.View>
                <Animated.View
                  pointerEvents={justPurchased ? 'auto' : 'none'}
                  style={[
                    justPurchased ? undefined : styles.stateOverlay,
                    thanksContentStyle,
                  ]}
                >
                  <ThanksContent kidName={kidName} active={justPurchased} />
                </Animated.View>
              </Animated.View>

              <CtaButton
                label={justPurchased ? 'Awesome!' : `Remove ads${price ? ` · ${price}` : ''}`}
                showArrow={!justPurchased}
                loading={ctaLoading}
                pressed={pressed}
              />

              <Animated.View
                pointerEvents={justPurchased ? 'none' : 'auto'}
                style={[styles.buyExtras, buyExtrasStyle]}
              >
                <View style={styles.note}>
                  <FontAwesome6 name="lock" iconStyle="solid" size={rf(11)} color={SUNSET.note} />
                  <Text style={styles.noteText}>Quick parent check first</Text>
                </View>

                {onRestorePress && (
                  <Pressable
                    onPress={event => {
                      event.stopPropagation();
                      onRestorePress();
                    }}
                    disabled={ctaLoading}
                    accessibilityRole="button"
                    accessibilityLabel="Restore previous purchases"
                    style={({ pressed: restorePressed }) => [
                      styles.restoreButton,
                      restorePressed && styles.restoreButtonPressed,
                    ]}
                  >
                    <Text style={styles.restoreButtonText}>Restore Purchases</Text>
                  </Pressable>
                )}
              </Animated.View>
            </View>
          </View>
        </Animated.View>
      )}
    </Pressable>
  );
}

const BuyContent = memo(function BuyContent() {
  return (
    <>
      <View style={styles.row}>
        <View style={styles.iconBase}>
          <View style={styles.iconTile}>
            <NoAdsIcon size={rf(40)} color={SUNSET.accent} />
          </View>
        </View>
        <View style={styles.flex}>
          <View style={styles.tag}>
            <Text style={styles.tagText}>One-time · all kids</Text>
          </View>
          <Text style={styles.title}>Go ad-free!</Text>
        </View>
      </View>
      <Text style={styles.subtitle}>No banners, no distractions. Just learning.</Text>
    </>
  );
});

const ThanksContent = memo(function ThanksContent({
  kidName,
  active,
}: {
  kidName?: string;
  active?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const wiggle = useSharedValue(0);

  // Runs when the thank-you state becomes visible (it stays mounted hidden).
  useEffect(() => {
    if (!active || reduceMotion) return;
    wiggle.value = withDelay(
      350,
      withSequence(
        withTiming(-12, { duration: 120 }),
        withTiming(12, { duration: 120 }),
        withTiming(-8, { duration: 100 }),
        withTiming(0, { duration: 100 }),
      ),
    );
  }, [active, reduceMotion, wiggle]);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wiggle.value}deg` }] }));
  const who = kidName ? `${kidName}'s` : "your kids'";

  return (
    <>
      <Animated.View style={[styles.thanksIcon, iconStyle]}>
        <FontAwesome6 name="face-grin-stars" iconStyle="solid" size={rf(32)} color={SUNSET.thanksAccent} />
      </Animated.View>
      <Text style={styles.thanksTitle}>You're ad-free!</Text>
      <Text style={styles.thanksSub}>
        Thanks for supporting {who} learning. Ads are gone on every screen.
      </Text>
    </>
  );
});

type CtaProps = { label: string; showArrow: boolean; loading?: boolean; pressed: boolean };

function CtaButton({ label, showArrow, loading, pressed }: CtaProps) {
  return (
    <View style={[styles.ctaBase, !showArrow && { backgroundColor: SUNSET.thanksIconBase }]}>
      <View style={[styles.cta, pressed && styles.ctaPressed]}>
        <View style={[styles.ctaLabelRow, loading && styles.hidden]}>
          <Text style={[styles.ctaText, !showArrow && { color: SUNSET.thanksAccent }]}>
            {label}
          </Text>
          <View style={showArrow ? undefined : styles.hidden}>
            <FontAwesome6 name="arrow-right" iconStyle="solid" size={rf(16)} color={SUNSET.cta} />
          </View>
        </View>
        <View style={[styles.ctaSpinner, !loading && styles.hidden]} pointerEvents="none">
          <ActivityIndicator color={SUNSET.cta} />
        </View>
      </View>
    </View>
  );
}

function NoAdsIcon({ size, color }: { size: number; color: string }) {
  return (
    <View style={[centered, { width: size, height: size }]}>
      <FontAwesome6 name="rectangle-ad" iconStyle="solid" size={size * 0.5} color={color} />
      <FontAwesome6 name="ban" iconStyle="solid" size={size} color={color} style={styles.absolute} />
    </View>
  );
}

// ─── Ad-free badge ──────────────────────────────────────────────────

function AdFreeBadge() {
  const reduceMotion = useReducedMotion();
  const width = useSharedValue(0);
  const shine = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    shine.value = withRepeat(
      withSequence(
        withDelay(
          SHINE_PAUSE_MS,
          withTiming(1, { duration: SHINE_SWEEP_MS, easing: Easing.inOut(Easing.quad) }),
        ),
        withTiming(0, { duration: 0 }),
      ),
      -1,
    );
    return () => cancelAnimation(shine);
  }, [reduceMotion, shine]);

  const shineStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(shine.value, [0, 1], [-SHINE_WIDTH * 2, width.value + SHINE_WIDTH]) },
      { rotate: '18deg' },
    ],
  }));

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      width.value = e.nativeEvent.layout.width;
    },
    [width],
  );

  return (
    <View
      style={styles.badgeBase}
      accessible
      accessibilityLabel="Ad-free is on for all kids on every screen"
    >
      <LinearGradient
        colors={GOLD.gradient}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.badge}
        onLayout={onLayout}
      >
        <View style={styles.cardSection}>

        <View style={[styles.bubble, styles.badgeBubble]} />
        <View style={styles.badgeIcon}>
          <FontAwesome6 name="crown" iconStyle="solid" size={rf(28)} color={GOLD.icon} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.badgeTitle}>Ad-free is on</Text>
          <Text style={styles.badgeSub}>All kids · every screen</Text>
        </View>
        <FontAwesome6 name="heart" iconStyle="solid" size={rf(18)} color={GOLD.title} />

        <Animated.View style={[styles.shine, shineStyle]}>
          <LinearGradient
            colors={SHINE_COLORS}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
            />
        </Animated.View>
            </View>
      </LinearGradient>
    </View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  absolute: { position: 'absolute' },
  bubble: { position: 'absolute', backgroundColor: BUBBLE },

  // Banner
  bannerWrap: { marginVertical: rf(10) },
  banner: { borderRadius: rf(22), overflow: 'hidden' },
  bannerBubbleBig: { ...circle(rf(140)), right: -rf(40), top: -rf(50) },
  bannerBubbleSmall: { ...circle(rf(70)), right: rf(70), bottom: -rf(30) },
  sparkle: { position: 'absolute', right: rf(16), top: rf(14) },
  sparkleSmall: { position: 'absolute', right: rf(52), top: rf(34) },
  iconBase: {
    width: ICON_TILE,
    height: ICON_TILE + rf(3),
    borderRadius: rf(16),
    backgroundColor: SUNSET.iconBase,
    marginRight: rf(12),
  },
  iconTile: {
    ...centered,
    width: ICON_TILE,
    height: ICON_TILE,
    borderRadius: rf(16),
    backgroundColor: WHITE,
  },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: WHITE,
    borderRadius: rf(20),
    paddingHorizontal: rf(10),
    paddingVertical: rf(3),
    marginBottom: rf(4),
  },
  tagText: { fontFamily: FONTS.bold, color: SUNSET.tag, fontSize: rf(13) },
  title: { fontFamily: FONTS.bold, color: WHITE, fontSize: rf(28) },
  subtitle: { fontFamily: FONTS.medium, color: SUNSET.subtitle, fontSize: rf(15), marginTop: rf(10) },
  note: { ...centered, flexDirection: 'row', marginTop: rf(8), gap: rf(4) },
  noteText: { fontFamily: FONTS.medium, color: SUNSET.note, fontSize: rf(12) },

  // Keeps views alive while hidden, avoiding a Fabric unmount crash.
  hidden: { display: 'none' },

  // Crossfade helpers: the inactive state is overlaid so it keeps no layout.
  stateOverlay: { position: 'absolute', left: 0, right: 0, top: 0 },
  buyExtras: { overflow: 'hidden' },

  ctaLabelRow: { flexDirection: 'row', alignItems: 'center', gap: rf(6) },
  ctaSpinner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    ...centered,
  },

  // Restore
  restoreButton: {
    alignSelf: 'center',
    marginTop: rf(10),
    paddingVertical: rf(6),
    paddingHorizontal: rf(14),
    borderRadius: rf(18),
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  restoreButtonPressed: {
    backgroundColor: 'rgba(255,255,255,0.32)',
  },
  restoreButtonText: {
    fontFamily: FONTS.medium,
    color: WHITE,
    fontSize: rf(13),
    textDecorationLine: 'underline',
  },

  // Thank-you state
  thanksIcon: {
    ...circle(rf(64)),
    ...centered,
    alignSelf: 'center',
    backgroundColor: WHITE,
    borderBottomWidth: rf(3),
    borderBottomColor: SUNSET.thanksIconBase,
    marginBottom: rf(10),
  },
  thanksTitle: { fontFamily: FONTS.bold, color: WHITE, fontSize: rf(24), textAlign: 'center' },
  thanksSub: {
    fontFamily: FONTS.medium,
    color: SUNSET.subtitle,
    fontSize: rf(14),
    textAlign: 'center',
    marginTop: rf(4),
    marginBottom: rf(14),
    paddingHorizontal: rf(8),
  },

  // CTA
  ctaBase: {
    marginTop: rf(14),
    paddingBottom: CTA_DEPTH,
    borderRadius: CTA_HEIGHT / 2,
    backgroundColor: SUNSET.ctaBase,
  },
  cta: {
    ...centered,
    flexDirection: 'row',
    gap: rf(6),
    height: CTA_HEIGHT,
    borderRadius: CTA_HEIGHT / 2,
    backgroundColor: WHITE,
  },
  ctaPressed: { transform: [{ translateY: CTA_DEPTH }] },
  ctaText: { fontFamily: FONTS.bold, color: SUNSET.cta, fontSize: rf(17) },

  // Badge
  badgeBase: {
    borderRadius: rf(18),
    backgroundColor: GOLD.base,
    paddingBottom: rf(4),
    marginVertical: rf(10),
  },
  badge: {
    borderRadius: rf(18),
    overflow: 'hidden',
  },
  cardSection:{
     flexDirection: 'row',
    alignItems: 'center',
    padding: rf(15)
  },
  badgeBubble: { ...circle(rf(80)), right: -rf(20), top: -rf(32), backgroundColor: GOLD.bubble },
  badgeIcon: {
    ...centered,
    width: rf(55),
    height: rf(55),
    borderRadius: rf(12),
    backgroundColor: WHITE,
    marginRight: rf(12),
  },
  badgeTitle: { fontFamily: FONTS.bold, color: GOLD.title, fontSize: rf(20) },
  badgeSub: { fontFamily: FONTS.medium, color: GOLD.sub, fontSize: rf(14), marginTop: 1 },
  shine: {
    position: 'absolute',
    top: -rf(20),
    bottom: -rf(20),
    left: 0,
    width: SHINE_WIDTH,
    pointerEvents: 'none',
  },
});