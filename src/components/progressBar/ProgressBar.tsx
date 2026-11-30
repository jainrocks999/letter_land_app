import { StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { rf } from '../../utils/responsive';

const ProgressBar = ({
  progress,
  bgColor,
}: {
  progress: number;
  bgColor?: string;
}) => {
  const safeProgress = Number.isFinite(progress) ? progress : 0;
  const clampedPercent = Math.max(0, Math.min(safeProgress, 100));

  return (
    <View style={[styles.container, { backgroundColor: bgColor || '#e7e7e7' }]}>
      <View style={[styles.fill, { width: `${clampedPercent}%` }]}>
        <LinearGradient
          colors={['#8BE15A', '#49C92C']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.gradient}
        />
      </View>
    </View>
  );
};

export default ProgressBar;

const styles = StyleSheet.create({
  container: {
    height: rf(15),
    borderRadius: 20,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  gradient: { flex: 1, borderRadius: 20 },
});
