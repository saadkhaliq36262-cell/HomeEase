"use client";
import Link from "next/link";import {useState} from "react";
import {useStore} from "./store";import {Grid,Art} from "./ui";import {SITE,products,categories,money} from "@/lib/data";
const Empty=({t})=><div className="py-16 text-center"><p className="mb-4">{t}</p><Link href="/shop" className="btn">Browse products</Link></div>;
export function Catalogue({q="",category=""}){const[s,setS]=useState(q),[c,setC]=useState(category),[sort,setSort]=useState("");
let list=products.filter(p=>(!c||p.category===c)&&(p.name+p.text).toLowerCase().includes(s.toLowerCase()));
if(sort)list=[...list].sort((a,b)=>(a.price-b.price)*sort);
return <><div className="mb-6 grid gap-3 md:grid-cols-3"><input className="field" aria-label="Filter by name" placeholder="Filter by name" value={s} onChange={e=>setS(e.target.value)}/>
<select className="field" aria-label="Category" value={c} onChange={e=>setC(e.target.value)}><option value="">All categories</option>{categories.map(x=><option key={x.slug} value={x.slug}>{x.name}</option>)}</select>
<select className="field" aria-label="Sort" value={sort} onChange={e=>setSort(e.target.value)}><option value="">Featured</option><option value="1">Price: low to high</option><option value="-1">Price: high to low</option></select></div>
{list.length?<Grid items={list}/>:<p>No products match. Try another word or category.</p>}</>}
export function Wishlist(){const{wish,ready}=useStore();if(!ready)return null;const l=products.filter(p=>wish.includes(p.id));return l.length?<Grid items={l}/>:<Empty t="Your wishlist is empty."/>}
function useTotals(){const{cart,ready}=useStore();const lines=products.filter(p=>cart[p.id]).map(p=>({...p,q:cart[p.id]}));const sub=lines.reduce((a,p)=>a+p.price*p.q,0);const fee=sub>=SITE.freeOver||!sub?0:SITE.delivery;return{lines,sub,fee,total:sub+fee,ready}}
const Summary=({sub,fee,total})=><div className="space-y-1 rounded-2xl bg-sand p-5"><p>Subtotal: {money(sub)}</p><p>Delivery: {fee?money(fee):"Free"}</p><p className="text-xl font-bold">Total: {money(total)}</p></div>;
export function Cart(){const{qty}=useStore();const t=useTotals();if(!t.ready)return null;if(!t.lines.length)return <Empty t="Your cart is empty."/>;
return <div className="grid gap-6 lg:grid-cols-3"><ul className="space-y-4 lg:col-span-2">{t.lines.map(p=><li key={p.id} className="flex gap-4"><Art src={p.image} icon={p.icon} alt={p.name} className="h-24 w-24 shrink-0"/><div><Link href={`/product/${p.slug}`} className="font-semibold">{p.name}</Link><p>{money(p.price)}</p>
<div className="flex items-center gap-3"><button className="btn alt !py-1" aria-label="Decrease" onClick={()=>qty(p.id,p.q-1)}>−</button>{p.q}<button className="btn alt !py-1" aria-label="Increase" onClick={()=>qty(p.id,p.q+1)}>+</button><button className="underline" onClick={()=>qty(p.id,0)}>Remove</button></div></div></li>)}</ul>
<div className="space-y-3"><Summary {...t}/><Link href="/checkout" className="btn w-full">Go to checkout</Link></div></div>}
export function Checkout(){const t=useTotals();const{clear}=useStore();const[done,setDone]=useState(null);
if(done)return <div className="rounded-2xl bg-sage p-8"><h2 className="font-display text-2xl">Demo order confirmed</h2><p>Thank you, {done.name}. Reference {done.ref}, total {money(done.total)}. This is a demonstration: no order was placed, nothing will be delivered and no payment is due.</p><Link href="/shop" className="btn mt-4">Continue shopping</Link></div>;
if(!t.ready)return null;if(!t.lines.length)return <Empty t="Add a product before checking out."/>;
// Future order API goes here.
const submit=e=>{e.preventDefault();const f=new FormData(e.target);setDone({name:f.get("name"),total:t.total,ref:"DEMO-"+Date.now().toString().slice(-6)});clear()};
return <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2"><div className="space-y-3">
<input name="name" required className="field" placeholder="Full name" aria-label="Full name"/>
<input name="phone" required type="tel" pattern="(\+92|0)3[0-9]{2}[ \-]?[0-9]{7}" title="e.g. 0300 1234567 or +92300 1234567" className="field" placeholder="Phone (03XX XXXXXXX)" aria-label="Phone"/>
<input name="email" required type="email" className="field" placeholder="Email" aria-label="Email"/>
<textarea name="address" required className="field" placeholder="Complete delivery address" aria-label="Address"/>
<select name="city" required className="field" aria-label="City" defaultValue=""><option value="" disabled>Select city</option>{"Karachi,Lahore,Islamabad,Rawalpindi,Faisalabad,Multan,Peshawar,Quetta,Sialkot,Gujranwala,Hyderabad,Abbottabad".split(",").map(x=><option key={x}>{x}</option>)}</select>
<label className="block"><input type="radio" defaultChecked/> Cash on Delivery (demo)</label></div>
<div className="space-y-3">{t.lines.map(p=><p key={p.id}>{p.name} × {p.q}: {money(p.price*p.q)}</p>)}<Summary {...t}/><button className="btn w-full">Place order</button></div></form>}
export function Newsletter(){const[ok,setOk]=useState(false);return ok?<p>Demo only: your email was not saved or sent.</p>:<form onSubmit={e=>{e.preventDefault();setOk(true)}} className="flex max-w-md gap-2"><input type="email" required className="field text-ink" placeholder="Your email" aria-label="Email"/><button className="btn">Subscribe</button></form>}
