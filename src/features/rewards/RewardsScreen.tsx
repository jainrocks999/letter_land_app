import React, { useRef, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import useRewardsContext from '../../app/contexts/rewards/useRewards';
import useToast from '../../app/contexts/toast/useToast';
import ProgressBar from '../../components/progressBar/ProgressBar';
import TTSService from '../../services/tts.service';
import { REWARD_POINTS } from '../../config/constants';
import { StickerType, stickersData, trophiesData } from './data/rewards.data';
import { styles } from './Rewards.styles';
import ScreenHeadingSection from '../../components/screenHeadingSection/ScreenHeadingSection';
import CustomButton from '../../components/customButton/CustomButton';
import {
  activityData,
  Castle,
  getRequiredStickers,
  getStickersToUnlock,
  isActivityLocked,
} from '../home/data/home.data';
import { StackNavigationProps } from '../../types/navigation.types';
import { ROUTES } from '../../app/navigation/routeNames';
import StickerSlot, { SlotRect, StickerStatus } from './components/StickerSlot';
import CollectStickerOverlay from './components/CollectStickerOverlay';
import LevelUnlockedModal from '../../components/levelUnlockedModal/LevelUnlockedModal';
import MusicService from '../../services/music.service';
import { isTablet, rf } from '../../utils/responsive';
import { usePortraitInsets } from '../../utils/orientation';

interface CollectingState {
  sticker: StickerType;
  target: SlotRect;
  overlaySize: { width: number; height: number };
}

const RewardsScreen = () => {
  const navigation =
    useNavigation<StackNavigationProps<typeof ROUTES.REWARDS>>();
  const { rewards, collectSticker } = useRewardsContext();
  const { showToast } = useToast();
  const containerRef = useRef<View>(null);
  const [collecting, setCollecting] = useState<CollectingState | null>(null);
  const [landedId, setLandedId] = useState<string | null>(null);
  // level waiting to be celebrated once the sticker animation finishes
  const [pendingUnlock, setPendingUnlock] = useState<Castle | null>(null);
  const [unlockedLevel, setUnlockedLevel] = useState<Castle | null>(null);
  const insets = usePortraitInsets();

  const table=isTablet()

  // cheapest sticker that is still missing from the book
  const nextSticker = stickersData.find(
    sticker => !rewards.unlockedStickers.includes(sticker.id),
  );
  const nextProgress = nextSticker
    ? (rewards.stars / nextSticker.cost) * 100
    : 100;
  const canCollectNext = !!nextSticker && rewards.stars >= nextSticker.cost;

  const getStickerStatus = (sticker: StickerType): StickerStatus => {
    if (rewards.unlockedStickers.includes(sticker.id)) return 'collected';
    return rewards.stars >= sticker.cost ? 'ready' : 'locked';
  };

  const handleStickerPress = (
    sticker: StickerType,
    status: StickerStatus,
    rect: SlotRect,
  ) => {
    if (status === 'locked') {
      // TTSService.speak(
      //   `You need ${sticker.cost - rewards.stars} more stars for the ${
      //     sticker.name
      //   }. Keep playing!`,
      // );
      return;
    }
    const collectedBefore = rewards.unlockedStickers.length;
    containerRef.current?.measureInWindow((x, y, width, height) => {
      if (!collectSticker(sticker.id)) return;
      // a sticker can open the level that needs exactly this many stickers
      const newlyUnlocked = activityData.find(
        castle =>
          !!castle.innerCard.navigate &&
          getRequiredStickers(castle.innerCard) === collectedBefore + 1,
      );
      if (newlyUnlocked) setPendingUnlock(newlyUnlocked);
      setLandedId(null);
      MusicService.playEffect('getReward');
      setCollecting({
        sticker,
        target: { ...rect, x: rect.x - x, y: rect.y - y },
        overlaySize: { width, height },
      });
      // TTSService.speak(`Yay! You collected the ${sticker.name} sticker!`);
    });
  };

  const handleStickerLanded = () => {
    setLandedId(collecting?.sticker.id ?? null);
    setCollecting(null);
    if (pendingUnlock) {
      setUnlockedLevel(pendingUnlock);
      setPendingUnlock(null);
    }
  };

  const handleTrophyPress = (trophyId: string) => {
    // if (rewards.trophies.includes(trophyId)) {
    //   TTSService.speak(`Hooray! You won the ${title} trophy!`);
    //   return;
    // }
    const card = activityData.find(
      castle => castle.innerCard.navigate?.toLowerCase() === trophyId,
    )?.innerCard;
    if (!card?.navigate) return;
    // the trophy room must not be a shortcut around the level lock
    const collectedStickers = rewards.unlockedStickers.length;
    if (isActivityLocked(card, collectedStickers)) {
      const remaining = getStickersToUnlock(card, collectedStickers);
      const stickerWord = remaining === 1 ? 'sticker' : 'stickers';
      showToast(
        `Collect ${remaining} more ${stickerWord} to unlock ${card.cardTitle}`,
        '🔒',
      );
      TTSService.speak(
        `This level is locked. Collect ${remaining} more ${stickerWord} to unlock ${card.cardTitle}.`,
      );
      return;
    }
    navigation.navigate(card.navigate, { data: card });
  };

  const earnTips = [
    {
      icon: (
        <FontAwesome6
          name="circle-check"
          size={rf(table ? 30 : 24)}
          color="#22C55E"
          iconStyle="regular"
        />
      ),
      text: 'Right answer',
      points: REWARD_POINTS.CORRECT,
    },
    {
      icon: (
        <FontAwesome6
          name="fire"
          iconStyle="solid"
          size={rf(table ? 30 : 24)}
          color="#FF6A22"
        />
      ),
      text: `${REWARD_POINTS.COMBO_EVERY} in a row`,
      points: REWARD_POINTS.COMBO_BONUS,
    },
    {
      icon: (
        <FontAwesome6
          name="flag"
          size={rf(table ? 30 : 24)}
          color="#A8487E"
          iconStyle="regular"
        />
      ),
      text: 'Finish',
      points: REWARD_POINTS.ACTIVITY_COMPLETE,
    },
  ] as const;

  return (
    <View ref={containerRef} collapsable={false} style={styles.container}>
      <View style={[styles.topbar,{paddingTop: insets.top}]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <FontAwesome6 name="xmark" iconStyle="solid" size={rf(30)} />
        </TouchableOpacity>

        <View
          style={{
            backgroundColor: '#F6E7C8',
            padding: rf(10),
            borderColor: '#c08a25',
            borderWidth: 2,
            borderBottomWidth: rf(8),
            borderRadius: rf(12),
            marginVertical: rf(6),
          }}
        >
          <FontAwesome6
            name="trophy"
            iconStyle="solid"
            size={rf(22)}
            color={'#c08a25'}
          />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <ScreenHeadingSection
          heading="Treasure Room"
          subText="Collect stars with bubby! Learn, play, and unlock fun rewards!"
        />

        <View style={styles.heroCard}>
          <View style={styles.flexRow}>
            <View style={[styles.cardBadgets, styles.flexRow]}>
              <FontAwesome6
                name="star"
                iconStyle="solid"
                size={rf(15)}
                color={'#c08a25'}
              />
              <Text style={styles.tipText}>{rewards.stars} Stars</Text>
            </View>
            <View style={styles.cardBadgets}>
              <Text style={styles.tipText}>
                Sticker ({rewards.unlockedStickers.length}/{stickersData.length}
                )
              </Text>
            </View>
          </View>
          <View style={[styles.flexRow, { justifyContent: 'space-between' }]}>
            <View style={styles.starContainer}>
              <Text style={[styles.heroStar, { alignSelf: 'center' }]}>⭐</Text>
            </View>
            <Text style={[styles.heroSubText, styles.heroMessage]}>
              {!nextSticker
                ? 'You collected every sticker! You are a superstar!'
                : canCollectNext
                ? `You have enough stars! Tap ${nextSticker.name} in your sticker book!`
                : `${nextSticker.cost - rewards.stars} more stars for ${
                    nextSticker.name
                  }!`}
            </Text>
            <View style={[styles.heroCircle, styles.heroNextSticker]}>
              <Text
                style={[styles.heroNextEmoji, !canCollectNext && styles.faded]}
              >
                {nextSticker?.emoji ?? '🏆'}
              </Text>
            </View>
          </View>
          <ProgressBar progress={nextProgress} bgColor="#ffffffcc" />
        </View>

        <View style={styles.whiteCard}>
          <Text
            style={[
              styles.secondryText,
              { textAlign: 'center', paddingBottom: 15 },
            ]}
          >
            How to earn stars
          </Text>
          <View style={styles.flexRow}>
            {earnTips.map(tip => (
              <View key={tip.text} style={styles.tipChip}>
                {tip.icon}
                <Text
                  style={[styles.tipText, table && { fontSize: rf(16) }]}
                >
                  {tip.text}
                </Text>
                <Text style={styles.pointsText}>+{tip.points}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.sectionTitle}>🏆 My Trophies</Text>
        <View
          style={[
            styles.flexRowSpeaceBtwn,
            { rowGap: table ? rf(18) : rf(10) },
          ]}
        >
          {trophiesData.map(activity => {
            const isEarned = rewards.trophies.includes(activity.id);
            return (
              <TouchableOpacity
                key={activity.id}
                activeOpacity={0.8}
                onPress={() => handleTrophyPress(activity.id)}
                style={[
                  styles.trophyCard,
                  {
                    backgroundColor: `${activity.lightColor}66`,
                    borderColor: activity.midColor,
                  },
                ]}
              >
                {!isEarned && (
                  <View style={styles.trophiesLockIcon}>
                    <FontAwesome6
                      name="lock"
                      iconStyle="solid"
                      size={rf(14)}
                      color={activity.darkColor}
                    />
                  </View>
                )}
                <Text style={{ fontSize: rf(table ? 25 : 22) }}>{activity.icon}</Text>
                <Text
                  style={[
                    styles.pointsText,
                    { color: activity.darkColor, fontSize: rf(14) },
                  ]}
                >
                  {activity.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={styles.flexRowSpeaceBtwn}>
          <Text style={styles.sectionTitle}>📒 Sticker Book</Text>
          <Text style={[styles.tipText, styles.stickerBugetText]}>
            {rewards.unlockedStickers.length}/{stickersData.length}
          </Text>
        </View>

        <View
          style={[
            styles.whiteCard,
            styles.flexRowSpeaceBtwn,
            { rowGap: 10, marginBottom: 20 },
          ]}
        >
          {stickersData.map(sticker => (
            <StickerSlot
              key={sticker.id}
              sticker={sticker}
              status={getStickerStatus(sticker)}
              isFlying={collecting?.sticker.id === sticker.id}
              justLanded={landedId === sticker.id}
              disabled={!!collecting}
              onPress={handleStickerPress}
            />
          ))}
        </View>
        <CustomButton
          width={'auto'}
          bottomBorderColor={'#d84e16'}
          colors={['#ff7b38', '#ff6425']}
          onPress={() => navigation.goBack()}
          padding={rf(table? 15 : 12)}
          paddingBottom={rf(9)}
          btnRadius={15}
        >
          <View style={styles.buttonContent}>
            <Text style={styles.buttonText}>{'Keep playing'}</Text>
            <FontAwesome6
              name={'chevron-right'}
              iconStyle="solid"
              size={rf(18)}
              color="#fff"
              style={styles.buttonIcon}
            />
          </View>
        </CustomButton>
      </ScrollView>

      {collecting && (
        <CollectStickerOverlay
          key={collecting.sticker.id}
          sticker={collecting.sticker}
          target={collecting.target}
          overlaySize={collecting.overlaySize}
          onLanded={handleStickerLanded}
        />
      )}

      <LevelUnlockedModal
        visible={!!unlockedLevel}
        level={unlockedLevel}
        onClose={() => setUnlockedLevel(null)}
      />
    </View>
  );
};

export default RewardsScreen;
