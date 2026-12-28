import {test,expect} from '@playwright/test'
import {PointLight,Mesh,MeshStandardMaterial} from 'three'
import {create} from '../src/model'
import {parse} from '../src/projects'
import {model} from '../src/Scene'

test('lamps and lanterns dim their glow and release the light when off',()=>{
  for(const kind of ['Lamp','Lantern']){
    for(const brightness of [undefined,0,50,200]){
      const lamp=create(kind,0,0,{brightness,material:'Paint'})
      const backup=JSON.stringify({name:'Home',floors:[{name:'Floor',height:3,items:[lamp]}]})
      const item=parse(backup).floors[0].items[0]
      const children=model(item).children
      const light=children.find(part=>part instanceof PointLight)
      const shade=children.flatMap(part=>part instanceof Mesh && part.material instanceof MeshStandardMaterial ? [part.material] : [])
        .find(material=>material.emissive.getHex()!==0)
      const factor=(brightness??100)/100
      expect(shade?.emissiveIntensity).toBe(.5*factor)
      if(factor===0)expect(light).toBeUndefined()
      else expect(light?.intensity).toBe(3*factor)
    }
  }
  const lamp=create('Lamp',0,0,{brightness:201})
  expect(()=>parse(JSON.stringify({name:'Home',floors:[{name:'Floor',height:3,items:[lamp]}]}))).toThrow('out of range')
})

test('change brightness, undo, reopen and share a lantern',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write'])
  await page.goto('/')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await page.getByTitle('New design').click()
  await button('Empty project').click()
  await button('Outdoors').click()
  await button('Lantern').click()
  const brightness=page.getByLabel(/Brightness/)
  await expect(brightness).toHaveValue('100')
  await brightness.fill('40')
  await brightness.press('Enter')
  await brightness.fill('0')
  await brightness.press('Enter')
  await page.getByTitle('Undo').click()
  await page.locator('.list').filter({hasText:'Lantern'}).click()
  await expect(brightness).toHaveValue('40')
  await page.reload()
  await page.locator('.list').filter({hasText:'Lantern'}).click()
  await expect(brightness).toHaveValue('40')
  await page.getByTitle('Export & Share').click()
  await button('Copy design link').click()
  await expect(page.getByRole('status')).toContainText('Link copied')
  const copy=await context.newPage()
  await copy.goto(await page.evaluate(()=>navigator.clipboard.readText()))
  await copy.locator('.list').filter({hasText:'Lantern'}).click()
  await expect(copy.getByLabel(/Brightness/)).toHaveValue('40')
})
