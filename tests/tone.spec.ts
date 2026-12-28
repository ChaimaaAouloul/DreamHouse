import {test,expect} from '@playwright/test'
import {Mesh,PointLight} from 'three'
import {create,lightColors,type Item} from '../src/model'
import {parse} from '../src/projects'
import {model} from '../src/Scene'

test('light tone changes the glow and illumination independently of the fixture finish',()=>{
  for(const kind of ['Lamp','Lantern']){
    for(const tone of [undefined,...Object.keys(lightColors)]){
      const lightTone=tone as Item['lightTone']
      const item=create(kind,0,0,{lightTone,material:'Paint',color:'#663399'})
      const children=model(item).children
      const light=children.find(part=>part instanceof PointLight)!
      const shade=children.find(part=>part instanceof Mesh&&part.material.emissive.getHex()) as Mesh
      const expected=lightTone?lightColors[lightTone]:item.color
      expect('#'+light.color.getHexString()).toBe(expected)
      expect('#'+shade.material.emissive.getHexString()).toBe(expected)
      expect('#'+shade.material.color.getHexString()).toBe(item.color)
    }
  }
  const backup=(kind:string,lightTone:string)=>JSON.stringify({
    name:'Lights',floors:[{name:'Level',height:3,items:[{...create(kind,0,0),lightTone}]}]
  })
  expect(()=>parse(backup('Lamp','invalid'))).toThrow('Invalid light tone')
  expect(()=>parse(backup('Sofa','Warm'))).toThrow('Invalid light tone')
})

test('choose a light tone, reopen the project and revert to the shade color',async({page})=>{
  await page.goto('/')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('Outdoors').click()
  await button('Lantern').click()
  const tone=page.getByLabel('Light tone')
  await expect(tone).toHaveValue('')
  await tone.selectOption('Cool')
  await page.reload()
  await page.locator('.right .list').filter({hasText:'Lantern'}).last().click()
  await expect(tone).toHaveValue('Cool')
  await tone.selectOption({label:'Match shade'})
  await expect(tone).toHaveValue('')
  await page.getByTitle('Undo').click()
  await page.locator('.right .list').filter({hasText:'Lantern'}).last().click()
  await expect(tone).toHaveValue('Cool')
})
