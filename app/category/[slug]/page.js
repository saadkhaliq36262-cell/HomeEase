import {notFound} from "next/navigation";import {Catalogue} from "@/components/pages";import {categories} from "@/lib/data";
export const generateStaticParams=()=>categories.map(({slug})=>({slug}));
const find=async p=>{const {slug}=await p;return categories.find(c=>c.slug===slug);};
export async function generateMetadata({params}){const c=await find(params);return c?{title:c.name,description:c.text,alternates:{canonical:`/category/${c.slug}`}}:{}}
export default async function P({params}){const c=await find(params);if(!c)notFound();return <><h1 className="h2 !mt-0">{c.name}</h1><p className="mb-6">{c.text}</p><Catalogue key={c.slug} category={c.slug}/></>}
