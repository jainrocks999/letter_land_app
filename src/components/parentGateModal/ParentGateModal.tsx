import React from 'react';
import { StyleSheet, View } from 'react-native';
import StageModal from '../stageModal/StageModal';
import ParentGate from '../settingsModal/components/ParentGate';
import { rf } from '../../utils/responsive';

interface ParentGateModalProps {
  visible: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

// standalone parent gate for anything that leaves the app (ads, App Store links)
const ParentGateModal: React.FC<ParentGateModalProps> = ({
  visible,
  message,
  onConfirm,
  onCancel,
}) => {
  return (
    <StageModal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <ParentGate
            message={message}
            onConfirm={onConfirm}
            onCancel={onCancel}
          />
        </View>
      </View>
    </StageModal>
  );
};

export default ParentGateModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '88%',
    maxWidth: 420,
    backgroundColor: '#f4eee2',
    borderColor: '#d9a441',
    borderWidth: 2,
    borderBottomWidth: rf(10),
    borderRadius: rf(30),
    padding: rf(20),
  },
});
