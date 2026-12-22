import {Wishlist} from "@/components/pages";
export const metadata={title:"Your wishlist",description:"Your wishlist at HomeEase (demo store).",alternates:{canonical:"/wishlist"},robots:{index:false}};
export default function P(){return <><h1 className="h2 !mt-0">Your wishlist</h1><Wishlist/></>}
