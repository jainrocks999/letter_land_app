import { Product, ProductSubscription } from "react-native-iap";
import { IapKey } from "../../../config/iap";

export interface PurchaseContextValue{
    isPremium:boolean;
    connected:boolean;
    products:Product[];
    subscriptions:ProductSubscription[];
    busy:boolean;
    buy:(key:IapKey)=> Promise<void>;
    restore:()=>Promise<void>;
}