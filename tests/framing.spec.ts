import {expect,test,type Page} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {bounds,create,attach} from '../src/model'

async function loadPlan(page:Page){
 const wall=create('Wall',9,4,{angle:30,w:5})
 const door=attach(create('Door',9,4),[wall])
 const items=[create('Room',-5,0),wall,door]
 await page.goto('/')
 await page.getByTitle('Projects').click()
 await page.getByLabel('Import project').setInputFiles({
   name:'framing.json',mimeType:'application/json',
   buffer:Buffer.from(JSON.stringify({name:'Frame',floors:[{name:'Level',height:2.8,items}]}))
 })
 await expect(page.getByLabel('Project name')).toHaveValue('Frame')
}

test('frame a rotated wall, restore the plan and target the split wall in Orbit',async({page})=>{
 test.setTimeout(60000)
 await loadPlan(page)
 const plan=page.locator('#plan')
 const viewBox=async()=>(await plan.getAttribute('viewBox'))!.split(' ').map(Number)
 const [left,top,initialWidth,initialHeight]=await viewBox()
 await page.locator('.right .list').filter({hasText:'Wall'}).click()
 const frame=page.getByTitle('Frame selection')
 await frame.click()
 const [x,y,width,height]=await viewBox()
 expect(x+width/2).toBeCloseTo(9)
 expect(y+height/2).toBeCloseTo(4)
 expect(width).toBeLessThan(initialWidth)
 await page.getByTitle('Reset view').click()
 const [resetX,resetY,resetWidth,resetHeight]=await viewBox()
 expect(resetWidth).toBeCloseTo(initialWidth)
 expect(resetX+resetWidth/2).toBeCloseTo(left+initialWidth/2)
 expect(resetY+resetHeight/2).toBeCloseTo(top+initialHeight/2)
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await button('3D').click()
 await frame.click({timeout:15000})
 await page.getByTitle('Camera views').click()
 await page.getByTitle('Save camera view').click()
 await page.getByTitle('Reset camera').click()
 await page.getByTitle('Save camera view').click()
 await page.getByTitle('Camera views').click()
 await page.getByTitle('Delete',{exact:true}).click()
 await expect(frame).toHaveCount(0)
 await page.locator('.right .list').filter({hasText:'Room'}).click()
 await frame.click()
 await page.getByTitle('Camera views').click()
 await page.getByTitle('Save camera view').click()
 await page.getByTitle('Export & Share').click()
 const [file]=await Promise.all([page.waitForEvent('download'),button('Back up project JSON').click()])
 const saved=JSON.parse(await readFile(await file.path(),'utf8'))
 const [tx,ty,tz]=saved.floors[0].viewpoints[0].target
 expect(tx).toBeCloseTo(9)
 expect(ty).toBeCloseTo(1.4)
 expect(tz).toBeCloseTo(4)
 const full=bounds([create('Room',-5,0),create('Wall',9,4,{angle:30,w:5})])
 const [,reset,room]=saved.floors[0].viewpoints
 expect(reset.target[0]).toBeCloseTo(full.x)
 expect(reset.target[1]).toBeCloseTo(0)
 expect(reset.target[2]).toBeCloseTo(full.y)
 expect(room.target[0]).toBeCloseTo(-5)
})

test('mobile object search reports missing results and frames a visible selection',async({page})=>{
 await page.setViewportSize({width:360,height:720})
 await loadPlan(page)
 await page.getByTitle('Properties').click()
 const search=page.getByLabel('Find objects')
 await search.fill('unknown')
 await expect(page.getByText('No matching objects')).toBeVisible()
 await search.fill('Wall')
 await page.locator('.right .list').click()
 await page.getByTitle('Properties').click()
 await page.getByTitle('Frame selection').click()
 const plan=(await page.locator('#plan').boundingBox())!
 const wall=(await page.locator('#plan .selection > rect').boundingBox())!
 expect(wall.width).toBeGreaterThan(100)
 expect(wall.x+wall.width/2).toBeCloseTo(plan.x+plan.width/2,0)
 expect(wall.y+wall.height/2).toBeCloseTo(plan.y+plan.height/2,0)
 expect(wall.width).toBeLessThan(plan.width)
 expect(wall.height).toBeLessThan(plan.height)
})
