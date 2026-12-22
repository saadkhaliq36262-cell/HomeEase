import {Catalogue} from "@/components/pages";
export const metadata={title:"Shop all products",description:"Browse home and kitchen products in PKR.",alternates:{canonical:"/shop"}};
export default async function P({searchParams}){const{q=""}=await searchParams;return <><h1 className="h2 !mt-0">Shop all</h1><Catalogue key={q} q={String(q)}/></>}
