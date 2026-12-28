import {catalog,round,type Item,type Project} from './model'

export function priced(item:Item){
  return catalog[item.kind][5]>0 || item.cost>0
}

export function estimate(items:Item[]){
  return items.reduce((sum,item)=>sum+Math.round(item.cost*100),0)/100
}

function cell(value:string){
  // Keep user-provided names as plain text when opened in a spreadsheet.
  const text=/^\s*[=+@-]/.test(value) ? "'"+value : value
  return '"'+text.replaceAll('"','""')+'"'
}

export function estimateCsv(project:Project){
  const rows=['Floor number,Floor,Item,Type,Material,Quantity,Unit estimate (USD),Subtotal (USD)']
  project.floors.forEach((floor,index)=>{
    const groups=new Map<string,{item:Item;quantity:number}>()
    for(const item of floor.items.filter(priced)){
      const key=JSON.stringify([item.name,item.kind,item.material,round(item.cost)])
      const group=groups.get(key)
      if(group)group.quantity++
      else groups.set(key,{item,quantity:1})
    }
    for(const {item,quantity} of groups.values()){
      const unit=round(item.cost)
      rows.push([index+1,cell(floor.name),cell(item.name),cell(item.kind),cell(item.material),
        quantity,unit.toFixed(2),(unit*quantity).toFixed(2)].join(','))
    }
  })
  const total=estimate(project.floors.flatMap(floor=>floor.items))
  rows.push(',,Total estimated (USD),,,,,'+total.toFixed(2))
  return rows.join('\r\n')+'\r\n'
}
