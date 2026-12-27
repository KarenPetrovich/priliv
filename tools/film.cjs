const {spawn}=require('node:child_process')
const {once}=require('node:events')
module.exports=async page=>{
 await page.waitForTimeout(600)
 await page.keyboard.press('m')
 await page.locator('[data-act=play]').click()
 await page.waitForTimeout(490)
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','60','-i','-','-vf','scale=1280:720:flags=lanczos:out_color_matrix=bt709,format=yuv420p,fade=in:d=0.36,fade=out:st=19:d=1','-c:v','libx264','-preset','veryfast','-crf','16','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','work/flight.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 for(const [t0,duration,boost] of [[-1,4],[10.25,5],[46.3,5.5,2.38],[65.1,5.5,4.01]]){
  for(let i=-16;i<duration*60;i++){
   const data=await page.evaluate(([start,roll])=>test.film(start,roll),[i===-16?(t0<0?-1:t0-17/60):null,i===Math.round(boost*60)])
   if(i>=0&&!ff.stdin.write(Buffer.from(data,'base64')))await once(ff.stdin,'drain')
  }
  console.log('Captured',duration)
 }
 ff.stdin.end()
 console.log('Exit',await once(ff,'close'))
}
