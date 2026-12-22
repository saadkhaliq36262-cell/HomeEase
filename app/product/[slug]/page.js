import {notFound} from "next/navigation";import Link from "next/link";import {Art,Buttons,Grid} from "@/components/ui";import {products,categories,money,SITE} from "@/lib/data";
export const generateStaticParams=()=>products.map(({slug})=>({slug}));
const find=async p=>{const {slug}=await p;return products.find(x=>x.slug===slug);};
export async function generateMetadata({params}){const p=await find(params);return p?{title:p.name,description:p.text,alternates:{canonical:`/product/${p.slug}`},openGraph:{title:p.name,description:p.text,images:p.image?[p.image]:[]}}:{}}
export default async function P({params}){const p=await find(params);if(!p)notFound();const c=categories.find(x=>x.slug===p.category);
const ld={"@context":"https://schema.org","@type":"Product",name:p.name,description:p.text,category:c.name,url:`${SITE.url}/product/${p.slug}`};
return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(ld).replace(/</g,"\\u003c")}}/>
<div className="grid gap-8 md:grid-cols-2"><Art src={p.image} icon={p.icon} alt={p.name}/><div className="space-y-4"><Link href={`/category/${c.slug}`} className="text-leaf underline">{c.name}</Link><h1 className="font-display text-4xl">{p.name}</h1><p className="text-2xl">{money(p.price)} {p.oldPrice&&<s className="text-base opacity-50">{money(p.oldPrice)}</s>}</p><p>{p.text}</p><p className="font-semibold">{p.inStock?"In stock (demo)":"Out of stock"}</p><Buttons p={p}/><ul className="list-disc pl-5">{p.details.map(d=><li key={d}>{d}</li>)}</ul></div></div>
<h2 className="h2">More in {c.name}</h2><Grid items={products.filter(x=>x.category===c.slug&&x.id!==p.id)}/></>}
