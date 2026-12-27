// Seconds on the flight clock, excluding pauses.
export const DURATION=90, ECLIPSE=31.5, ASCENT=57, GOAL=19
export const gateTimes=[
 ...Array.from({length:14},(_,i)=>3.65+i*2.1),
 ...Array.from({length:14},(_,i)=>ECLIPSE+1.5+i*1.78),
 ...Array.from({length:15},(_,i)=>ASCENT+4.85+i*1.56),
 DURATION-4.5,DURATION-2
]

// Keep the full viewport active. The slope stays positive even at the edges.
// Around the center this is close to the original 31 x 15.9 sensitivity.
export function pointerAxis(px,extent){
 const u=Math.max(-1,Math.min(1,2*px/Math.max(1,extent-1)-1))
 return u*(1.3-.3*u*u)
}
export const limits={left:-11,right:11,bottom:1.38,top:11.16}
export function pointAt(hero,x,y,width,height){
 const {left,right,top,bottom}=limits
 hero.tx=(right+left+(right-left)*pointerAxis(x,width))/2
 hero.ty=(top+bottom-(top-bottom)*pointerAxis(y,height))/2
}
