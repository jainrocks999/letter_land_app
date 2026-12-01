import { View, Text, Pressable } from 'react-native';
import React, { useEffect, useState } from 'react';
import { StackRouteProps } from '../../types/navigation.types';
import { ROUTES } from '../../app/navigation/routeNames';
import { useNavigation, useRoute } from '@react-navigation/native';
import { styles } from './Searching.styles';
import CustomTopbar from '../../components/customTopbar/CustomTopbar';
import ScreenHeadingSection from '../../components/screenHeadingSection/ScreenHeadingSection';
import { generateQuestionsUpgrade } from '../../utils/searchingHelper';
import { SearchQuestionType } from '../../types/search.types';
import TTSEventService from '../../services/ttsEvents.service';
import TTSService from '../../services/tts.service';
import CharacterFeedback from '../../components/characterAnimation/CharacterFeedback';
import SadEmojiAnimation from '../../components/characterAnimation/SadEmojiAnimation';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6/static';
import { praiseMessages, tryAgainMessages } from '../../utils/helperData';
import SuccessModal from '../../components/customModal/CustomModel';
import useActivityRewards from '../../hooks/useActivityRewards';
import useActivityProContext from '../../app/contexts/activityProgress/useActivityProgress';
import { ActivitiesKey } from '../../services/mmkv.service';
import { isTablet, rf } from '../../utils/responsive';
import useCompactLayout from '../../hooks/useCompactLayout';

const SearchingScreen = () => {
  const route = useRoute<StackRouteProps<typeof ROUTES.SEARCHING>>();
  const navigation = useNavigation();
  const { data } = route.params;
  const { updateProgress } = useActivityProContext();
  const { rewardCorrect, rewardWrong, rewardComplete, startNewRound } =
    useActivityRewards(data);

  const [questions] = useState<SearchQuestionType[]>(() =>
    generateQuestionsUpgrade(false, 3),
  );
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [questionAsk, setQuestionAsk] = useState<string>('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);

  const currentQues = questions[currentIndex];
  const screenProgress = Math.round(
    ((currentIndex + 1) / questions.length) * 100,
  );
  const { scale: layoutScale, rv, onLayout } = useCompactLayout();

  useEffect(() => {
    TTSEventService.addListeners({
      onStart: () => setIsSpeaking(true),
      onFinish: () => setIsSpeaking(false),
      onCancel: () => setIsSpeaking(false),
    });
    TTSService.setSpeechRate(0.4);
  }, []);

  useEffect(() => {
    const text = getQuestionText(currentQues);
    if (!text) return;
    setQuestionAsk(text);
    TTSService.speak(text);
  }, [currentQues]);

  const getQuestionText = (question: SearchQuestionType): string => {
    const letter = question.target.letter;
    const texts = [
      `Find the small letter of ${letter}.`,
      `Can you find the lowercase letter of ${letter}?`,
      `Which one is the small letter of ${letter}?`,
      `Pick the small letter that matches ${letter}.`,
      `Can you spot the lowercase ${letter}?`,
      `Find the lowercase version of ${letter}!`,
    ];
    return texts[Math.floor(Math.random() * texts.length)];
  };

  const handleOnPress = (letter: string) => {
    setSelectedOption(letter);
    if (letter === currentQues.target.letter.toLowerCase()) {
      TTSService.speak(
        praiseMessages[Math.floor(Math.random() * praiseMessages.length)],
      );
      setIsCorrect(true);
      rewardCorrect();
      setTimeout(() => {
        setIsCorrect(null);
        setSelectedOption(null);
        handleCorrectAnswer();
      }, 2000);
    } else {
      TTSService.speak(
        tryAgainMessages[Math.floor(Math.random() * praiseMessages.length)],
      );
      setIsCorrect(false);
      rewardWrong();
      setTimeout(() => {
        setSelectedOption(null);
        setIsCorrect(null);
      }, 3000);
    }
  };

  const handleCorrectAnswer = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      rewardComplete();
      setShowSuccessModal(true);
      TTSService.stop();
      TTSService.speak('Great job! You found all the correct letters!');
    }
  };

  const handlePlay = () => {
    if (!isSpeaking) {
      TTSService.speak(questionAsk);
    }
  };

  const handleRestart = () => {
    startNewRound();
    setShowSuccessModal(false);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsCorrect(null);
  };

  return (
    <View
     onLayout={onLayout}
      style={[styles.container, { backgroundColor: `${data.lightColor}22`,gap: rv(18) }]}
    >
      <CustomTopbar data={data} progress={screenProgress} />
      <ScreenHeadingSection
        style={styles.headingSection}
        heading={data.cardTitle}
        subText="Search for the correct letter with Buddy! Tap and improve your letter recognition!"
        scale={layoutScale}
      />

      <View
        style={[
          styles.challengeInfoContainer,
          {
            backgroundColor: `${data.darkColor}33`,
            borderColor: data.darkColor,
          },
        ]}
      >
        <Text
          style={[
            styles.badgeText,
            { backgroundColor: data.midColor, color: data.lightColor },
          ]}
        >
          {currentQues?.activity} Challenge
        </Text>
        <Text style={[styles.normalHeadingText, { color: data.midColor }]}>
          {`Find "${currentQues?.target.letter}" and make Buddy smile!`}
        </Text>
      </View>
      <View style={styles.playArea}>
        <CharacterFeedback
          colors={data}
          selectedOption={selectedOption}
          isCorrect={isCorrect}
          isSpeaking={isSpeaking}
          styles={styles.charImg}
        />
        {isCorrect === false && <SadEmojiAnimation />}
        <Pressable
          onPress={handlePlay}
          style={({ pressed }) => [
            styles.playBtn,
            {
              opacity: pressed ? 0.6 : 1,
              borderColor: data.darkColor,
            },
          ]}
        >
          <FontAwesome6
            name={isSpeaking ? 'volume-high' : 'play'}
            iconStyle="solid"
            size={rf(18)}
            color={data.darkColor}
          />
        </Pressable>
        <Text style={[styles.questionText, { color: data.darkColor,fontSize: rv(25), }]}>
          {questionAsk}
        </Text>
        <View style={styles.optionsContianer}>
          {currentQues.options.map((option, index) => {
            const optionText = option.data.letter.toLowerCase();
            const isSelected = selectedOption === optionText;

            return (
              <Pressable
                key={index.toString()}
                disabled={isCorrect !== null}
                onPress={() => {
                  handleOnPress(optionText);
                }}
                style={({ pressed }) => [
                  styles.optionBtn,
                  {
                    opacity: pressed ? 0.6 : 1,
                    borderColor: !isSelected
                      ? data.darkColor
                      : isCorrect
                      ? '#0d7024'
                      : '#bbbaba',
                    backgroundColor: !isSelected
                      ? `${data.lightColor}66`
                      : isCorrect
                      ? '#28a745'
                      : '#e7e5e5',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.optionTxt,
                    {
                      color: !isSelected
                        ? data.darkColor
                        : isCorrect
                        ? '#0d7024'
                        : '#bbbaba',
                    },
                  ]}
                >
                  {optionText}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <SuccessModal
        visible={showSuccessModal}
        title="🎉 Found 'Em All!"
        message="Great job! You found all the matching small letters correctly!"
        onRestart={handleRestart}
        onClose={() => {
          updateProgress({
            key: data.navigate?.toLowerCase() as ActivitiesKey,
            progress: screenProgress,
          });
          setShowSuccessModal(false);
          navigation.goBack();
        }}
        characterImage={require('../../assets/images/character/yay.gif')}
      />
    </View>
  );
};

export default SearchingScreen;
