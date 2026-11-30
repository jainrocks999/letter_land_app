import {
  NativeAd,
  NativeAdView,
  NativeAsset,
  NativeAssetType,
  NativeMediaView,
  TestIds,
} from 'react-native-google-mobile-ads';
import appConfig from '../../../app.json';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const adsConfig = appConfig['react-native-google-mobile-ads'];
const UNIT_ID = __DEV__ ? TestIds.NATIVE : adsConfig.iosNativeUnitId;
const CLOSE_COUNTDOWN_SECONDS = 5;

const NativeInterstitialAd: React.FC<Props> = ({ visible, onClose }) => {
  const [nativeAd, setNatvieAd] = useState<NativeAd | null>(null);
  const [showCloseButton, setShowCloseButton] = useState(false);
  const [countdown, setCountdown] = useState(CLOSE_COUNTDOWN_SECONDS);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (Platform.OS !== 'ios' || !visible) return;

    let mounted = true;
    let loadedAd: NativeAd | null = null;
    setShowCloseButton(false);
    setCountdown(CLOSE_COUNTDOWN_SECONDS);

    NativeAd.createForAdRequest(UNIT_ID, {
      requestNonPersonalizedAdsOnly: true,
    })
      .then(ad => {
        loadedAd = ad;
        if (mounted) setNatvieAd(ad);
        else ad.destroy();
      })
      .catch(err => {
        console.warn('[ads] native interstitial load failed:', err);
        onCloseRef.current();
      });

    return () => {
      mounted = false;
      loadedAd?.destroy();
      setNatvieAd(null);
      setShowCloseButton(false);
      setCountdown(CLOSE_COUNTDOWN_SECONDS);
    };
  }, [visible]);

  useEffect(() => {
    if (!visible || !nativeAd) return;

    setShowCloseButton(false);
    setCountdown(CLOSE_COUNTDOWN_SECONDS);

    let remaining = CLOSE_COUNTDOWN_SECONDS;
    const interval = setInterval(() => {
      remaining -= 1;
      setCountdown(Math.max(remaining, 0));

      if (remaining <= 0) {
        clearInterval(interval);
        setShowCloseButton(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [visible, nativeAd]);

  if (Platform.OS !== 'ios' || !visible || !nativeAd) return null;

  return (
    <Modal
      visible
      transparent={false}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {showCloseButton ? (
          <Pressable
            style={styles.closeBtn}
            onPress={() => onCloseRef.current()}
            hitSlop={12}
          >
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        ) : (
          <View style={styles.countdownBadge} pointerEvents="none">
            <Text style={styles.countdownText}>Close in {countdown}s</Text>
          </View>
        )}

        <NativeAdView nativeAd={nativeAd} style={styles.card}>
          <View style={styles.adBadge}>
            <Text style={styles.adBadgeText}>Ad</Text>
          </View>

          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text style={styles.headline}>{nativeAd.headline}</Text>
          </NativeAsset>

          <NativeMediaView style={styles.media} resizeMode="contain" />

          {nativeAd.body ? (
            <NativeAsset assetType={NativeAssetType.BODY}>
              <Text style={styles.body}>{nativeAd.body}</Text>
            </NativeAsset>
          ) : null}

          {nativeAd.advertiser ? (
            <NativeAsset assetType={NativeAssetType.ADVERTISER}>
              <Text style={styles.advertiser}>{nativeAd.advertiser}</Text>
            </NativeAsset>
          ) : null}

          <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
            <Pressable style={styles.cta}>
              <Text style={styles.ctaText}>{nativeAd.callToAction ?? 'Learn more'}</Text>
            </Pressable>
          </NativeAsset>
        </NativeAdView>
      </View>
    </Modal>
  );
};

const styles= StyleSheet.create({
    container:{flex:1,backgroundColor:'#fff',padding:16, justifyContent:'center'},
    closeBtn:{position:'absolute',top:50,right:20,zIndex:10,paddingHorizontal:14,paddingVertical:8,backgroundColor:'#fff',borderRadius:18},
    closeText:{fontSize:16,fontWeight:'700',color:'#222'},
    countdownBadge:{position:'absolute',top:50,right:20,zIndex:10,paddingHorizontal:12,paddingVertical:8,backgroundColor:'#fff',borderRadius:18},
    countdownText:{fontSize:14,fontWeight:'700',color:'#222'},
    card:{flex:1,justifyContent:'center'},
    adBadge:{alignSelf:'flex-start',backgroundColor:'#f5c518',paddingHorizontal:8,paddingVertical:2,borderRadius:4,marginBottom:12},
    adBadgeText:{fontSize:12,fontWeight:'700',color:'#222'},
    headline: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  media: { width: '100%', height: 280, marginBottom: 16 },
  body: { fontSize: 16, color: '#444', marginBottom: 8 },
  advertiser: { fontSize: 14, color: '#666', marginBottom: 16 },
  cta: { backgroundColor: '#1a73e8', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})

export default NativeInterstitialAd;