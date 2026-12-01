import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ListRenderItem,
  Image,
  Platform,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ROUTES } from '../../app/navigation/routeNames';
import { StackRouteProps } from '../../types/navigation.types';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ActivityCard } from '../home/data/home.data';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { alphabetData, LetterCardType } from './data/learning.data';
import CustomButton from '../../components/customButton/CustomButton';
import { wp, rf, isTablet } from '../../utils/responsive';
import useCompactLayout from '../../hooks/useCompactLayout';
import { styles } from './Learning.styles';
import TTSService from '../../services/tts.service';
import TTSEventService from '../../services/ttsEvents.service';
import CustomTopbar from '../../components/customTopbar/CustomTopbar';
import ScreenHeadingSection from '../../components/screenHeadingSection/ScreenHeadingSection';
import AnimatedSwitcher from '../../components/animatedSwitcher/AnimatedSwitcher';
import SuccessModal from '../../components/customModal/CustomModel';
import useActivityProContext from '../../app/contexts/activityProgress/useActivityProgress';
import { ActivitiesKey } from '../../services/mmkv.service';
import useActivityRewards from '../../hooks/useActivityRewards';
import { REWARD_POINTS } from '../../config/constants';
const LearningScreen: React.FC = () => {
  const route = useRoute<StackRouteProps<typeof ROUTES.LEARNING>>();
  const navigation = useNavigation();
  const { data } = route.params;
  const { updateProgress } = useActivityProContext();
  const { addStars, rewardComplete, startNewRound } = useActivityRewards(data);
  const learnedRef = useRef<Set<number>>(new Set([0]));
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isNext, setIsNext] = useState<boolean>(true);
  const [isSpeaking, setSpeaking] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);

  const current = alphabetData[currentIndex];
  const progress = Math.round(((currentIndex + 1) / alphabetData.length) * 100);
  const tablet = isTablet();

