import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
mkdirSync('preview',{recursive:true})
const mix=[
 '[1:a]volume=0.82,afade=in:d=0.27[score]',
 '[2:a]volume=1.5[sea]',
 '[3:a]volume=.62,adelay=3880:all=1[call]',
 '[4:a]asplit=3[a][b][c]',
 '[a]volume=.74,adelay=3720:all=1[cut]',
 '[b]volume=.9,adelay=11250:all=1[dash]',
 '[c]volume=.92,adelay=18380:all=1[roll]',
 '[score][sea][call][cut][dash][roll]amix=inputs=6:duration=first:normalize=0,alimiter=limit=0.91,atrim=duration=20,afade=out:st=18.42:d=1.58[audio]'
].join(';')
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i','work/flight.mp4','-ss','57.77','-i','assets/tide.mp3','-i','assets/sea.mp3','-i','assets/whale.mp3','-i','assets/boost.mp3','-filter_complex',mix,'-map','0:v','-map','[audio]','-c:v','libx264','-preset','medium','-crf','20','-maxrate','12M','-bufsize','20M','-c:a','aac','-b:a','216k','-movflags','+faststart','preview/Priliv.mp4'])
