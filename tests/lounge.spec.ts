import {test,expect} from '@playwright/test'
import {Box3,Vector3} from 'three'
import {model} from '../src/Scene'
import {create} from '../src/model'

test('armchair and oval coffee table fit their rotated footprint and lift',()=>{
  for(const kind of ['Armchair','Coffee table']){
    const item=create(kind,1,2,{w:1.35,d:.87,h:.6,angle:90,elevation:.35,material:'Paint'})
    const group=model(item)
    const box=new Box3().setFromObject(group)
    const size=box.getSize(new Vector3())
    expect(size.x).toBeCloseTo(item.d)
    expect(size.z).toBeCloseTo(item.w)
    expect(size.y).toBeCloseTo(item.h)
    expect(box.min.y).toBeCloseTo(item.elevation)
  }
})

test('furnish a lounge with an armchair and coffee table, render and reopen',async({page})=>{
  await page.goto('/')
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await page.getByTitle('New design').click()
  await click('Empty project')
  await click('Armchair')
  await click('Coffee table')
  const x=page.getByLabel('X',{exact:true})
  await x.fill('1.5')
  await x.press('Enter')
  await expect(page.locator('footer')).toContainText('$610 estimated')
  await click('3D')
  await expect(page.locator('.scene canvas')).toBeVisible({timeout:15000})
  await page.reload()
  await expect(page.locator('#plan [data-name="Coffee table"] ellipse')).toHaveCount(2)
  await expect(page.locator('#plan [data-name="Armchair"] rect')).toHaveCount(3)
  await page.locator('.right .list').filter({hasText:'Coffee table'}).click()
  await expect(x).toHaveValue('1.5')
})
