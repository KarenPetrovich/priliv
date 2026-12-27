module.exports=async(p,shot)=>{
 await p.waitForTimeout(430)
 await p.getByText('Начать полёт').click({timeout:2200})
 await p.waitForTimeout(1200)
 console.log(await p.evaluate(()=>{let {mode,t,stats}=test.state();return {mode,t,stats}}))
 for(let i of [3,13,31,49,58,67,75,84,87]){
  await p.evaluate(i=>test.scene('play',i,i%6),i)
  await shot(i)
 }
}
