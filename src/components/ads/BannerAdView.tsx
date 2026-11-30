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
      style={{
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 4,
      }}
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
          style={StyleSheet.absoluteFill}
          onPress={onLockedPress}
          accessibilityRole="button"
          accessibilityLabel="Ad. Grown-ups only"
        />
      )}
    </View>
  );
};

export default BannerAdView;
