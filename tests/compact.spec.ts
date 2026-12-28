import {expect,test} from '@playwright/test'

test('compact 3D toolbars fit with an active selection and multiple floors',async({page})=>{
  test.setTimeout(60000)
  await page.goto('/')
  await page.getByTitle('Duplicate floor').click()
  await page.locator('.right .list').first().click()
  await page.getByRole('button',{name:'3D',exact:true}).click()
  await expect(page.getByTitle('Frame selection')).toBeVisible({timeout:15000})
  await expect(page.getByTitle('Show only active floor')).toBeVisible()
  for(const width of [951,1031,320,360]){
    await page.setViewportSize({width,height:720})
    const problems=await page.locator('section').evaluate(section=>{
      const bounds=section.getBoundingClientRect()
      const controls=Array.from(section.querySelectorAll('button,select'))
      const problems:string[]=[]
      for(const control of controls){
        const box=control.getBoundingClientRect()
        const name=control.getAttribute('title')||control.getAttribute('aria-label')||control.textContent
        if(box.left<bounds.left||box.right>bounds.right||control.scrollWidth>control.clientWidth+1){
          problems.push(name+' clipped')
        }
        const target=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)
        if(!control.contains(target))problems.push(name+' obstructed')
      }
      return problems
    })
    expect.soft(problems,'viewport width '+width).toEqual([])
  }
})
