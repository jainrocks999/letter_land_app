import { storage } from "./mmkv.service";
import { STORAGE_KEYS } from "../config/constants";

let premium= storage.getBoolean(STORAGE_KEYS.IAP_PREMIUM) ?? false;

const PurchaseSevice={
    isPremium:()=> premium,
    setPremium:(value:boolean)=>{
        premium=value;
        storage.set(STORAGE_KEYS.IAP_PREMIUM,value);
    }
};

export default PurchaseSevice;