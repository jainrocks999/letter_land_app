import { PropsWithChildren } from 'react';
import {
  ActivityProProvider,
  ProfilesProvider,
  PurchaseProvider,
  RewardsProvider,
  SettingsProvider,
  ToastProvider,
} from '../contexts';

const AppProviders = ({ children }: PropsWithChildren) => {
  return (
    <ToastProvider>
      <PurchaseProvider>
      <SettingsProvider>
        <ProfilesProvider>
          <ActivityProProvider>
            <RewardsProvider>{children}</RewardsProvider>
          </ActivityProProvider>
        </ProfilesProvider>
      </SettingsProvider>
      </PurchaseProvider>
    </ToastProvider>
  );
};

export default AppProviders;
