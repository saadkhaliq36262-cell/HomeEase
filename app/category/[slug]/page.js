import {notFound} from "next/navigation";import {Catalogue} from "@/components/pages";import {Art} from "@/components/ui";import {categories} from "@/lib/data";
export const generateStaticParams=()=>categories.map(({slug})=>({slug}));
const find=async p=>{const {slug}=await p;return categories.find(c=>c.slug===slug);};
export async function generateMetadata({params}){const c=await find(params);return c?{title:c.name,description:c.text,alternates:{canonical:`/category/${c.slug}`}}:{}}
export default async function P({params}){const c=await find(params);if(!c)notFound();return <><Art src={c.image} icon={c.icon} alt={c.name} className="h-40"/><h1 className="h2 !mt-4">{c.name}</h1><p className="mb-4">{c.text}</p><Catalogue key={c.slug} category={c.slug}/></>}
