// Demo data. Replace with supplier data (or an API call) later.
export const SITE={name:"HomeEase",url:process.env.NEXT_PUBLIC_SITE_URL||"http://localhost:3000",email:"hello@example.com",phone:"0300 0000000",delivery:250,freeOver:3000};
export const categories=[
["kitchen-accessories","Kitchen Accessories","🫙","Everyday helpers for the counter."],
["kitchen-gadgets","Kitchen Gadgets","🥕","Quicker prep, less effort."],
["home-organization","Home Organization","🗄️","A place for everything."],
["cleaning-tools","Cleaning Tools","🧽","Make tidying up simpler."],
["home-decor","Home Decor","🪴","Warm touches for your rooms."],
["storage-solutions","Storage Solutions","🧺","Use every corner well."],
["bathroom-accessories","Bathroom Accessories","🛁","Keep the bathroom neat."],
["daily-essentials","Daily Use Essentials","🏠","Things you reach for daily."]
].map(([slug,name,icon,text])=>({slug,name,icon,text,image:""}));
// name | category index | price | old price | emoji | description | in stock
const rows=`Vegetable Chopper|1|1450|1850|🥕|Hand-operated chopper for onions and vegetables.|1
Oil Dispenser|0|850|0|🫒|Glass bottle with a controlled-pour spout.|1
Spice Organizer|0|1650|1999|🧂|Tiered rack with space for spice jars.|1
Kitchen Storage Containers|0|2200|2600|🫙|Set of lidded containers for dry goods.|1
Manual Garlic Press|1|550|0|🧄|Press garlic without chopping.|1
Electric Mini Blender|1|2450|2900|🥤|Compact blender for shakes and chutney.|1
Sink Organizer|2|750|0|🚰|Holds sponge, soap and brush by the sink.|1
Drawer Organizer|2|990|1250|🗂️|Dividers that keep drawers sorted.|1
Cable and Remote Caddy|2|690|0|📺|Keeps remotes and chargers together.|1
Multipurpose Cleaning Brush|3|450|600|🪥|Firm bristles for tiles and corners.|1
Microfiber Cloth Set|3|650|0|🧽|Soft reusable cloths for dusting.|1
LED Night Lamp|4|1190|1500|💡|Soft low light for bedside or hallway.|1
Ceramic Flower Vase|4|1350|0|🏺|Neutral vase for fresh or dried stems.|0
Wall-Mounted Storage Rack|5|1890|2300|🪜|Adds shelf space without using the floor.|1
Foldable Storage Basket|5|890|0|🧺|Folds flat when not in use.|1
Food Storage Set|5|1750|2100|🍱|Stackable boxes for fridge and pantry.|1
Bathroom Organizer|6|1290|0|🧴|Shelf for bottles and toiletries.|1
Soap Dispenser|6|720|900|🧼|Refillable pump bottle for liquid soap.|1
Dish Drying Rack|7|2850|3400|🍽️|Rack with drip tray for plates and cups.|1
Laundry Hamper|7|1550|0|👕|Roomy hamper with carry handles.|0
Door Mat|7|780|0|🚪|Absorbent mat for the entrance.|1
Reusable Lunch Box|7|950|1100|🥪|Compartment box for school or office.|1`;
export const products=rows.split("\n").map((r,i)=>{const [name,c,price,old,icon,text,stock]=r.split("|");return{id:i+1,slug:name.toLowerCase().replace(/[^a-z0-9]+/g,"-"),name,category:categories[+c].slug,price:+price,oldPrice:+old||null,icon,text,inStock:stock==="1",image:"" /* e.g. "/products/x.jpg" */,details:["Demo listing for layout purposes","Material, size and warranty to be confirmed with supplier"]}});
export const money=n=>"Rs "+n.toLocaleString("en-PK");
