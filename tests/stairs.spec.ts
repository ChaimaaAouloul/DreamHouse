import {test,expect} from '@playwright/test'
import {create,customRoom,edges} from '../src/model'
import {floorCuts,stairwells,totalArea,usableArea,wallParts} from '../src/stairwells'
import {template} from '../src/templates'
import {parse} from '../src/projects'

test('stair openings follow floor height, position and rotation after import',()=>{
 const project=parse(JSON.stringify(template('Luxury mansion')))
 const [lower,upper]=project.floors
 const room=upper.items.find(i=>i.name==='Lounge')!
 const stair=lower.items.find(i=>i.kind==='Stairs')!
 expect(stairwells(room,lower)).toHaveLength(1)
 const net=totalArea(project)
 stair.angle=90
 expect(totalArea(project)).toBeCloseTo(net+stair.w*stair.d)
 stair.x=room.x
 expect(totalArea(project)).toBeCloseTo(net)
 stair.h-=.5
 expect(stairwells(room,lower)).toHaveLength(0)
})

test('a stair crossing an inset wall cannot split a concave floor',()=>{
 const room=customRoom([[0,0],[6,0],[6,6],[4,6],[4,2],[2,2],[2,6],[0,6]].map(([x,y])=>({x,y})),2.8)!
 const stair=create('Stairs',3,4,{w:4,d:1})
 const below={items:[stair],height:2.8,name:'Lower'}
 expect(stairwells(room,below)).toHaveLength(0)
 stair.y=1
 below.items.push({...stair,x:3.5})
 expect(stairwells(room,below)).toHaveLength(1)
})

test('upper suite shows stairwell and adjusted floor area in the plan',async({page})=>{
 await page.goto('/')
 await page.getByTitle('New design').click()
 await page.getByRole('dialog').getByRole('button',{name:/Luxury mansion/}).click()
 await page.getByLabel('Floor',{exact:true}).selectOption({index:1})
 await expect(page.locator('#plan [aria-label="Stairwell"]')).toBeVisible()
 await expect(page.locator('#plan [data-name="Lounge"]')).toContainText('31.26 m²')
 await page.getByRole('button',{name:'3D',exact:true}).click()
 await expect(page.locator('.scene canvas')).toBeVisible({timeout:15000})
})

test('cut a staircase across adjacent rooms and split the shared wall',()=>{
 const left=create('Room',-2,0,{w:4,d:6})
 const right=create('Room',2,0,{w:4,d:6})
 const stair=create('Stairs',0,0,{w:1,d:3})
 const lower={name:'Lower',height:2.8,items:[stair]}
 const upper={name:'Upper',height:2.8,items:[left,right]}
 const project={name:'Two rooms',floors:[lower,upper]}
 const cuts=floorCuts(upper.items,lower)
 expect(cuts.size).toBe(2)
 expect(totalArea(project)).toBeCloseTo(45)
 for(const [room,side] of [[left,1],[right,3]] as const){
   const cut=cuts.get(room.id)!
   expect(usableArea(room,cut.holes)).toBeCloseTo(22.5)
   expect(cut.slabs[0][0]).toHaveLength(8)
   const parts=wallParts(edges(room)[side],cut)
   expect(parts.map(part=>part.w)).toEqual([1.5,1.5])
 }
 stair.angle=45
 expect(totalArea(project)).toBeCloseTo(45)
 right.x+=.1
 expect(totalArea(project)).toBeCloseTo(48)
 right.x-=.1
 stair.y=2.9
 expect(totalArea(project)).toBeCloseTo(48)
})

test('a shared stair opening persists in the upper plan and its 3D floor slabs',async({page})=>{
 const {model}=await import('../src/Scene')
 const {Raycaster,Vector3}=await import('three')
 const lower={name:'Lower',height:2.8,items:[create('Stairs',0,0,{w:1,d:3})]}
 const rooms=[-2,2].map(x=>create('Room',x,0,{w:4,d:6,material:'Paint'}))
 const upper={name:'Upper',height:2.8,items:rooms}
 const project={name:'Shared stairs',floors:[lower,upper]}
 const cuts=floorCuts(rooms,lower)
 for(const room of rooms){
   const slab=model(room,cuts.get(room.id))
   slab.updateMatrixWorld(true)
   const cast=(x:number)=>new Raycaster(new Vector3(x,1,0),new Vector3(0,-1,0)).intersectObject(slab)
   expect(cast(room.x/8)).toHaveLength(0)
   expect(cast(room.x).length).toBeGreaterThan(0)
 }
 await page.goto('/')
 await page.getByTitle('Projects').click()
 await page.getByLabel('Import project').setInputFiles({
   name:'stairs.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))
 })
 await expect(page.getByLabel('Project name')).toHaveValue('Shared stairs')
 await expect(page.locator('footer')).toContainText('45 m² total')
 await page.reload()
 await page.getByLabel('Floor',{exact:true}).selectOption('1')
 await expect(page.locator('#plan [aria-label="Stairwell"]')).toHaveCount(2)
 await expect(page.locator('#plan tspan')).toHaveText(['22.5 m²','22.5 m²'])
 await expect(page.locator('.floor-totals dd')).toHaveText(['45 m²','$0'])
 await page.locator('.right .list').first().click()
 await expect(page.locator('.right')).toContainText('22.5 m² usable')
 await page.getByTitle('Wall lengths').click()
 await expect(page.locator('.wall-lengths text').filter({hasText:'1.5 m'})).toHaveCount(2)
 await page.getByRole('button',{name:'3D',exact:true}).click()
 await expect(page.locator('.scene canvas')).toBeVisible({timeout:15000})
})
