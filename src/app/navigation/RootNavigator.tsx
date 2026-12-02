import {
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../../features/splash/SplashScreen';
import OnBoardingScreen from '../../features/onBoarding/OnBoardingScreen';
import HomeScreen from '../../features/home/HomeScreen';
import CreateProfileScreen from '../../features/createProfile/CreateProfileScreen';
import LearningScreen from '../../features/learning/LearningScreen';
import { RootStackParamList } from './types';
import { ROUTES } from './routeNames';
import TracingScreen from '../../features/tracing/TracingScreen';
import SearchingScreen from '../../features/searching/SearchingScreen';
import MatchingScreen from '../../features/matching/MatchingScreen';
import FeedingScreen from '../../features/feeding/FeedingScreen';
import FillingLetterScreen from '../../features/filling/FillingLetterScreen';
import RewardsScreen from '../../features/rewards/RewardsScreen';
import ParentDashboardScreen from '../../features/parentDashboard/ParentDashboardScreen';
import MusicService from '../../services/music.service';
import SpellWordsScreen from '../../features/spellWords/SpellWordsScreen';
import BingoScreen from '../../features/bingo/BingoScreen';
import StoryTellingListScreen from '../../features/storytelling/StoryTellingListScreen';
import StoryTellingReadScreen from '../../features/storytelling/StoryTellingReadScreen';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import BannerAdView from '../../components/ads/BannerAdView';
import { setNativeInterstitialHandler } from '../../services/ads.service';
import NativeInterstitialAd from '../../components/ads/NativeInterstitialAd';
import ParentGateModal from '../../components/parentGateModal/ParentGateModal';
import useToast from '../contexts/toast/useToast';
import { usePurchase } from '../contexts';

const ACTIVITY_ROUTES: string[] = [
  ROUTES.LEARNING,
  ROUTES.TRACING,
  ROUTES.FEEDING,
  ROUTES.SEARCHING,
  ROUTES.MATCHING,
  ROUTES.FILLING,
  ROUTES.SPELLING,
  ROUTES.BINGO,
  ROUTES.STORYTELLINGLIST,
  ROUTES.STORYTELLINGREAD,
];

const BANNER_ROUTES: string[] = [
  ROUTES.HOME,
  ROUTES.REWARDS,
  ROUTES.PARENT_DASHBOARD,
  ...ACTIVITY_ROUTES,
];

// iOS Kids Category: ad taps leave the app, so they sit behind the parent gate.
// After the gate the banner stays tappable for one click or this long.
const BANNER_UNLOCK_MS = 30 * 1000;

const RootNavigator = () => {
  const [showBanner, setShowBanner] = useState(false);
  const [nativeAdVisible, setNativeAdVisible] = useState(false);
  const [bannerGateVisible, setBannerGateVisible] = useState(false);
  const [bannerUnlocked, setBannerUnlocked] = useState(false);
  const { showToast } = useToast();
  const {isPremium} = usePurchase();

  const Stack = createNativeStackNavigator<RootStackParamList>();
  const navigationRef = useNavigationContainerRef<RootStackParamList>();

  useEffect(() => {
    setNativeInterstitialHandler(() => setNativeAdVisible(true));
  }, []);

  useEffect(() => {
    if (isPremium) setNativeAdVisible(false);
  }, [isPremium]);

  useEffect(() => {
    if (!bannerUnlocked) return;
    const timer = setTimeout(() => setBannerUnlocked(false), BANNER_UNLOCK_MS);
    return () => clearTimeout(timer);
  }, [bannerUnlocked]);

  const handleBannerGateConfirm = () => {
    setBannerGateVisible(false);
    setBannerUnlocked(true);
    showToast('Unlocked! Tap the ad again to open it.', '🔓');
  };

  const syncRoute = () => {
    const routeName = navigationRef.getCurrentRoute()?.name;
    MusicService.setTrack(
      routeName && ACTIVITY_ROUTES.includes(routeName) ? 'activity' : 'home',
    );
    setShowBanner(!!routeName && BANNER_ROUTES.includes(routeName));
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={syncRoute}
      onStateChange={syncRoute}
    >
      <View style={{ flex: 1 }}>
        <Stack.Navigator
          initialRouteName={ROUTES.SPLASH}
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name={ROUTES.SPLASH} component={SplashScreen} />
          <Stack.Screen name={ROUTES.ONBOARDING} component={OnBoardingScreen} />
          <Stack.Screen
            name={ROUTES.CREATE_PROFILE}
            component={CreateProfileScreen}
          />
          <Stack.Screen name={ROUTES.HOME} component={HomeScreen} />
          <Stack.Screen name={ROUTES.LEARNING} component={LearningScreen} />
          <Stack.Screen name={ROUTES.TRACING} component={TracingScreen} />
          <Stack.Screen name={ROUTES.FEEDING} component={FeedingScreen} />
          <Stack.Screen name={ROUTES.SEARCHING} component={SearchingScreen} />
          <Stack.Screen name={ROUTES.MATCHING} component={MatchingScreen} />
          <Stack.Screen name={ROUTES.FILLING} component={FillingLetterScreen} />
          <Stack.Screen name={ROUTES.SPELLING} component={SpellWordsScreen} />
          <Stack.Screen name={ROUTES.REWARDS} component={RewardsScreen} />
          <Stack.Screen name={ROUTES.BINGO} component={BingoScreen} />
          <Stack.Screen
            name={ROUTES.STORYTELLINGLIST}
            component={StoryTellingListScreen}
          />
          <Stack.Screen
            name={ROUTES.STORYTELLINGREAD}
            component={StoryTellingReadScreen}
          />
          <Stack.Screen
            name={ROUTES.PARENT_DASHBOARD}
            component={ParentDashboardScreen}
          />
        </Stack.Navigator>
        {showBanner && !isPremium && (
          <BannerAdView
            locked={Platform.OS === 'ios' && !bannerUnlocked}
            onLockedPress={() => setBannerGateVisible(true)}
            onAdClicked={() => setBannerUnlocked(false)}
          />
        )}
        <ParentGateModal
          visible={bannerGateVisible}
          message="Ads open a website or the App Store. Ask a grown-up to solve this:"
          onConfirm={handleBannerGateConfirm}
          onCancel={() => setBannerGateVisible(false)}
        />
        {Platform.OS === 'ios' && (
          <NativeInterstitialAd
            visible={nativeAdVisible && !isPremium}
            onClose={() => setNativeAdVisible(false)}
          />
        )}
      </View>
    </NavigationContainer>
  );
};

export default RootNavigator;
