import {SITE,products,categories} from "@/lib/data";
export default function sitemap(){return ["","/shop","/info",...categories.map(c=>"/category/"+c.slug),...products.map(p=>"/product/"+p.slug)].map(u=>({url:SITE.url+u}))}
