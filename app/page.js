import Link from "next/link";import {Grid,Art} from "@/components/ui";import {products,categories} from "@/lib/data";import {ShieldCheck,Lock,Headset,Truck} from "lucide-react";
export const metadata={alternates:{canonical:"/"}};
const H=({children,id})=><h2 id={id} className="h2">{children}</h2>;
export default function Page(){return <>
<section className="grid items-center gap-8 md:grid-cols-2"><div><h1 className="font-display text-5xl leading-tight md:text-6xl">Make everyday living better.</h1><p className="my-5 max-w-md text-lg">Practical pieces for a calmer kitchen and a tidier home.</p><div className="flex gap-3"><Link href="/shop" className="btn">Shop now</Link><a href="#collections" className="btn alt">Explore collections</a></div></div>
<Art src="" icon="🍲🪴🫙" alt="Home and kitchen collection" className="aspect-[4/3]"/></section>
<H id="collections">Shop by category</H><div className="grid4">{categories.map(c=><Link key={c.slug} href={`/category/${c.slug}`}><Art src={c.image} icon={c.icon} alt={c.name} className="aspect-[4/3]"/><h3 className="mt-2 font-semibold">{c.name}</h3><p className="text-sm">{c.text}</p></Link>)}</div>
<H>Best sellers (sample selection)</H><Grid items={[0,3,18,5].map(i=>products[i])}/>
<H>New arrivals</H><Grid items={products.slice(-4)}/>
<div className="mt-14 rounded-3xl bg-leaf p-10 text-white"><h2 className="font-display text-3xl">Kitchen refresh deals</h2><p className="my-3">Reduced demo prices on selected items.</p><Link href="/category/kitchen-gadgets" className="btn !bg-white !text-ink">Shop gadgets</Link></div>
<H>Why shop with us</H><div className="grid4">{[[ShieldCheck,"Quality products","We plan to check items before listing."],[Lock,"Secure shopping","No card details are collected."],[Headset,"Customer support","Help by phone and email at launch."],[Truck,"Convenient delivery","Cash on Delivery planned."]].map(([I,t,d])=><div key={t}><I className="text-leaf"/><h3 className="font-semibold">{t}</h3><p className="text-sm">{d}</p></div>)}</div>
<H>Sample testimonials (demo content)</H><div className="grid gap-4 md:grid-cols-3">{["The organizer would suit a small kitchen.","Checkout is quick and clear.","Categories make browsing easy."].map((t,i)=><blockquote key={i} className="rounded-2xl bg-sand p-5">“{t}”<footer className="mt-2 text-sm">Sample customer {i+1}, not a real review</footer></blockquote>)}</div>
<H>At home with HomeEase</H><div className="grid grid-cols-3 gap-2 md:grid-cols-6">{[1,3,11,12,14,18].map(i=><Art key={i} src={products[i].image} icon={products[i].icon} alt={products[i].name}/>)}</div></>}
