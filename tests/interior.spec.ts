import {expect,test} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {contains,floorPoint} from '../src/outline'
import {create,customRoom,insideRoom,profile} from '../src/model'

test('keep preferred floor points on solid ground and relocate points in stairwells',()=>{
  const perimeter=profile(create('Room',0,0))
  const opening=profile(create('Stairs',0,0))
  const preferred={x:1.5,y:1}
  expect(floorPoint(perimeter,[opening],preferred)).toEqual(preferred)
  for(const x of [0,.55,-.55]){
    const result=floorPoint(perimeter,[opening],{x,y:0})
    expect(contains(perimeter,result)).toBe(true)
    expect(Math.abs(result.x)).toBeGreaterThan(.55)
  }
})

test('start Walk and place the room label inside a rotated U-shaped room',async({page})=>{
  const points=[[0,0],[6,0],[6,6],[4,6],[4,2],[2,2],[2,6],[0,6]]
  const room=customRoom(points.map(([x,y])=>({x,y})),1.5)!
  room.angle=35
  const project={name:'U house',floors:[{name:'Loft',height:1.5,items:[room]}]}
  await page.goto('/')
  await page.getByTitle('Projects').click()
  await page.getByLabel('Import project').setInputFiles({
    name:'loft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))
  })
  await expect(page.getByLabel('Project name')).toHaveValue(project.name)
  const label=page.locator('#plan [data-name="Room"] text')
  const x=Number(await label.getAttribute('x'))-room.w/2
  const y=Number(await label.getAttribute('y'))-room.d/2
  expect(contains(profile(room),{x,y})).toBe(true)
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('3D').click()
  await button('Walk').click()
  await expect(button('Orbit')).toBeVisible()
  await page.getByTitle('Camera views').click()
  await page.getByLabel('View name').fill('Start')
  await page.getByTitle('Save camera view').click()
  await page.getByTitle('Export & Share').click()
  const [backup]=await Promise.all([page.waitForEvent('download'),button('Back up project JSON').click()])
  const saved=JSON.parse(await readFile(await backup.path(),'utf8'))
  const view=saved.floors[0].viewpoints[0]
  expect(view.walk).toBe(true)
  expect(insideRoom({x:view.position[0],y:view.position[2]},room)).toBe(true)
  expect(view.position[1]).toBeLessThan(1.5)
  expect(view.rotation[1]).toBeCloseTo(-35*Math.PI/180)
})
