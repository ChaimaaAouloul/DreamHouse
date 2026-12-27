import {test,expect} from '@playwright/test'
import {create,customRoom} from '../src/model'
import {stairwells,totalArea} from '../src/stairwells'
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
