import {test,expect} from '@playwright/test'
import {Box3,Vector3} from 'three'
import {model} from '../src/Scene'
import {create} from '../src/model'
import {parse} from '../src/projects'

const kitchen=['Kitchen island','Bar stool','Dishwasher','Oven','Chair']

test('kitchen models respect custom dimensions, lift, orientation and backups',()=>{
 const items=kitchen.map((kind,index)=>create(kind,index*3,2,{
   w:1.25,d:.53,h:1.1,elevation:.34,angle:90,material:'Paint'
 }))
 const project={name:'Kitchen',floors:[{name:'Ground',items,height:2.8}]}
 expect(parse(JSON.stringify(project))).toEqual(project)
 for(const item of items){
   const group=model(item)
   expect(group.children.length).toBeGreaterThan(2)
   const box=new Box3().setFromObject(group)
   const size=box.getSize(new Vector3())
   expect(size.x).toBeCloseTo(item.d)
   expect(size.y).toBeCloseTo(item.h)
   expect(size.z).toBeCloseTo(item.w)
   expect(box.min.y).toBeCloseTo(item.elevation)
 }
})

test('place kitchen equipment, switch to 3D and reload the floor',async({page})=>{
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await page.goto('/')
 await page.getByTitle('New design').click()
 await button('Empty project').click()
 await button('Kitchen').click()
 for(const [index,kind] of kitchen.slice(0,4).entries()){
   await button(kind).click()
   const x=page.getByLabel('X',{exact:true})
   await x.fill(String(index*2-3))
   await x.press('Enter')
 }
 await expect(page.locator('footer')).toContainText('$2,345 estimated')
 await button('3D').click()
 await expect(page.locator('.scene canvas')).toBeVisible({timeout:15000})
 await page.reload()
 await expect(page.locator('#plan [data-name="Oven"] ellipse')).toHaveCount(4)
 for(const kind of kitchen.slice(0,4)){
   await expect(page.locator('#plan [data-name="'+kind+'"]')).toHaveCount(1)
 }
})
