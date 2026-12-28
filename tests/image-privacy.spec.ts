import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {create} from '../src/model'

test('hide names in image exports and both comparison frames unless explicitly included',async({page})=>{
  test.setTimeout(60000)
  const items=[create('Room',0,0,{name:'Private office'}),create('Desk',0,0,{name:'Private desk'})]
  const project={name:'Private house',floors:[{name:'Private floor',height:3,items}]}
  await page.addInitScript(()=>{
    const frames:Promise<string>[]=[]
    const createUrl=URL.createObjectURL
    URL.createObjectURL=blob=>{
      if(blob instanceof Blob&&blob.type.startsWith('image/svg+xml'))frames.push(blob.text())
      return createUrl(blob)
    }
    Object.assign(window,{frames})
  })
  await page.goto('/')
  await page.getByTitle('Projects').click()
  await page.getByLabel('Import project').setInputFiles({
    name:'plan.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))
  })
  await expect(page.getByLabel('Project name')).toHaveValue(project.name)
  await page.getByTitle('Mark Before image').click()
  await expect(page.getByTitle('Mark Before image')).toHaveAttribute('aria-pressed','true')
  await page.locator('.right .list').filter({hasText:'Private office'}).click()
  await page.getByLabel('Name',{exact:true}).fill('Private studio')
  await page.getByTitle('Export & Share').click()
  const names=page.getByLabel('Names in SVG and PNG')
  await expect(names).toHaveValue('private')
  const download=async(name:string)=>{
    const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name,exact:true}).click()])
    return {name:file.suggestedFilename(),bytes:await readFile(await file.path())}
  }
  const svg=await download('Export 2D floor plan SVG')
  expect(svg.name).toBe('DreamHouse-floor-plan.svg')
  expect(svg.bytes.toString()).not.toContain('Private')
  expect(svg.bytes.toString()).toContain('20 m²')
  const hidden=await download('Download before & after')
  expect(hidden.name).toBe('DreamHouse-before-after.png')
  const sources=()=>page.evaluate(()=>Promise.all((window as Window&{frames:Promise<string>[]}).frames))
  for(const source of (await sources()).slice(-2))expect(source).not.toContain('Private')
  await names.selectOption('named')
  const named=await download('Export 2D floor plan SVG')
  expect(named.name).toBe('Private-house-floor-plan.svg')
  expect(named.bytes.toString()).toContain('Private studio')
  expect(named.bytes.toString()).toContain('Private desk')
  const visible=await download('Download before & after')
  expect(visible.name).toBe('Private-house-before-after.png')
  expect(visible.bytes.equals(hidden.bytes)).toBe(false)
  const [before,after]=(await sources()).slice(-2)
  expect(before).toContain('Private office')
  expect(after).toContain('Private studio')
  await page.getByTitle('Close',{exact:true}).click()
  await expect(page.locator('#plan .room-label')).toContainText('Private studio')
  await page.getByTitle('Export & Share').click()
  await expect(names).toHaveValue('private')
})