// Larger elements are compacted based on the banner height, without using a ScrollView.
// The scale remains 1 on iPad/Android, keeping the layout unchanged.
  const { scale: layoutScale, rv, onLayout } = useCompactLayout();

  useEffect(() => {
    TTSEventService.addListeners({
      onStart: () => setSpeaking(true),
      onFinish: () => setSpeaking(false),
      onCancel: () => setSpeaking(false),
    });
  }, []);

  useEffect(() => {
    TTSService.speak(`${current.letter} is for ${current.word}`);
  }, [current]);

  const handleNext = () => {
    if (currentIndex < alphabetData.length - 1) {
      const nextIndex = currentIndex + 1;
      if (!learnedRef.current.has(nextIndex)) {
        learnedRef.current.add(nextIndex);
        addStars(REWARD_POINTS.LEARN_LETTER);
      }
      setIsNext(true);
      setCurrentIndex(nextIndex);
    } else {
      rewardComplete();
      setShowSuccessModal(true);
      TTSService.stop();
      TTSService.speak('Great job! You learned all the letters!');
    }
  };
  const handlePrev = () => {
    if (currentIndex > 0) {
      setIsNext(false);
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleRestart = () => {
    startNewRound();
    learnedRef.current = new Set([0]);
    setShowSuccessModal(false);
    setCurrentIndex(0);
    setIsNext(true);
  };

  const handlePlay = () => {
    TTSService.speak(`${current.letter} is for ${current.word}`);
  };

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.container,
        {
          backgroundColor: `${data.lightColor}33`,
          justifyContent: 'space-between',
        },
      ]}
    >
      <CustomTopbar data={data} progress={progress} />

      <ScreenHeadingSection
        heading={data.cardTitle}
        subText="Learn letters with Buddy! - tap, listen, and repeat!"
        scale={layoutScale}
      />

      <AnimatedSwitcher animatedKey={currentIndex} isNext={isNext}>
        <Animated.View
          entering={FadeIn.duration(250)}
          exiting={FadeOut.duration(150)}
          style={[
            {
              borderColor: data.darkColor,
              backgroundColor: `${data.lightColor}66`,
            },
            styles.lettersCard,
            { marginVertical: rv(15), paddingBottom: rv(15) },
          ]}
        >
          <View style={[{ paddingHorizontal: rf(15) }, styles.rowSpacebetween]}>
            <View style={styles.rowCenter}>
              <Text
                style={[
                  styles.letterText,
                  { fontSize: rv(tablet ? 110 : 140) },
                ]}
              >
                {current.letter}
              </Text>
              <Text
                style={[
                  styles.letterText,
                  {
                    fontSize: rv(tablet ? 90 : 100),
                    bottom: -rv(10),
                    left: -rf(10),
                  },
                ]}
              >
                {current.letter.toLowerCase()}
              </Text>
            </View>
            <Text
              style={[
                styles.emojiContainer,
                {
                  fontSize: rv(tablet ? 90 : 100),
                  lineHeight: rv(tablet ? 120 : 170),
                },
              ]}
            >
              {current.emoji}
            </Text>
          </View>

          <View style={[{ paddingHorizontal: rf(15) }, styles.rowSpacebetween]}>
            <Text style={styles.wordText}>
              {`${current.letter} is for ${current.word}`}
            </Text>

            <TouchableOpacity
              style={[{ backgroundColor: data.darkColor }, styles.playBtn]}
              onPress={handlePlay}
            >
              <View
                style={[
                  styles.rowCenter,
                  styles.btnWrapper,
                  { backgroundColor: data.lightColor },
                ]}
              >
                <FontAwesome6
                  name={isSpeaking ? 'volume-high' : 'play'}
                  iconStyle="solid"
                  size={rf(18)}
                  color={data.midColor}
                />
              </View>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </AnimatedSwitcher>

      <View
        style={[
          styles.charecterSection,
          styles.rowSpacebetween,
          { borderColor: data.darkColor, padding: rv(15) },
        ]}
      >
        <View style={{ gap: rf(10), flex: 2 }}>
          <View style={[styles.rowCenter, styles.actionStatusSection]}>
            <FontAwesome6
              name="circle"
              iconStyle="solid"
              size={rf(8)}
              color="#e85216"
            />
            <Text
              style={[styles.subText, { color: '#e85216', fontSize: rf(10) }]}
            >
              Buddy is {isSpeaking ? 'Speaking' : 'Listing'}...
            </Text>
          </View>
          <View style={styles.wordContainer}>
            <Text
              style={[
                styles.letterText,
                { fontSize: rf(30), color: data.darkColor },
              ]}
            >
              {current.word}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.imgContainer,
            {
              height: rv(tablet ? 120 : 100),
              marginBottom: rv(22),
            },
          ]}
        >
          <Image
            source={
              isSpeaking
                ? require('../../assets/images/character/speaking.gif')
                : require('../../assets/images/character/standing.gif')
            }
            style={styles.img}
          />
          <Text style={styles.imgTitle}>Learning Buddy</Text>
        </View>
      </View>

      <View style={[styles.letterSliderSection, { marginVertical: rv(10) }]}>
        <Text
          style={[
            styles.subText,
            styles.letterSliderTitleText,
            { paddingTop: rv(15) },
          ]}
        >
          Pick an Alphabets
        </Text>
        <AlphabetsLetterSlider
          data={data}
          currentIndex={currentIndex}
          setCurrentIndex={setCurrentIndex}
          setIsNext={setIsNext}
          scale={layoutScale}
        />
      </View>

      <View
        style={[
          styles.rowSpacebetween,
          styles.buttonsRow,
          { marginBottom: rv(10) },
        ]}
      >
        <CustomButton
          width={isTablet() ? '48%' : wp(45)}
          bottomBorderColor="#d84d16ce"
          colors={['#e8b59e', '#e8b59e']}
          onPress={handlePrev}
          padding={rv(12)}
          paddingBottom={rv(9)}
          btnRadius={rf(15)}
        >
          <View style={styles.rowCenter}>
            <FontAwesome6
              name="chevron-left"
              iconStyle="solid"
              size={rf(20)}
              color="#d84d16ce"
              style={[{ backgroundColor: '#d84d1645' }, styles.btnIcon]}
            />
            <Text
              style={[
                { color: '#d84d16ad' },
                styles.btnText,
                { paddingVertical: Platform.OS === 'ios' ? rv(15) : 0 },
              ]}
            >
              Previous
            </Text>
          </View>
        </CustomButton>

        <CustomButton
          width={isTablet() ? '48%' : wp(45)}
          bottomBorderColor="#d84e16"
          colors={['#ff7b38', '#ff6425']}
          onPress={handleNext}
          padding={rv(12)}
          paddingBottom={rv(9)}
          btnRadius={rf(15)}
        >
          <View style={styles.rowCenter}>
            <Text
              style={[
                { color: '#fff' },
                styles.btnText,
                { paddingVertical: Platform.OS === 'ios' ? rv(15) : 0 },
              ]}
            >
              Next
            </Text>
            <FontAwesome6
              name="chevron-right"
              iconStyle="solid"
              size={rf(20)}
              color="#fff"
              style={[{ backgroundColor: '#ffffff66' }, styles.btnIcon]}
            />
          </View>
        </CustomButton>
      </View>

      <SuccessModal
        visible={showSuccessModal}
        title="🎉 Alphabet Master!"
        message="Awesome job! You learned all A to Z letters with buddy!"
        onRestart={handleRestart}
        onClose={() => {
          updateProgress({
            key: data.navigate?.toLowerCase() as ActivitiesKey,
            progress: progress,
          });
          setShowSuccessModal(false);
          navigation.goBack();
        }}
        characterImage={require('../../assets/images/character/yay.gif')}
      />
    </View>
  );
};

