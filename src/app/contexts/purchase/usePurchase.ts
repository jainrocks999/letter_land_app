import { useContext } from "react"
import { PurchaseContext } from "./PurchaseContext"

const usePurchase=()=>{
    const ctx = useContext(PurchaseContext);
    if(!ctx) throw new Error('usePurchase must be used inside PurchaseProvider');
    return ctx;
};

export default usePurchase;