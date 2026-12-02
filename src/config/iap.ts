import { Platform } from "react-native";

export const IAP_IDS={
    premiumLifetime:{
        ios:'com.eflashapps.eletter.adfree.lifetime',
        android:'com.eflashapps.eletter.adfree.lifetime',
    }
}as const;

export type IapKey= keyof typeof IAP_IDS;

export const getSku=(key:IapKey):string=>
    Platform.OS==='ios'? IAP_IDS[key].ios : IAP_IDS[key].android;

export const ALL_SKUS:string[]=Object.values(IAP_IDS).map(item=>
    Platform.OS==='ios'? item.ios:item.android
);