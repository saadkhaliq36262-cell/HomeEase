"use client";
import {createContext,useContext,useEffect,useState} from "react";
const C=createContext();export const useStore=()=>useContext(C);
export function Provider({children}){
const[cart,setCart]=useState({}),[wish,setWish]=useState([]),[ready,setReady]=useState(false);
useEffect(()=>{try{const s=JSON.parse(localStorage.getItem("homeease"));if(s){setCart(s.cart||{});setWish(s.wish||[])}}catch{}setReady(true)},[]);
useEffect(()=>{if(ready)try{localStorage.setItem("homeease",JSON.stringify({cart,wish}))}catch{}},[cart,wish,ready]);
const qty=(id,n)=>setCart(c=>{const x={...c};if(n<1)delete x[id];else x[id]=Math.min(n,20);return x});
const add=id=>qty(id,(cart[id]||0)+1);
const toggle=id=>setWish(w=>w.includes(id)?w.filter(i=>i!==id):[...w,id]);
return <C.Provider value={{cart,wish,ready,qty,add,toggle,clear:()=>setCart({})}}>{children}</C.Provider>}
