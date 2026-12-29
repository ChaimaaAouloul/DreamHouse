import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {Box3,Mesh} from 'three'
import {model} from '../src/Scene'
import {attach,create,resolve,solids,world,type Project} from '../src/model'

function fixture():Project{
  const wall=create('Wall',0,0,{angle:28,w:5})
  const door=attach(create('Door',0,0,{w:2.4}),[wall])
  return {name:'Door test',floors:[{name:'Ground',height:2.8,items:[wall,door]}]}
}

test('door hinge and swing mirror the open leaf without moving the wall opening',()=>{
  const [wall,door]=fixture().floors[0].items
  const [original,mirrored]=[door,{...door,doorSwing:'end-left' as const}].map(item=>resolve([wall,item])[1])
  const before=model({...original,material:'Paint'})
  const after=model({...mirrored,material:'Paint'})
  try{
    const leaf=before.children[0]
    const alternate=after.children[0]
    expect(alternate.position.x).toBe(-leaf.position.x)
    expect(alternate.position.z).toBe(-leaf.position.z)
    expect(new Box3().setFromObject(after).getSize(alternate.position.clone()).y).toBeCloseTo(door.h)
    expect(solids(wall,[mirrored])).toEqual(solids(wall,[original]))
  }finally{
    for(const group of [before,after])for(const mesh of group.children as Mesh[])mesh.geometry.dispose()
  }
})

test('change a door swing in Properties and preserve it in the exported plan',async({page})=>{
  await page.goto('/')
  const title=(name:string)=>page.getByTitle(name,{exact:true})
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await title('Projects').click()
  const project=fixture()
  await page.getByLabel('Import project').setInputFiles({
    name:'door.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))
  })
  await expect(page.getByLabel('Project name')).toHaveValue('Door test')
  const door=page.locator('#plan [data-kind="Door"]')
  const arc=door.locator('.door-swing')
  const swing=page.getByLabel('Door swing')
  await door.locator('rect').first().click()
  const original=await arc.getAttribute('transform')
  const placement=await door.getAttribute('transform')
  await expect(swing).toHaveValue('start-right')
  await swing.selectOption('end-left')
  const mirrored=await arc.getAttribute('transform')
  expect(mirrored).toContain('scale(-1 -1)')
  await expect(door).toHaveAttribute('transform',placement!)
  await title('Undo').click()
  await expect(arc).toHaveAttribute('transform',original!)
  await title('Redo').click()
  await page.reload()
  await door.locator('rect').first().click()
  await expect(swing).toHaveValue('end-left')
  await title('Export & Share').click()
  const download=page.waitForEvent('download')
  await button('Export 2D floor plan SVG').click()
  const svg=await readFile(await (await download).path(),'utf8')
  expect(svg).toContain(`class="door-swing" d="`)
  expect(svg).toContain(`transform="${mirrored}"`)
  const [left,top,width,height]=svg.match(/viewBox="([^"]+)"/)![1].split(' ').map(Number)
  const [,resolvedDoor]=resolve(project.floors[0].items)
  const tip=world({x:resolvedDoor.w/2,y:-resolvedDoor.w},resolvedDoor)
  expect(tip.x).toBeGreaterThan(left)
  expect(tip.x).toBeLessThan(left+width)
  expect(tip.y).toBeGreaterThan(top)
  expect(tip.y).toBeLessThan(top+height)
})
