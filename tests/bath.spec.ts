import {test,expect} from '@playwright/test'
import {Box3,Mesh,MeshStandardMaterial,Vector3} from 'three'
import {create} from '../src/model'
import {model} from '../src/Scene'

const fixtures=['Shower','Mirror','Bath','Toilet','Sink']

test('bath fixtures fit their dimensions and keep distinct shower and mirror surfaces',()=>{
 for(const kind of fixtures){
   const item=create(kind,0,0,{w:1.2,d:.7,h:1.4,angle:90,elevation:.3,material:'Glass'})
   const fixture=model(item)
   expect(fixture.children.length).toBeGreaterThan(1)
   const box=new Box3().setFromObject(fixture)
   const size=box.getSize(new Vector3())
   expect(size.x).toBeCloseTo(item.d)
   expect(size.y).toBeCloseTo(item.h)
   expect(size.z).toBeCloseTo(item.w)
   expect(box.min.y).toBeCloseTo(item.elevation)
   const surfaces=fixture.children.filter(child=>child instanceof Mesh).map(child=>child.material as MeshStandardMaterial)
   if(kind==='Mirror')expect(surfaces.every(surface=>!surface.transparent)).toBe(true)
   if(kind==='Shower')expect(surfaces.filter(surface=>surface.transparent)).toHaveLength(2)
 }
})

test('place bathroom fixtures, adjust elevation and reopen the plan',async({page})=>{
 await page.goto('/')
 await page.getByTitle('New design').click()
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await button('Empty project').click()
 await button('Bath').click()
 await button('Shower').click()
 await button('Mirror').click()
 const lift=page.getByLabel('Lift',{exact:true})
 await lift.fill('1.15')
 await lift.press('Enter')
 await expect(page.locator('footer')).toContainText('$528 estimated')
 await button('3D').click()
 await expect(page.locator('.scene canvas')).toBeVisible({timeout:15000})
 await page.reload()
 await expect(page.locator('#plan [data-name="Shower"] circle')).toHaveCount(1)
 await page.locator('.right .list').filter({hasText:'Mirror'}).click()
 await expect(lift).toHaveValue('1.15')
})
