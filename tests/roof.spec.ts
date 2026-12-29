import {test,expect} from '@playwright/test'
import {Box3,Mesh,Raycaster,Vector3} from 'three'
import {model} from '../src/Scene'
import {create} from '../src/model'

test('hip roof slopes from every eave to a ridge or a square peak',()=>{
  for(const [w,d] of [[8,4],[4,8],[5,5]]){
    const item=create('Hip roof',0,0,{w,d,h:2,elevation:3,material:'Paint'})
    const roof=model(item)
    const box=new Box3().setFromObject(roof)
    expect(box.min.toArray()).toEqual([-w/2,3,-d/2])
    expect(box.max.toArray()).toEqual([w/2,5,d/2])
    const geometry=(roof.children[0] as Mesh).geometry
    expect(geometry.attributes.position.count).toBe(w===d?18:24)
    for(const [x,z] of [[0,0],[w/2-.2,0],[-w/2+.2,0],[0,d/2-.2],[0,-d/2+.2]]){
      const ray=new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0))
      const [hit]=ray.intersectObject(roof)
      const rise=x===0&&z===0?2:.8/Math.min(w,d)
      expect(hit.point.y).toBeCloseTo(3+rise)
      expect(hit.face!.normal.y).toBeGreaterThan(0)
    }
    geometry.dispose()
  }
})

test('switch roof styles in place, toggle cutaway and reload a hip roof',async({page})=>{
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await page.goto('/')
  await page.getByTitle('New design').click()
  await button('Empty project').click()
  await button('Build').click()
  await button('Hip roof').click()
  const lift=page.getByLabel('Lift',{exact:true})
  await expect(lift).toHaveValue('2.8')
  await expect(page.locator('#plan [data-kind="Hip roof"] line')).toHaveCount(5)
  const name=page.getByLabel('Name',{exact:true})
  await name.fill('Garden studio')
  const style=page.getByLabel('Roof style')
  await style.selectOption('Flat roof')
  await expect(name).toHaveValue('Garden studio')
  await style.selectOption('Gable roof')
  await button('3D').click()
  const frame=page.getByTitle('Frame selection')
  await expect(button('Cutaway')).toHaveAttribute('aria-pressed','true')
  await expect(frame).toHaveCount(0)
  await button('Cutaway').click()
  await expect(frame).toBeVisible()
  await style.selectOption('Hip roof')
  await expect(frame).toBeVisible()
  await page.reload()
  await page.locator('.right .list').filter({hasText:'Garden studio'}).click()
  await expect(style).toHaveValue('Hip roof')
  await expect(lift).toHaveValue('2.8')
  await expect(page.getByLabel('Width',{exact:true})).toHaveValue('7.5')
  await expect(page.getByRole('combobox',{name:'Material'})).toHaveValue('Tile')
})
