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
import { Alert } from 'react-native';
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
      if (!isPremiumSku(purchase.productId)) return;

      grantPremium();
      await finishTransaction({ purchase, isConsumable: false });
    },
    [grantPremium],
  );

  const {
    connected,
    products,
    subscriptions,
    availablePurchases,
    fetchProducts,
    requestPurchase,
    restorePurchases,
  } = useIAP({
    onPurchaseSuccess: purchase => {
      void vertifyAndGrant(purchase).catch(error => {
        console.warn('[iap] grant failed', error);
      }) .finally(() => {
        setBusy(false); // clear loader after success/failure handling
      });
    },
    onPurchaseError: (error: PurchaseError) => {
      setBusy(false);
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

    void getAvailablePurchases().catch(error =>
      console.warn('[iap] getAvailablePurchases failed', error),
    );
  }, [connected, fetchProducts, getAvailablePurchases]);

  useEffect(() => {
    // restorePurchases() refreshes availablePurchases internally, so granted
    // premium here only happens after an explicit restore action.
    const owned = availablePurchases.some(p => isPremiumSku(p.productId));

    if (owned) grantPremium();
  }, [availablePurchases, grantPremium]);

  const buy = useCallback(
    async (key: IapKey) => {
      if (!connected) return;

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

  const restore=useCallback(async()=>{
    setBusy(true);
    try {
        await restorePurchases();
    } catch (error) {
        console.warn('[iap] restore failed',error);
    }finally{
        setBusy(false);
    }
  },[restorePurchases]);

  const value=useMemo(
    ()=>({
        isPremium,
        connected,
        products,
        subscriptions,
        busy,
        buy,
        restore

    }),
  [isPremium,connected,products,subscriptions,busy,buy,restore],);

  return (
    <PurchaseContext.Provider value={value}>
        {children}
    </PurchaseContext.Provider>
  )
};

export default PurchaseProvider;
