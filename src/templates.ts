import {create,attach,type Project,type Item,type Floor} from './model'
export const templates=['Modern villa','Luxury mansion','Small apartment','Tiny house','Japanese house','Scandinavian home','Moroccan riad','Mediterranean villa','Cozy cabin','Student apartment','Futuristic house']
export const challenges:Record<string,string>={
 'Tiny house':'Create a complete home with a bed, a sink and a toilet in 25 m² or less.',
 'Luxury mansion':'Furnish two levels, add a pool and stay under $20,000.',
 'Dream bedroom':'Create a bedroom with a bed, a rug and a lamp for $1,500 or less.'
}
export function template(name:string):Project{
 const floors:Floor[]=[]
 let items:Item[]=[]
 function floor(name:string){items=[];floors.push({name,height:2.8,items})}
 function add(kind:string,x:number,y:number,props:Partial<Item>={}){
 const i=create(kind,x,y,props)
 items.push(i)
 return i
 }
 function room(name:string,x:number,y:number,w:number,d:number,props:Partial<Item>={}){
 const r=add('Room',x,y,{name,w,d,...props})
 items.push(attach(create('Window',x,y-d/2,{w:w*.48}),[r]),attach(create('Door',x+w*.25,y+d/2),[r]))
 return r
 }
 function living(x:number,y:number,color:string){
 add('Rug',x,y,{color:'#d9ae90',w:3.3,d:2.5})
 add('Sofa',x,y-.82,{color})
 add('Table',x,y+.18,{w:1.2,d:.62,h:.4})
 add('Chair',x+1.25,y+.65,{angle:120})
 add('Plant',x-1.6,y-.94)
 add('Lamp',x+1.6,y-.96)
 }
 function bedroom(x:number,y:number,w=4,d=4){
 room('Bedroom',x,y,w,d)
 add('Bed',x-.35,y-d/2+1.22)
 add('Wardrobe',x+w/2-.45,y,{angle:90})
 add('Rug',x-.34,y+1,{d:1})
 }
 function kitchen(x:number,y:number){
 add('Counter',x-.55,y)
 add('Oven',x+.72,y)
 add('Fridge',x+1.5,y)
 add('Table',x,y+1.6)
 for(const n of [-1,1])add('Chair',x+n*1.15,y+1.6,{angle:n*90})
 }
 function garden(x:number,y:number){
 add('Garden',x,y,{w:10,d:4.5})
 add('Pool',x,y,{elevation:.04})
 for(const n of [-1,1]){
 add('Tree',x+n*4.3,y-1)
 add('Lounger',x+n*3.65,y+.7,{elevation:.05})
 add('Lantern',x+n*3.2,y+1.8)
 }
 }
 floor('Ground floor')
 switch(name){
 case 'Modern villa':case 'Luxury mansion':case 'Mediterranean villa':{
 const med=name.startsWith('Mediterranean')
 room('Great room',-2,0,7,5,{material:med?'Tile':'Marble',color:'#e4dacc'})
 living(-3.25,.3,med?'#337e93':'#718074')
 kitchen(-.65,-2)
 bedroom(3.5,0,4,5)
 add('Terrace',0,3.55,{w:11,d:2})
 garden(0,6.8)
 add(med?'Gable roof':'Flat roof',0,0,{w:11.5,d:5.5,elevation:2.8})
 if(name==='Luxury mansion'){
 items.pop()
 add('Garage',-7.35,0)
 add('Stairs',-4.78,0)
 floor('Upper suite')
 bedroom(3.5,0,4,5)
 room('Lounge',-2,0,7,5)
 living(-1,0,'#ac7369')
 add('Balcony',0,3.3,{w:11})
 add('Flat roof',0,0,{w:11.3,d:5.3,elevation:2.8})
 }
 break}
 case 'Moroccan riad':
 for(const s of [-1,1]){
 room('Salon',s*4,0,3,8,{material:'Tile',color:'#d6a77f'})
 add('Sofa',s*4.7,0,{angle:s*90,color:'#28736e'})
 add('Tree',s*1.65,2.8,{w:1.25,d:1.25,h:2.25})
 add('Lantern',s*1.55,-2.1)
 }
 room('Tea room',0,-3,5,2)
 add('Bench',0,-3)
 add('Pool',0,.5,{w:2.2,d:3})
 break
 case 'Japanese house':
 room('Tatami',-2,0,5,5,{color:'#dfcea0',material:'Tile'})
 add('Table',-2,0,{h:.3})
 for(const n of [-1,1])add('Rug',-2,n,{w:1,d:.75,color:'#708569'})
 bedroom(2.5,0)
 add('Terrace',0,3.35,{w:9,d:1.6})
 add('Tree',3,5)
 break
 case 'Small apartment':
 room('Kitchen & living',-1.75,0,5,6)
 kitchen(-2,-2.5);living(-1.8,1,'#c68868')
 bedroom(2.5,-1,3.5,4)
 room('Bath',2.5,2,3.5,2,{material:'Tile'})
 add('Bath',2,1.55);add('Toilet',3.6,1.55)
 break
 case 'Tiny house':case 'Student apartment':
 room('Studio',0,0,5,4)
 add('Bed',-1.5,-.7,{w:1.35})
 add('Desk',1.25,-1.5);add('Chair',1.25,-.75,{angle:180})
 if(name==='Tiny house')add('Sink',-1.6,1.6)
 else add('Bookshelf',-1.35,1.7)
 break
 case 'Cozy cabin':
 room('Cabin',0,0,6,5,{color:'#c09872'})
 living(-.85,.35,'#934b38')
 add('Bed',1.95,-.85,{w:1.38})
 add('Gable roof',0,0,{elevation:2.8})
 add('Tree',-4,-1);add('Tree',4,2)
 break
 case 'Futuristic house':
 room('Atrium',0,0,7,7,{angle:45,material:'Metal',color:'#cad6e1'})
 living(0,0,'#8885bf')
 add('Shower',0,-3.3)
 add('Lamp',0,3.5)
 break
 case 'Scandinavian home':
 room('Living room',-1.75,0,5.5,5)
 living(-1.85,-.15,'#779887')
 bedroom(2.75,0,3.5,5)
 add('Plant',.35,1.65)
 break
 case 'Dream bedroom':room('Bedroom',0,0,4,4)
 }
 return {name,floors,challenge:Object.hasOwn(challenges,name)?name:undefined}
}