export default LearningScreen;

interface AlphabetsLetterSlider {
  data: ActivityCard;
  currentIndex: number;
  setCurrentIndex: (index: number) => void;
  setIsNext: (isNext: boolean) => void;
  scale: number;
}

const AlphabetsLetterSlider: React.FC<AlphabetsLetterSlider> = ({
  data,
  currentIndex,
  setCurrentIndex,
  setIsNext,
  scale,
}) => {
  const flatListRef = useRef<FlatList>(null);
  const rv = (size: number) => rf(size * scale);

  useEffect(() => {
    flatListRef.current?.scrollToIndex({
      index: currentIndex,
      animated: true,
      viewOffset: 0.5,
    });
  }, [currentIndex]);

  const handleOnPress = (index: number) => {
    if (currentIndex !== index) {
      setCurrentIndex(index);
      setIsNext(index > currentIndex);
    }
  };

  const renderItem: ListRenderItem<LetterCardType> = ({ item, index }) => {
    const isActive: boolean = currentIndex === index;
    return (
      <TouchableOpacity
        style={[
          {
            backgroundColor: `${data.midColor}${isActive ? '80' : '66'}`,
            borderColor: isActive ? data.midColor : 'transparent',
            marginLeft: index === 0 ? rf(10) : 0,
            marginRight: index === alphabetData.length - 1 ? rf(10) : 0,
          },
          styles.lettersListItem,
          { width: rv(50), height: rv(50) },
          styles.rowCenter,
        ]}
        onPress={() => handleOnPress(index)}
      >
        <Text
          style={[
            styles.letterText,
            { color: data.midColor, fontSize: rv(25) },
          ]}
        >
          {item.letter}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <FlatList
      ref={flatListRef}
      data={alphabetData}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={(_, index) => index.toString()}
      contentContainerStyle={[
        styles.lettersList,
        { gap: rv(10), paddingVertical: rv(15) },
      ]}
      scrollEventThrottle={16}
      renderItem={renderItem}
    />
  );
};
