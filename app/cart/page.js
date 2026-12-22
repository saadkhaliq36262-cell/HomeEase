import {Cart} from "@/components/pages";
export const metadata={title:"Your cart",description:"Your cart at HomeEase (demo store).",alternates:{canonical:"/cart"},robots:{index:false}};
export default function P(){return <><h1 className="h2 !mt-0">Your cart</h1><Cart/></>}
