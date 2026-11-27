import { useCallback, useEffect, useState } from 'react';
import { Platform, Alert } from 'react-native';
import {
  initConnection,
  endConnection,
  getSubscriptions,
  requestSubscription,
  purchaseUpdatedListener,
  purchaseErrorListener,
  finishTransaction,
  ProductPurchase,
  PurchaseError,
} from 'react-native-iap';
import { useMatrixClient } from './useMatrixClient';
import { usePremium } from './usePremium';

// Product ID must match exactly what's created in App Store Connect
export const PREMIUM_PRODUCT_ID = 'com.asphalon.mobile.premium.monthly';

type IAPState = {
  purchasing: boolean;
  purchase: () => Promise<void>;
};

export function useAppleIAP(): IAPState {
  const mx = useMatrixClient();
  const { refresh: refreshPremium } = usePremium();
  const [purchasing, setPurchasing] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;

    let purchaseUpdateSub: ReturnType<typeof purchaseUpdatedListener> | null = null;
    let purchaseErrorSub: ReturnType<typeof purchaseErrorListener> | null = null;

    initConnection()
      .then(() => {
        purchaseUpdateSub = purchaseUpdatedListener(async (purchase: ProductPurchase) => {
          const receipt = purchase.transactionReceipt;
          if (!receipt) return;

          try {
            // Send receipt to our backend for verification + premium activation
            const userId = mx?.getUserId();
            const token = (mx as any)?.getAccessToken?.();
            const res = await fetch('https://asphalon.com/api/v1/payment/apple/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ receipt, userId }),
            });

            if (res.ok) {
              await finishTransaction({ purchase, isConsumable: false });
              refreshPremium();
              Alert.alert('Welcome to Premium!', 'Your subscription is now active.');
            } else {
              const err = await res.json().catch(() => ({}));
              Alert.alert('Verification Failed', err?.error || 'Please contact support.');
            }
          } catch {
            Alert.alert('Error', 'Could not activate subscription. Please try again.');
          } finally {
            setPurchasing(false);
          }
        });

        purchaseErrorSub = purchaseErrorListener((error: PurchaseError) => {
          setPurchasing(false);
          if ((error as any).code !== 'E_USER_CANCELLED') {
            Alert.alert('Purchase Error', error.message || 'Something went wrong.');
          }
        });
      })
      .catch(() => {});

    return () => {
      purchaseUpdateSub?.remove();
      purchaseErrorSub?.remove();
      endConnection();
    };
  }, [mx, refreshPremium]);

  const purchase = useCallback(async () => {
    if (Platform.OS !== 'ios') return;
    setPurchasing(true);
    try {
      // Fetch available subscriptions first
      const products = await getSubscriptions({ skus: [PREMIUM_PRODUCT_ID] });
      if (!products || products.length === 0) {
        Alert.alert('Not Available', 'Subscription product not found. Please try again later.');
        setPurchasing(false);
        return;
      }
      await requestSubscription({ sku: PREMIUM_PRODUCT_ID });
      // Result handled in purchaseUpdatedListener
    } catch (err: any) {
      if (err?.code !== 'E_USER_CANCELLED') {
        Alert.alert('Purchase Error', err?.message || 'Could not start purchase.');
      }
      setPurchasing(false);
    }
  }, []);

  return { purchasing, purchase };
}
