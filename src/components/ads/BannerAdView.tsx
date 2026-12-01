import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import {
  BannerAd,
  BannerAdSize,
  TestIds,
} from 'react-native-google-mobile-ads';
import { rf } from '../../utils/responsive';
import appConfig from '../../../app.json';

const adsConfig = appConfig['react-native-google-mobile-ads'];

// Development me test ID, release me app.json wali real ID
const UNIT_ID = __DEV__
  ? TestIds.ADAPTIVE_BANNER
  : Platform.OS === 'ios'
  ? adsConfig.iosBannerUnitId
  : adsConfig.androidBannerUnitId;

const STRIP_HEIGHT = 50;

// Reserve the banner slot before the ad loads, so the screen layout does not
// jump the moment the ad arrives (worse on shorter iPhones).
const BANNER_SLOT_HEIGHT = rf(STRIP_HEIGHT) + rf(8);

interface BannerAdViewProps {
  // while locked, taps hit an invisible layer instead of the ad (parent gate)
  locked?: boolean;
  onLockedPress?: () => void;
  onAdClicked?: () => void;
}

const BannerAdView = ({
  locked = false,
  onLockedPress,
  onAdClicked,
}: BannerAdViewProps) => {
  const [adWidth, setAdWidth] = useState(0);

  return (
    <View
      style={styles.container}
      onLayout={event => {
        const width = Math.floor(event.nativeEvent.layout.width);
        if (width > 0) setAdWidth(width);
      }}
    >
      {adWidth > 0 && (
        <BannerAd
          unitId={UNIT_ID}
          size={BannerAdSize.INLINE_ADAPTIVE_BANNER}
          width={adWidth}
          maxHeight={rf(STRIP_HEIGHT)}
          requestOptions={{ requestNonPersonalizedAdsOnly: true }}
          onAdFailedToLoad={error =>
            console.warn('[ads] banner failed:', error)
          }
          onAdClicked={onAdClicked}
        />
      )}
      {adWidth > 0 && locked && (
        <Pressable
          style={styles.lockLayer}
          onPress={onLockedPress}
          accessibilityRole="button"
          accessibilityLabel="Ad. Grown-ups only"
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: BANNER_SLOT_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#00000014',
    zIndex: 1,
  },
  lockLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});

export default BannerAdView;
