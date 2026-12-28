import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {create,world} from '../src/model'

test('trace the floor below with snapping and export only the active level',async({page})=>{
  const room=create('Room',22,11,{angle:25,w:4,d:3})
  const project={name:'Trace',floors:[
    {name:'Base',height:2.8,items:[room,create('Chair',22,11)]},
    {name:'Top',height:2.8,items:[]}
  ]}
  await page.goto('/')
  await page.getByTitle('Projects').click()
  await page.getByLabel('Import project').setInputFiles({
    name:'trace.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))
  })
  await expect(page.getByLabel('Project name')).toHaveValue('Trace')
  const toggle=page.getByTitle('Show floor below')
  await expect(toggle).toHaveCount(0)
  await page.getByLabel('Floor',{exact:true}).selectOption('1')
  await toggle.click()
  await expect(page.locator('#plan [aria-label="Floor below"] path')).toHaveCount(1)
  await page.getByTitle('Wall',{exact:true}).click()
  const corner=world({x:-2,y:-1.5},room)
  const start=await page.locator('#plan').evaluate((svg,p)=>{
    const point=new DOMPoint(p.x,p.y).matrixTransform((svg as SVGSVGElement).getScreenCTM()!)
    return {x:point.x,y:point.y}
  },corner)
  await page.mouse.move(start.x+3,start.y+2)
  const marker=page.getByLabel('Snap endpoint')
  await expect(marker).toBeVisible()
  expect(Number(await marker.getAttribute('cx'))).toBeCloseTo(corner.x,5)
  await page.mouse.down()
  await page.mouse.move(start.x+110,start.y+50,{steps:4})
  await page.mouse.up()
  await expect(page.locator('#plan [data-name="Wall"]')).toHaveCount(1)
  await page.setViewportSize({width:951,height:720})
  const floors=(await page.locator('.floors').boundingBox())!
  const zoom=(await page.locator('.zoom').boundingBox())!
  expect(floors.x+floors.width).toBeLessThan(zoom.x)
  await page.getByTitle('Export & Share').click()
  const [download]=await Promise.all([
    page.waitForEvent('download'),page.getByRole('button',{name:'Export 2D floor plan SVG'}).click()
  ])
  const xml=await readFile(await download.path(),'utf8')
  expect(xml).toContain('data-name="Wall"')
  expect(xml).not.toContain('Floor below')
  await page.getByTitle('Close',{exact:true}).click()
  await toggle.click()
  await expect(page.locator('#plan [aria-label="Floor below"]')).toHaveCount(0)
})
