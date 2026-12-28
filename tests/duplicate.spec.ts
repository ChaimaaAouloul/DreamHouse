import {expect,test} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {attach,create,resolve} from '../src/model'
import {parse} from '../src/projects'

for(const kind of ['Room','Wall']){
  test('duplicate with openings on a rotated '+kind,async({page})=>{
    const host=create(kind,0,0,{angle:30,w:6})
    const items=[host,attach(create('Door',-2,-1),[host]),attach(create('Window',2,1),[host])]
    const project={name:'Copies',floors:[{name:'Floor',height:2.8,items}]}
    await page.goto('/')
    await page.getByTitle('Projects').click()
    await page.getByLabel('Import project').setInputFiles({
      name:'copies.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))
    })
    await expect(page.getByLabel('Project name')).toHaveValue(project.name)
    await page.locator('.right .list').filter({hasText:kind}).first().click()
    if(kind==='Room')await page.keyboard.press('Control+d')
    else await page.getByTitle('Duplicate',{exact:true}).click()
    const objects=page.locator('#plan [data-name]')
    await expect(objects).toHaveCount(6)
    await page.getByTitle('Undo').click()
    await expect(objects).toHaveCount(3)
    await page.getByTitle('Redo').click()
    await expect(objects).toHaveCount(6)
    await page.reload()
    await expect(objects).toHaveCount(6)
    await page.getByTitle('Export & Share').click()
    const [file]=await Promise.all([
      page.waitForEvent('download'),page.getByRole('button',{name:'Back up project JSON'}).click()
    ])
    const saved=parse(await readFile(await file.path(),'utf8'))
    const [source,door,pane,copy,secondDoor,secondPane]=resolve(saved.floors[0].items)
    expect(copy.id).not.toBe(source.id)
    for(const [original,duplicate] of [[door,secondDoor],[pane,secondPane]]){
      expect(original.anchor?.id).toBe(source.id)
      expect(duplicate.anchor).toEqual({...original.anchor,id:copy.id})
      expect(duplicate.x-original.x).toBeCloseTo(.5)
      expect(duplicate.y-original.y).toBeCloseTo(.5)
    }
  })
}
