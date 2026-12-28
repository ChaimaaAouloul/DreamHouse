import {test,expect} from '@playwright/test'

test('clipboard unavailable on mobile offers a selectable anonymous design link',async({page,context})=>{
  await page.setViewportSize({width:360,height:720})
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{
      writeText:async()=>{throw new DOMException('Blocked','NotAllowedError')}
    }})
  })
  await page.goto('/?source=private')
  await page.getByLabel('Project name').fill('Private studio')
  await page.getByTitle('Export & Share').click()
  await page.getByRole('button',{name:'Copy design link'}).click()
  const field=page.getByLabel('Design link',{exact:true})
  await expect(field).toBeFocused()
  await expect(field).toBeInViewport({ratio:.98})
  const url=await field.inputValue()
  expect(new URL(url).search).toBe('')
  expect(await field.evaluate((input:HTMLInputElement)=>[input.selectionStart,input.selectionEnd])).toEqual([0,url.length])
  const copy=await context.newPage()
  await copy.goto(url)
  await expect(copy.getByLabel('Project name')).toHaveValue('Shared design')
  await expect(copy.locator('#plan [data-name="Room"]')).toHaveCount(2)
  await expect(copy.locator('#plan [data-name="Living room"]')).toHaveCount(0)
})
