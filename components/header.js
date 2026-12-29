"use client";
import Link from "next/link";import {useState,useEffect} from "react";import {usePathname} from "next/navigation";
import {Home,Search,User,Heart,ShoppingBag,Menu,X} from "lucide-react";import {useStore} from "./store";import {SITE,categories,money} from "@/lib/data";
export default function Header(){const{cart,wish}=useStore();const[open,setOpen]=useState(false);const path=usePathname();useEffect(()=>setOpen(false),[path]);
const n=Object.values(cart).reduce((a,b)=>a+b,0);
const links=[["/shop","Shop all"],...categories.map(c=>[`/category/${c.slug}`,c.name])];
return <header className="border-b border-sand bg-paper"><p className="bg-ink py-2 text-center text-xs text-white">Free delivery over {money(SITE.freeOver)}</p>
<div className="wrap flex flex-wrap items-center gap-4 py-3"><button className="lg:hidden" aria-label="Menu" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
<Link href="/" className="mr-auto flex items-center gap-2 font-display text-2xl"><Home className="text-leaf"/>{SITE.name}</Link>
<form action="/shop" className="order-last flex w-full md:order-none md:w-72"><input name="q" className="field !rounded-r-none" placeholder="Search products" aria-label="Search products"/><button className="btn !rounded-l-none" aria-label="Search"><Search size={16}/></button></form>
<Link href="/info#account" aria-label="Account"><User/></Link>
<Link href="/wishlist" aria-label="Wishlist" className="flex"><Heart/><sup>{wish.length||""}</sup></Link>
<Link href="/cart" aria-label="Cart" className="flex"><ShoppingBag/><sup>{n||""}</sup></Link></div>
<nav className={`wrap flex-col gap-3 pb-3 text-sm lg:flex lg:flex-row lg:flex-wrap lg:gap-x-5 lg:gap-y-2 ${open?"flex":"hidden"}`}>{links.map(([h,t])=><Link key={h} href={h} className="hover:text-leaf">{t}</Link>)}</nav></header>}
