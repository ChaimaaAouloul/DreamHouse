import {expect,test} from '@playwright/test'
import {attach,create,resolve} from '../src/model'
import {moveToFloor} from '../src/Floors'
import {parse} from '../src/projects'

test('transfer remaps overlapping floor IDs, preserves custom heights and adjusts roof lift',()=>{
  const wall=create('Wall',3,2,{h:1.4})
  const pane=attach(create('Window',3,2),[wall])
  const roof=create('Gable roof',3,2,{elevation:3})
  const floors=[
    {name:'Lower',height:2.8,items:[wall,pane,roof]},
    {name:'Upper',height:3.5,items:[create('Sofa',0,0,{id:wall.id})]}
  ]
  const moved=moveToFloor(floors,0,1,wall)
  const result=moveToFloor(moved.floors,0,1,roof)
  const project=parse(JSON.stringify({name:'Transfer',floors:result.floors}))
  expect(project.floors[0].items).toHaveLength(0)
  const [sofa,partition,window,cover]=resolve(project.floors[1].items)
  expect(partition.id).not.toBe(sofa.id)
  expect(partition.h).toBe(1.4)
  expect(window.anchor?.id).toBe(partition.id)
  expect(cover.elevation).toBeCloseTo(3.7)
})

test('move a room with its openings, undo, redo and reload both floors',async({page})=>{
  const room=create('Room',1,2,{name:'Studio'})
  const items=[room,attach(create('Door',1,0),[room]),attach(create('Window',1,4),[room]),create('Chair',1,2)]
  const project={name:'Transfer',floors:[
    {name:'Downstairs',height:2.8,items},
    {name:'Upstairs',height:3.5,items:[]}
  ]}
  await page.goto('/')
  await page.getByTitle('Projects').click()
  await page.getByLabel('Import project').setInputFiles({
    name:'transfer.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))
  })
  await expect(page.getByLabel('Project name')).toHaveValue(project.name)
  await page.locator('.right .list').filter({hasText:'Studio'}).click()
  await page.getByLabel('Move to floor').selectOption('1')
  const floor=page.getByLabel('Floor',{exact:true})
  await expect(floor).toHaveValue('1')
  await expect(page.getByLabel('Height',{exact:true})).toHaveValue('3.5')
  const objects=page.locator('#plan [data-name]')
  await expect(objects).toHaveCount(3)
  await page.getByTitle('Undo').click()
  await expect(objects).toHaveCount(0)
  await page.getByTitle('Redo').click()
  await expect(objects).toHaveCount(3)
  await page.reload()
  await expect(page.locator('#plan [data-name="Chair"]')).toHaveCount(1)
  await expect(objects).toHaveCount(1)
  await floor.selectOption('1')
  await expect(page.locator('#plan [data-name="Window"]')).toHaveCount(1)
  await page.locator('.right .list').filter({hasText:'Door'}).click()
  await expect(page.getByLabel('Offset from wall start · m')).toBeVisible()
  await expect(page.getByLabel('Move to floor')).toHaveCount(0)
})
