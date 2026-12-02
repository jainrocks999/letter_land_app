import { useCallback, useEffect, useMemo, useState } from 'react';
import PurchaseSevice from '../../../services/purchase.service';
import {
  ErrorCode,
  finishTransaction,
  getAvailablePurchases,
  Purchase,
  PurchaseError,
  useIAP,
} from 'react-native-iap';
import { ALL_SKUS, getSku, IapKey } from '../../../config/iap';
import { Alert, Platform } from 'react-native';
import { PurchaseContext } from './PurchaseContext';

const isPremiumSku = (sku?: string | null) => !!sku && ALL_SKUS.includes(sku);

const PurchaseProvider = ({ children }: { children: React.ReactNode }) => {
  const [isPremium, setIsPremium] = useState(PurchaseSevice.isPremium);
  const [busy, setBusy] = useState(false);

  const grantPremium = useCallback(() => {
    PurchaseSevice.setPremium(true);
    setIsPremium(true);
  }, []);

  const vertifyAndGrant = useCallback(
    async (purchase: Purchase) => {
      console.log(purchase,"venom...purchase")
      if (!isPremiumSku(purchase.productId)) return;
      if (purchase.purchaseState === 'pending') {
        Alert.alert(
          'Payment pending',
          'Ad-free will turn on as soon as your payment is complete.',
        );
        return;
      }
      if (purchase.purchaseState !== 'purchased') return;
        console.log(purchase.purchaseState,"venom....")
        console.log(purchase,"venom....")
      grantPremium();
      await finishTransaction({ purchase, isConsumable: false });
    },
    [grantPremium],
  );

  // Reads what this store account owns. Runs on launch and after restore:
  // re-grants premium (reinstall / new phone) and acknowledges any Android
  // purchase the app missed, because Play refunds unacknowledged ones in 3 days.
  const syncOwnedPurchases = useCallback(async (): Promise<boolean> => {
    const purchases = await getAvailablePurchases();
    const owned = purchases.filter(
      p => isPremiumSku(p.productId) && p.purchaseState === 'purchased',
    );
    if (owned.length === 0) return false;

    grantPremium();
    owned
      .filter(
        p =>
          Platform.OS === 'android' &&
          'isAcknowledgedAndroid' in p &&
          p.isAcknowledgedAndroid === false,
      )
      .forEach(p => {
        finishTransaction({ purchase: p, isConsumable: false }).catch(error =>
          console.warn('[iap] acknowledge failed', error),
        );
      });
    return true;
  }, [grantPremium]);


  const {
    connected,
    products,
    subscriptions,
    fetchProducts,
    requestPurchase,
    restorePurchases,
  } = useIAP({
    onPurchaseSuccess: purchase => {
      void vertifyAndGrant(purchase)
        .catch(error => {
          console.warn('[iap] grant failed', error);
        })
        .finally(() => {
          setBusy(false); // clear loader after success/failure handling
        });
    },
    onPurchaseError: (error: PurchaseError) => {
      setBusy(false);
      console.log(error,"skdsdjkslkdjskldjsljdldsjl")
      if (error.code === ErrorCode.UserCancelled) return;
      if (error.code === ErrorCode.PurchaseInProgress) return;
      Alert.alert('purchase failed', error.message);
    },
  });

  useEffect(() => {
    if (!connected) return;

    void fetchProducts({
      skus: [getSku('premiumLifetime')],
      type: 'in-app',
    }).catch(error => console.warn('[iap] fetch in-app failed', error));

    // void getAvailablePurchases().catch(error =>
    //   console.warn('[iap] getAvailablePurchases failed', error),
    // );
    void syncOwnedPurchases().catch(error =>
      console.warn('[iap] sync purchases failed', error),
    );
  }, [connected, fetchProducts, syncOwnedPurchases]);


  const buy = useCallback(
    async (key: IapKey) => {
      if (!connected) {
        Alert.alert(
          'Store not available',
          'Please check your internet connection and try again.',
        );
        return;
      }

      setBusy(true);
      try {
        await requestPurchase({
          type: 'in-app',
          request: {
            apple: { sku: getSku(key) },
            google: { skus: [getSku(key)] },
          },
        });
      } catch (error) {
        setBusy(false);
        console.warn('[iap] requestPurchase failed', error);
      }
    },
    [connected, requestPurchase],
  );

  const restore = useCallback(async () => {
    setBusy(true);
    try {
      await restorePurchases();
       const restored = await syncOwnedPurchases();
      Alert.alert(
        restored ? 'Purchase restored' : 'Nothing to restore',
        restored
          ? 'Ad-free is on again.'
          : 'No earlier purchase was found for this account.',
      );
    } catch (error) {
      console.warn('[iap] restore failed', error);
    } finally {
      setBusy(false);
    }
  }, [restorePurchases,syncOwnedPurchases]);

  // useEffect(() => {
  //   // restorePurchases() refreshes availablePurchases internally, so granted
  //   // premium here only happens after an explicit restore action.
  //   // const owned = availablePurchases.some(p => isPremiumSku(p.productId));

  //   // if (owned) grantPremium();
  //   const owned = availablePurchases.filter(
  //     p => isPremiumSku(p.productId) && p.purchaseState === 'purchased',
  //   );
  //   if (owned.length === 0) return;

  //   grantPremium();
  //   owned
  // .filter(
  //   p =>
  //     Platform.OS === 'android' &&
  //     'isAcknowledgedAndroid' in p &&
  //     p.isAcknowledgedAndroid === false,
  // )
  // .forEach(p => {
  //   finishTransaction({ purchase: p, isConsumable: false }).catch(error =>
  //     console.warn('[iap] acknowledge failed', error),
  //   );
  // });
  // }, [availablePurchases, grantPremium]);

  

  const value = useMemo(
    () => ({
      isPremium,
      connected,
      products,
      subscriptions,
      busy,
      buy,
      restore,
    }),
    [isPremium, connected, products, subscriptions, busy, buy, restore],
  );

  return (
    <PurchaseContext.Provider value={value}>
      {children}
    </PurchaseContext.Provider>
  );
};

export default PurchaseProvider;
