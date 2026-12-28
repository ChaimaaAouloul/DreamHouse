import {test,expect} from '@playwright/test'
import {Box3,Vector3} from 'three'
import {model} from '../src/Scene'
import {create} from '../src/model'

test('raised planter and pergola fit custom dimensions and keep the seating area open',()=>{
  for(const kind of ['Planter','Pergola']){
    const item=create(kind,2,4,{w:2.8,d:1.4,h:2,angle:90,elevation:.2,material:'Paint'})
    const group=model(item)
    const box=new Box3().setFromObject(group)
    const size=box.getSize(new Vector3())
    expect(size.x).toBeCloseTo(item.d)
    expect(size.z).toBeCloseTo(item.w)
    expect(size.y).toBeCloseTo(item.h)
    expect(box.min.y).toBeCloseTo(item.elevation)
    if(kind==='Pergola'){
      const center=new Vector3(item.x,item.elevation+1,item.y)
      for(const part of group.children)expect(new Box3().setFromObject(part).containsPoint(center)).toBe(false)
    }
  }
})

test('place outdoor shade and plants, view in Orbit and reopen the saved plan',async({page})=>{
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await page.goto('/')
  await page.getByTitle('New design').click()
  await button('Empty project').click()
  await button('Outdoors').click()
  await button('Pergola').click()
  await button('Planter').click()
  await expect(page.locator('footer')).toContainText('$945 estimated')
  await button('3D').click()
  await expect(page.locator('.scene canvas')).toBeVisible({timeout:15000})
  await page.reload()
  await expect(page.locator('#plan [data-name="Pergola"] rect')).toHaveCount(13)
  await expect(page.locator('#plan [data-name="Planter"] ellipse')).toHaveCount(5)
})
