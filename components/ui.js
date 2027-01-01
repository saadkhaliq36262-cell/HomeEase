"use client";
import Link from "next/link";import Image from "next/image";import {useState} from "react";import {Heart} from "lucide-react";
import {useStore} from "./store";import {money} from "@/lib/data";
export function Art({src,images=[],icon,alt,className="aspect-square"}){const list=(images&&images.length?images:(src?[src]:[])).filter(Boolean);const[idx,setIdx]=useState(0);
const current=list[idx]||"";
return <div className={`relative isolate flex items-center justify-center overflow-hidden rounded-2xl bg-sand/50 ring-1 ring-inset ring-sand ${className}`}>
{current?<Image src={current} alt={alt} fill sizes="(max-width:768px) 50vw,25vw" className="h-full w-full rounded-2xl object-cover object-center" onError={()=>setIdx(i=>i+1)}/>:<span role="img" aria-label={alt} className="text-6xl">{icon}</span>}</div>}
export function Gallery({images=[],icon,alt}){const list=images.filter(Boolean);const[active,setActive]=useState(0);const[failed,setFailed]=useState({});
const current=list[active]&&!failed[active]?list[active]:"";
return <div className="space-y-3">
<div className="relative isolate flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-sand to-sage">
{current?<Image src={current} alt={`${alt} - image ${active+1}`} fill sizes="(max-width:768px) 100vw,50vw" className="rounded-2xl object-cover object-center" onError={()=>setFailed(f=>({...f,[active]:true}))}/>:<span role="img" aria-label={alt} className="text-6xl">{icon}</span>}
</div>
{list.length>1&&<div className="grid grid-cols-4 gap-2 sm:gap-3">
{list.map((src,i)=><button key={`${src}-${i}`} type="button" onClick={()=>setActive(i)} aria-label={`View image ${i+1} of ${alt}`} aria-current={active===i?"true":undefined} className={`relative isolate aspect-square overflow-hidden rounded-xl border-2 bg-sand transition ${active===i?"border-leaf ring-2 ring-leaf/30":"border-transparent opacity-75 hover:opacity-100"}`}>
{!failed[i]?<Image src={src} alt={`${alt} thumbnail ${i+1}`} fill sizes="25vw" className="rounded-xl object-cover object-center" onError={()=>setFailed(f=>({...f,[i]:true}))}/>:<span className="text-xl">{icon}</span>}
</button>)}
</div>}
</div>}
export function Buttons({p}){const{add,toggle,wish,cart}=useStore();const on=wish.includes(p.id);
return <div className="flex gap-2"><button className="btn flex-1 !px-3" disabled={!p.inStock} onClick={()=>add(p.id)}>{!p.inStock?"Out of stock":cart[p.id]?`In cart (${cart[p.id]})`:"Add to cart"}</button>
<button className="btn alt !px-3" aria-pressed={on} aria-label={`Wishlist ${p.name}`} onClick={()=>toggle(p.id)}><Heart size={16} fill={on?"currentColor":"none"}/></button></div>}
export function Card({p}){return <article className="flex flex-col gap-2"><Link href={`/product/${p.slug}`} className="transition hover:-translate-y-1"><Art src={p.image} images={p.images} icon={p.icon} alt={p.name}/><h3 className="mt-2 font-semibold">{p.name}</h3></Link>
<p className="text-sm">{money(p.price)} {p.oldPrice&&<><s className="opacity-50">{money(p.oldPrice)}</s> <b className="text-leaf">{Math.round(100-p.price/p.oldPrice*100)}% off</b></>}</p><div className="mt-auto"><Buttons p={p}/></div></article>}
export const Grid=({items})=><div className="grid4">{items.map(p=><Card key={p.id} p={p}/>)}</div>;
