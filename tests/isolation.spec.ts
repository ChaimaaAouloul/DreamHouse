import {test,expect} from '@playwright/test'
import {Raycaster,Vector3} from 'three'
import {createBuilding} from '../src/Scene'
import {create,type Floor} from '../src/model'

const floors:Floor[]=[
  {name:'Ground',height:2.8,items:[create('Room',0,0,{material:'Paint'}),create('Stairs',0,0,{material:'Paint'})]},
  {name:'First',height:3,items:[create('Room',0,0,{material:'Paint'})]},
  {name:'Second',height:2.8,items:[create('Room',0,0,{material:'Paint'})]}
]

test('isolated floor retains its elevation and the opening for stairs below',()=>{
  const {objects:isolated}=createBuilding(floors,1,true,true)
  const {objects:building}=createBuilding(floors,1,false)
  expect(isolated.children.length).toBeLessThan(building.children.length)
  expect(isolated.children.every(child=>child.userData.id===floors[1].items[0].id)).toBe(true)
  expect(isolated.children.every(child=>child.position.y===2.8)).toBe(true)
  const slab=isolated.children[0]
  isolated.updateMatrixWorld(true)
  const cast=(x:number)=>new Raycaster(new Vector3(x,4,0),new Vector3(0,-1,0)).intersectObject(slab)
  expect(cast(0)).toHaveLength(0)
  expect(cast(1)[0].point.y).toBeCloseTo(2.8)
})

test('isolate an upper floor in Orbit and return to the full building',async({page})=>{
  test.setTimeout(60000)
  await page.addInitScript(()=>{
    const counts:number[]=[]
    const gl=WebGL2RenderingContext.prototype
    const requestFrame=window.requestAnimationFrame
    const drawElements=gl.drawElements
    let draws=0
    gl.drawElements=function(...args){
      draws++
      drawElements.apply(this,args)
    }
    window.requestAnimationFrame=callback=>requestFrame.call(window,time=>{
      const before=draws
      callback(time)
      if(draws>before)counts.push(draws-before)
    })
    Object.assign(window,{drawCounts:counts})
  })
  await page.goto('/')
  await page.getByTitle('Projects').click()
  await page.getByLabel('Import project').setInputFiles({
    name:'isolate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({name:'Isolate',floors}))
  })
  await expect(page.getByLabel('Project name')).toHaveValue('Isolate')
  await page.getByLabel('Floor',{exact:true}).selectOption('1')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('3D').click()
  const counts=()=>page.evaluate(()=>(window as Window&{drawCounts:number[]}).drawCounts)
  await expect.poll(async()=>(await counts()).length,{timeout:15000}).toBeGreaterThan(0)
  const cutaway=(await counts()).at(-1)!
  await button('Cutaway').click()
  await expect(button('Cutaway')).toHaveAttribute('aria-pressed','false')
  await expect.poll(async()=>(await counts()).at(-1)).toBeGreaterThan(cutaway)
  const wholeBuilding=(await counts()).at(-1)!
  const isolate=page.getByTitle('Show only active floor')
  await isolate.click()
  await expect(isolate).toHaveAttribute('aria-pressed','true')
  await expect.poll(async()=>(await counts()).at(-1)).toBeLessThan(wholeBuilding)
  await isolate.click()
  await expect(isolate).toHaveAttribute('aria-pressed','false')
  await expect.poll(async()=>(await counts()).at(-1)).toBe(wholeBuilding)
})
